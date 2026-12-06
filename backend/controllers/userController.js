import User from '../models/User.js';
import Food, { FOOD_CATEGORIES } from '../models/Food.js';
import FoodRequest, { REQUEST_STATUSES } from '../models/FoodRequest.js';
import { uploadImageBuffer } from '../config/cloudinary.js';
import { parseCoordinates } from '../utils/geoUtils.js';

const formatFoodActivity = (food) => ({
  id: `food-${food._id}`,
  title: `${food.name} (${food.status})`,
  subtitle: `${food.quantity} ${food.unit} at ${food.pickupLocation}`,
  createdAt: food.updatedAt || food.createdAt,
  type: food.status === 'Collected' ? 'completed' : 'added',
});

const formatRequestActivity = (reqDoc) => {
  const foodName = reqDoc.food?.name || 'Food listing';
  const receiverName = reqDoc.receiver?.name || 'Receiver';
  const donorName = reqDoc.donor?.organization || reqDoc.donor?.name || 'Donor';
  const statusMap = {
    Pending: 'requested',
    Accepted: 'accepted',
    Rejected: 'rejected',
    Collected: 'collected',
    Cancelled: 'cancelled',
  };

  return {
    id: `req-${reqDoc._id}`,
    title: `${foodName} — Request ${reqDoc.status}`,
    subtitle: `${reqDoc.quantityRequested} units • ${receiverName} ↔ ${donorName}`,
    createdAt: reqDoc.updatedAt || reqDoc.createdAt,
    type: statusMap[reqDoc.status] || 'reserved',
  };
};

