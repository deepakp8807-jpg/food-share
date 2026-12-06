import User from '../models/User.js';
import Food from '../models/Food.js';
import FoodRequest from '../models/FoodRequest.js';
import Report from '../models/Report.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 50, 1), 100);
  return { page, limit, skip: (page - 1) * limit };
};

// @desc    Admin platform overview & activity
// @route   GET /api/admin/overview
// @access  Private (Admin)
export const getAdminOverview = async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalDonors,
      totalReceivers,
      blockedUsers,
      totalFoods,
      availableFoods,
      completedDonations,
      flaggedFoods,
      totalRequests,
      openReports,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'Donor' }),
      User.countDocuments({ role: 'Receiver' }),
      User.countDocuments({ isActive: false }),
      Food.countDocuments(),
      Food.countDocuments({ status: 'Available' }),
      Food.countDocuments({ status: 'Collected' }),
      Food.countDocuments({ isFlagged: true }),
      FoodRequest.countDocuments(),
      Report.countDocuments({ status: 'Open' }),
    ]);

    return res.status(200).json({
      success: true,
      overview: {
        totalUsers,
        totalDonors,
        totalReceivers,
        blockedUsers,
        totalFoods,
        availableFoods,
        completedDonations,
        flaggedFoods,
        totalRequests,
        openReports,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get all users for Admin management (paginated)
// @route   GET /api/admin/users
// @access  Private (Admin)
export const getAdminUsers = async (req, res, next) => {
  try {
    const { role, status, search } = req.query;
    const filter = {};

    if (role && role !== 'All') {
      filter.role = role;
    }

    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'blocked') {
      filter.isActive = false;
    }

    if (search && search.trim()) {
      const rx = { $regex: escapeRegex(search.trim()), $options: 'i' };
      filter.$or = [{ name: rx }, { email: rx }, { organization: rx }];
    }

    const { page, limit, skip } = parsePagination(req.query);
    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-password -__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: users.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      users,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Block or activate a user
// @route   PUT /api/admin/users/:id/status
// @access  Private (Admin)
export const toggleUserStatus = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot block or deactivate your own Admin account.',
      });
    }

    const { isActive } = req.body;
    targetUser.isActive = Boolean(isActive);
    await targetUser.save();

    return res.status(200).json({
      success: true,
      message: `User ${targetUser.isActive ? 'activated' : 'blocked'} successfully.`,
      user: targetUser,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    List all food listings for Admin management (paginated)
// @route   GET /api/admin/foods
// @access  Private (Admin)
export const getAdminFoods = async (req, res, next) => {
  try {
    const { status, flagged, search } = req.query;
    const filter = {};

    if (status && status !== 'All') {
      filter.status = status;
    }
    if (flagged === 'true') {
      filter.isFlagged = true;
    }
    if (search && search.trim()) {
      const rx = { $regex: escapeRegex(search.trim()), $options: 'i' };
      filter.$or = [{ name: rx }, { pickupLocation: rx }, { category: rx }];
    }

    const { page, limit, skip } = parsePagination(req.query);
    const [foods, total] = await Promise.all([
      Food.find(filter)
        .populate('donor', 'name email organization isActive')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Food.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: foods.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      foods,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Moderate food listing (cancel/unflag/update status)
// @route   PUT /api/admin/foods/:id/moderate
// @access  Private (Admin)
export const moderateFood = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) {
      return res.status(404).json({
        success: false,
        message: 'Food listing not found.',
      });
    }

    const { status, isFlagged } = req.body;
    if (status !== undefined) food.status = status;
    if (isFlagged !== undefined) food.isFlagged = Boolean(isFlagged);

    await food.save();

    return res.status(200).json({
      success: true,
      message: 'Food listing updated by administrator.',
      food,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Monitor all requests across platform (paginated)
// @route   GET /api/admin/requests
// @access  Private (Admin)
export const getAdminRequests = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'All') {
      filter.status = status;
    }

    const { page, limit, skip } = parsePagination(req.query);
    const [requests, total] = await Promise.all([
      FoodRequest.find(filter)
        .populate('food', 'name category unit status')
        .populate('donor', 'name email organization')
        .populate('receiver', 'name email organization')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      FoodRequest.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: requests.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      requests,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get all food safety/inappropriate reports (paginated)
// @route   GET /api/admin/reports
// @access  Private (Admin)
export const getAdminReports = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'All') {
      filter.status = status;
    }

    const { page, limit, skip } = parsePagination(req.query);
    const [reports, total] = await Promise.all([
      Report.find(filter)
        .populate('food', 'name category status pickupLocation isFlagged donor')
        .populate('reporter', 'name email role')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Report.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      count: reports.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      reports,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Resolve or dismiss a report
// @route   PUT /api/admin/reports/:id/resolve
// @access  Private (Admin)
export const resolveReport = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found.',
      });
    }

    const { status, adminNotes, removeFood } = req.body;
    report.status = status || 'Resolved';
    if (adminNotes !== undefined) report.adminNotes = adminNotes;
    report.resolvedBy = req.user._id;
    await report.save();

    const food = await Food.findById(report.food);
    if (food) {
      if (removeFood) {
        food.status = 'Cancelled';
      }
      if (report.status === 'Dismissed') {
        food.isFlagged = false;
      }
      await food.save();
    }

    return res.status(200).json({
      success: true,
      message: `Report marked as ${report.status}.`,
      report,
    });
  } catch (error) {
    return next(error);
  }
};