// @desc    Get logged-in user's profile
// @route   GET /api/users/profile
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    return res.status(200).json({
      success: true,
      user: req.user,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update logged-in user's profile
// @route   PUT /api/users/profile
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const {
      name,
      email,
      phone,
      organization,
      location,
      latitude,
      longitude,
      bio,
      avatarUrl,
    } = req.body;

    if (email && email.toLowerCase().trim() !== user.email) {
      const emailTaken = await User.findOne({
        email: email.toLowerCase().trim(),
        _id: { $ne: user._id },
      });
      if (emailTaken) {
        return res.status(409).json({
          success: false,
          message: 'Email address is already in use by another account.',
        });
      }
      user.email = email;
    }

    if (latitude !== undefined || longitude !== undefined) {
      const parsedCoords = parseCoordinates(latitude, longitude);
      if (parsedCoords === null) {
        return res.status(400).json({
          success: false,
          message: 'Invalid latitude or longitude coordinates.',
        });
      }
      user.coordinates = parsedCoords;
    }

    if (req.file) {
      const uploaded = await uploadImageBuffer(req.file.buffer, 'foodshare/avatars');
      user.avatarUrl = uploaded.url;
    } else if (avatarUrl !== undefined) {
      user.avatarUrl = avatarUrl;
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (organization !== undefined) user.organization = organization;
    if (location !== undefined) user.location = location;
    if (bio !== undefined) user.bio = bio;

    const updatedUser = await user.save();

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Save a pickup / discovery location to user's savedLocations
// @route   POST /api/users/locations
// @access  Private
export const addSavedLocation = async (req, res, next) => {
  try {
    const { label, address, latitude, longitude } = req.body;
    const parsedCoords = parseCoordinates(latitude, longitude);
    if (parsedCoords === null) {
      return res.status(400).json({
        success: false,
        message: 'Invalid latitude or longitude coordinates.',
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    user.savedLocations.push({
      label: label.trim(),
      address: address.trim(),
      latitude: parsedCoords.latitude,
      longitude: parsedCoords.longitude,
    });

    await user.save();

    return res.status(201).json({
      success: true,
      message: 'Location saved successfully.',
      savedLocations: user.savedLocations,
      user,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a saved location
// @route   DELETE /api/users/locations/:locationId
// @access  Private
export const removeSavedLocation = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const beforeCount = user.savedLocations.length;
    user.savedLocations = user.savedLocations.filter(
      (loc) => String(loc._id) !== String(req.params.locationId)
    );

    if (user.savedLocations.length === beforeCount) {
      return res.status(404).json({
        success: false,
        message: 'Saved location not found.',
      });
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Saved location removed.',
      savedLocations: user.savedLocations,
      user,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get role-based dashboard statistics and recent activities
// @route   GET /api/dashboard/stats
// @access  Private
export const getDashboardStats = async (req, res, next) => {
  try {
    const { _id: userId, role } = req.user;

    if (role === 'Donor') {
      const [
        totalDonations,
        availableFood,
        completedDonations,
        pendingRequests,
        recentFoods,
        recentRequests,
      ] = await Promise.all([
        Food.countDocuments({ donor: userId }),
        Food.countDocuments({ donor: userId, status: 'Available' }),
        Food.countDocuments({ donor: userId, status: 'Collected' }),
        FoodRequest.countDocuments({ donor: userId, status: 'Pending' }),
        Food.find({ donor: userId }).sort({ updatedAt: -1 }).limit(5),
        FoodRequest.find({ donor: userId })
          .populate('food', 'name')
          .populate('receiver', 'name')
          .populate('donor', 'name organization')
          .sort({ updatedAt: -1 })
          .limit(5),
      ]);

      const recentActivities = [
        ...recentFoods.map(formatFoodActivity),
        ...recentRequests.map(formatRequestActivity),
      ]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 6);

      return res.status(200).json({
        success: true,
        role,
        stats: {
          totalDonations,
          availableFood,
          completedDonations,
          pendingRequests,
        },
        recentActivities,
      });
    }

    if (role === 'Receiver') {
      const [
        totalRequests,
        acceptedRequests,
        collectedFood,
        pendingRequests,
        recentRequests,
      ] = await Promise.all([
        FoodRequest.countDocuments({ receiver: userId }),
        FoodRequest.countDocuments({ receiver: userId, status: 'Accepted' }),
        FoodRequest.countDocuments({ receiver: userId, status: 'Collected' }),
        FoodRequest.countDocuments({ receiver: userId, status: 'Pending' }),
        FoodRequest.find({ receiver: userId })
          .populate('food', 'name')
          .populate('receiver', 'name')
          .populate('donor', 'name organization')
          .sort({ updatedAt: -1 })
          .limit(6),
      ]);

      const recentActivities = recentRequests.map(formatRequestActivity);

      return res.status(200).json({
        success: true,
        role,
        stats: {
          totalRequests,
          acceptedRequests,
          collectedFood,
          pendingRequests,
        },
        recentActivities,
      });
    }

    if (role === 'Admin') {
      const [
        totalUsers,
        totalDonors,
        totalReceivers,
        totalFoodListings,
        totalCompletedDonations,
        recentFoods,
        recentRequests,
      ] = await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: 'Donor' }),
        User.countDocuments({ role: 'Receiver' }),
        Food.countDocuments(),
        Food.countDocuments({ status: 'Collected' }),
        Food.find().sort({ updatedAt: -1 }).limit(4),
        FoodRequest.find()
          .populate('food', 'name')
          .populate('receiver', 'name')
          .populate('donor', 'name organization')
          .sort({ updatedAt: -1 })
          .limit(4),
      ]);

      const recentActivities = [
        ...recentFoods.map(formatFoodActivity),
        ...recentRequests.map(formatRequestActivity),
      ]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 6);

      return res.status(200).json({
        success: true,
        role,
        stats: {
          totalUsers,
          totalDonors,
          totalReceivers,
          totalFoodListings,
          totalCompletedDonations,
        },
        recentActivities,
      });
    }

    return res.status(403).json({
      success: false,
      message: 'Invalid user role.',
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get role-based donation & request history
// @route   GET /api/dashboard/history
// @access  Private
export const getDonationHistory = async (req, res, next) => {
  try {
    const { _id: userId, role } = req.user;

    if (role === 'Donor') {
      const [foods, requests] = await Promise.all([
        Food.find({ donor: userId }).sort({ createdAt: -1 }),
        FoodRequest.find({ donor: userId })
          .populate('food', 'name unit category')
          .populate('receiver', 'name organization phone')
          .sort({ createdAt: -1 }),
      ]);

      const totalQuantityDonated = foods.reduce(
        (sum, item) => sum + Number(item.initialQuantity ?? item.quantity ?? 0),
        0
      );
      const completedDonations = foods.filter((f) => f.status === 'Collected');
      const cancelledDonations = foods.filter((f) =>
        ['Cancelled', 'Expired'].includes(f.status)
      );

      return res.status(200).json({
        success: true,
        role,
        summary: {
          totalDonations: foods.length,
          totalQuantityDonated,
          completedDonations: completedDonations.length,
          cancelledDonations: cancelledDonations.length,
        },
        donations: foods,
        requests,
      });
    }

    if (role === 'Receiver') {
      const requests = await FoodRequest.find({ receiver: userId })
        .populate('food', 'name category unit pickupLocation expiryDate image status')
        .populate('donor', 'name organization phone email location')
        .sort({ createdAt: -1 });

      const collectedHistory = requests.filter((r) => r.status === 'Collected');
      const pendingRequests = requests.filter((r) => r.status === 'Pending');
      const totalCollectedUnits = collectedHistory.reduce(
        (sum, r) => sum + Number(r.quantityRequested || 0),
        0
      );

      return res.status(200).json({
        success: true,
        role,
        summary: {
          totalRequests: requests.length,
          collectedCount: collectedHistory.length,
          pendingCount: pendingRequests.length,
          totalCollectedUnits,
        },
        requests,
        collectedHistory,
        pendingRequests,
      });
    }

    // Admin sees full history
    const [donations, requests] = await Promise.all([
      Food.find()
        .populate('donor', 'name organization email')
        .sort({ createdAt: -1 })
        .limit(50),
      FoodRequest.find()
        .populate('food', 'name unit category')
        .populate('donor', 'name organization')
        .populate('receiver', 'name organization')
        .sort({ createdAt: -1 })
        .limit(50),
    ]);

    return res.status(200).json({
      success: true,
      role,
      summary: {
        totalDonations: donations.length,
        completedDonations: donations.filter((f) => f.status === 'Collected').length,
        cancelledDonations: donations.filter((f) =>
          ['Cancelled', 'Expired'].includes(f.status)
        ).length,
        totalRequests: requests.length,
      },
      donations,
      requests,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get analytics charts data from MongoDB
// @route   GET /api/dashboard/analytics
// @access  Private
export const getAnalyticsData = async (req, res, next) => {
  try {
    const { _id: userId, role } = req.user;

    const foodFilter = role === 'Donor' ? { donor: userId } : {};
    const requestFilter =
      role === 'Donor'
        ? { donor: userId }
        : role === 'Receiver'
          ? { receiver: userId }
          : {};

    const [foods, requests] = await Promise.all([
      Food.find(foodFilter).sort({ createdAt: 1 }),
      FoodRequest.find(requestFilter).sort({ createdAt: 1 }),
    ]);

    // 1. Daily food donations (last 7 days)
    const now = new Date();
    const dailyMap = new Map();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' });
      dailyMap.set(key, { date: key, label, count: 0, quantity: 0 });
    }
    for (const food of foods) {
      const key = new Date(food.createdAt).toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        const entry = dailyMap.get(key);
        entry.count += 1;
        entry.quantity += Number(food.initialQuantity ?? food.quantity ?? 0);
      }
    }

    // 2. Monthly food donations (last 6 months)
    const monthlyMap = new Map();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString(undefined, { month: 'short', year: '2-digit' });
      monthlyMap.set(key, { month: key, label, count: 0, quantity: 0 });
    }
    for (const food of foods) {
      const d = new Date(food.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyMap.has(key)) {
        const entry = monthlyMap.get(key);
        entry.count += 1;
        entry.quantity += Number(food.initialQuantity ?? food.quantity ?? 0);
      }
    }

    // 3. Category distribution
    const categoryMap = new Map(
      FOOD_CATEGORIES.map((cat) => [cat, { category: cat, count: 0, quantity: 0 }])
    );
    for (const food of foods) {
      if (!categoryMap.has(food.category)) {
        categoryMap.set(food.category, { category: food.category, count: 0, quantity: 0 });
      }
      const entry = categoryMap.get(food.category);
      entry.count += 1;
      entry.quantity += Number(food.initialQuantity ?? food.quantity ?? 0);
    }

    // 4. Request status breakdown & completed requests
    const reqBreakdownMap = new Map(
      REQUEST_STATUSES.map((st) => [st, { status: st, count: 0 }])
    );
    let totalFoodSavedFromRequests = 0;
    for (const reqItem of requests) {
      if (reqBreakdownMap.has(reqItem.status)) {
        reqBreakdownMap.get(reqItem.status).count += 1;
      }
      if (reqItem.status === 'Collected') {
        totalFoodSavedFromRequests += Number(reqItem.quantityRequested || 0);
      }
    }

    const completedFoodsSaved = foods
      .filter((f) => f.status === 'Collected')
      .reduce((sum, f) => sum + Number(f.initialQuantity ?? f.quantity ?? 0), 0);

    const totalFoodSaved = Math.max(totalFoodSavedFromRequests, completedFoodsSaved);
    const completedRequestsCount = reqBreakdownMap.get('Collected')?.count || 0;

    return res.status(200).json({
      success: true,
      role,
      analytics: {
        dailyDonations: Array.from(dailyMap.values()),
        monthlyDonations: Array.from(monthlyMap.values()),
        categoryDistribution: Array.from(categoryMap.values()).filter((c) => c.count > 0),
        requestBreakdown: Array.from(reqBreakdownMap.values()),
        completedRequestsCount,
        totalFoodSaved,
        totalListingsCount: foods.length,
      },
    });
  } catch (error) {
    return next(error);
  }
};
