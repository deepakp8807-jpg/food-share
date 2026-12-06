import mongoose from 'mongoose';
import Food, { FOOD_STATUSES, STORAGE_CONDITIONS } from '../models/Food.js';
import FoodRequest from '../models/FoodRequest.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import {
  deleteCloudinaryImage,
  uploadImageBuffer,
} from '../config/cloudinary.js';
import { haversineDistanceKm, parseCoordinates } from '../utils/geoUtils.js';
import { createNotificationSafe, runExpiryCheck } from '../utils/expiryMonitor.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Add a new food donation with safety & location metadata
// @route   POST /api/foods
// @access  Private (Donor)
export const createFood = async (req, res, next) => {
  try {
    const {
      name,
      description,
      category,
      quantity,
      unit,
      preparedDate,
      expiryDate,
      pickupLocation,
      latitude,
      longitude,
      storageCondition,
      packagingType,
      allergens,
      safetyNotes,
    } = req.body;

    const now = new Date();
    const prep = new Date(preparedDate);
    const expiry = new Date(expiryDate);

    // Allow preparedDate up to end of today (local calendar day)
    const maxPrep = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    if (prep > maxPrep) {
      return res.status(400).json({
        success: false,
        message: 'Preparation date cannot be in the future.',
      });
    }

    if (expiry <= now) {
      return res.status(400).json({
        success: false,
        message: 'Cannot list already expired food. Expiry date must be in the future.',
      });
    }

    if (expiry <= prep) {
      return res.status(400).json({
        success: false,
        message: 'Expiry date must be later than the preparation date.',
      });
    }

    const parsedCoords = parseCoordinates(latitude, longitude);
    if (parsedCoords === null) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pickup latitude or longitude coordinates.',
      });
    }

    if (storageCondition && !STORAGE_CONDITIONS.includes(storageCondition)) {
      return res.status(400).json({
        success: false,
        message: `Invalid storage condition. Allowed: ${STORAGE_CONDITIONS.join(', ')}.`,
      });
    }

    let imageData = { url: '', publicId: '' };
    if (req.file) {
      imageData = await uploadImageBuffer(req.file.buffer, 'foodshare/foods');
    }

    const numericQty = Number(quantity);

    const food = await Food.create({
      name,
      description: description || '',
      category,
      quantity: numericQty,
      initialQuantity: numericQty,
      unit,
      preparedDate: prep,
      expiryDate: expiry,
      pickupLocation,
      coordinates: parsedCoords,
      storageCondition: storageCondition || 'Room Temperature',
      packagingType: packagingType || 'Sealed Food-Grade Container',
      allergens: allergens || 'None declared',
      safetyNotes: safetyNotes || '',
      image: imageData,
      donor: req.user._id,
      status: 'Available',
    });

    const populatedFood = await food.populate(
      'donor',
      'name organization phone email location'
    );

    return res.status(201).json({
      success: true,
      message: 'Food donation created successfully.',
      food: populatedFood,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get food listings with search, category, location, distance radius & expiry handling
// @route   GET /api/foods
// @access  Public
export const getFoods = async (req, res, next) => {
  try {
    await runExpiryCheck().catch(() => {});

    const {
      search,
      category,
      location,
      status,
      donor,
      lat,
      lng,
      radiusKm,
      sort,
      page,
      limit,
    } = req.query;

    const filter = {};

    if (status) {
      if (status !== 'All') {
        if (!FOOD_STATUSES.includes(status)) {
          return res.status(400).json({
            success: false,
            message: `Invalid status filter. Allowed values: ${FOOD_STATUSES.join(', ')}, All.`,
          });
        }
        filter.status = status;
      }
    } else {
      filter.status = 'Available';
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (location && location.trim()) {
      filter.pickupLocation = {
        $regex: escapeRegex(location.trim()),
        $options: 'i',
      };
    }

    if (donor) {
      if (!mongoose.Types.ObjectId.isValid(donor)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid donor ID filter.',
        });
      }
      filter.donor = donor;
    }

    if (search && search.trim()) {
      const regex = { $regex: escapeRegex(search.trim()), $options: 'i' };
      filter.$or = [
        { name: regex },
        { description: regex },
        { category: regex },
        { pickupLocation: regex },
      ];
    }

    const sortSpec =
      sort === 'expiring_soon' ? { expiryDate: 1 } : { createdAt: -1 };

    const allMatched = await Food.find(filter)
      .populate('donor', 'name organization phone email location')
      .sort(sortSpec)
      .lean();

    const hasUserCoords =
      lat !== undefined && lng !== undefined && lat !== '' && lng !== '';
    const maxRadius = radiusKm ? Number(radiusKm) : null;

    let processed = allMatched.map((item) => {
      const obj = typeof item.toJSON === 'function' ? item.toJSON() : { ...item };
      if (
        hasUserCoords &&
        obj.coordinates?.latitude !== null &&
        obj.coordinates?.latitude !== undefined &&
        obj.coordinates?.longitude !== null &&
        obj.coordinates?.longitude !== undefined
      ) {
        obj.distanceKm = haversineDistanceKm(
          lat,
          lng,
          obj.coordinates.latitude,
          obj.coordinates.longitude
        );
      } else {
        obj.distanceKm = null;
      }
      return obj;
    });

    if (hasUserCoords && maxRadius && maxRadius > 0) {
      processed = processed.filter(
        (item) => item.distanceKm !== null && item.distanceKm <= maxRadius
      );
    }

    if (sort === 'nearest' && hasUserCoords) {
      processed.sort((a, b) => {
        if (a.distanceKm === null && b.distanceKm === null) return 0;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    } else if (sort === 'expiring_soon') {
      processed.sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
    }

    const total = processed.length;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);
    const skip = (pageNum - 1) * limitNum;
    const pagedFoods = processed.slice(skip, skip + limitNum);

    return res.status(200).json({
      success: true,
      count: pagedFoods.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      foods: pagedFoods,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get single food listing by ID
// @route   GET /api/foods/:id
// @access  Public
export const getFoodById = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id).populate(
      'donor',
      'name organization phone email location'
    );

    if (!food) {
      return res.status(404).json({
        success: false,
        message: 'Food listing not found.',
      });
    }

    if (
      ['Available', 'Requested', 'Reserved'].includes(food.status) &&
      new Date(food.expiryDate) <= new Date()
    ) {
      food.status = 'Expired';
      await food.save();
    }

    const obj = typeof food.toJSON === 'function' ? food.toJSON() : { ...food };
    const { lat, lng } = req.query;
    if (
      lat !== undefined &&
      lng !== undefined &&
      obj.coordinates?.latitude !== null &&
      obj.coordinates?.longitude !== null
    ) {
      obj.distanceKm = haversineDistanceKm(
        lat,
        lng,
        obj.coordinates.latitude,
        obj.coordinates.longitude
      );
    }

    return res.status(200).json({
      success: true,
      food: obj,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update a food donation (Donor owner or Admin)
// @route   PUT /api/foods/:id
// @access  Private (Donor / Admin)
export const updateFood = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id);

    if (!food) {
      return res.status(404).json({
        success: false,
        message: 'Food listing not found.',
      });
    }

    const isOwner = food.donor.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this food listing.',
      });
    }

    if (food.status === 'Collected' && req.user.role !== 'Admin') {
      return res.status(400).json({
        success: false,
        message: 'Collected food listings cannot be modified.',
      });
    }

    const {
      name,
      description,
      category,
      quantity,
      unit,
      preparedDate,
      expiryDate,
      pickupLocation,
      latitude,
      longitude,
      storageCondition,
      packagingType,
      allergens,
      safetyNotes,
      status,
    } = req.body;

    if (
      status !== undefined &&
      req.user.role !== 'Admin' &&
      !['Available', 'Cancelled'].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Donors can only update food status to Available or Cancelled.',
      });
    }

    const nextPrepared = preparedDate ? new Date(preparedDate) : food.preparedDate;
    const nextExpiry = expiryDate ? new Date(expiryDate) : food.expiryDate;

    if (nextExpiry <= nextPrepared) {
      return res.status(400).json({
        success: false,
        message: 'Expiry date must be later than the preparation date.',
      });
    }

    if (latitude !== undefined || longitude !== undefined) {
      const parsedCoords = parseCoordinates(latitude, longitude);
      if (parsedCoords === null) {
        return res.status(400).json({
          success: false,
          message: 'Invalid latitude or longitude coordinates.',
        });
      }
      food.coordinates = parsedCoords;
    }

    if (req.file) {
      const uploaded = await uploadImageBuffer(req.file.buffer, 'foodshare/foods');
      if (food.image?.publicId) {
        await deleteCloudinaryImage(food.image.publicId);
      }
      food.image = uploaded;
    }

    if (name !== undefined) food.name = name;
    if (description !== undefined) food.description = description;
    if (category !== undefined) food.category = category;
    if (quantity !== undefined) food.quantity = Number(quantity);
    if (unit !== undefined) food.unit = unit;
    if (preparedDate !== undefined) food.preparedDate = nextPrepared;
    if (expiryDate !== undefined) {
      food.expiryDate = nextExpiry;
      if (nextExpiry > new Date() && food.status === 'Expired') {
        food.status = 'Available';
        food.expiryReminderSent = false;
      }
    }
    if (pickupLocation !== undefined) food.pickupLocation = pickupLocation;
    if (storageCondition !== undefined) food.storageCondition = storageCondition;
    if (packagingType !== undefined) food.packagingType = packagingType;
    if (allergens !== undefined) food.allergens = allergens;
    if (safetyNotes !== undefined) food.safetyNotes = safetyNotes;
    if (status !== undefined) food.status = status;

    await food.save();

    const populatedFood = await food.populate(
      'donor',
      'name organization phone email location'
    );

    return res.status(200).json({
      success: true,
      message: 'Food listing updated successfully.',
      food: populatedFood,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a food donation (Donor owner or Admin)
// @route   DELETE /api/foods/:id
// @access  Private (Donor / Admin)
export const deleteFood = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id);

    if (!food) {
      return res.status(404).json({
        success: false,
        message: 'Food listing not found.',
      });
    }

    const isOwner = food.donor.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this food listing.',
      });
    }

    if (food.image?.publicId) {
      await deleteCloudinaryImage(food.image.publicId);
    }

    await Promise.all([
      FoodRequest.deleteMany({ food: food._id }),
      Report.deleteMany({ food: food._id }),
      food.deleteOne(),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Food listing deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Report unsafe or inappropriate food listing
// @route   POST /api/foods/:id/report
// @access  Private
export const reportFood = async (req, res, next) => {
  try {
    const food = await Food.findById(req.params.id);
    if (!food) {
      return res.status(404).json({
        success: false,
        message: 'Food listing not found.',
      });
    }

    const existingReport = await Report.findOne({
      food: food._id,
      reporter: req.user._id,
      status: 'Open',
    });

    if (existingReport) {
      return res.status(409).json({
        success: false,
        message: 'You already have an open report for this food listing.',
      });
    }

    const { reason, details } = req.body;
    const report = await Report.create({
      food: food._id,
      reporter: req.user._id,
      reason,
      details: details || '',
    });

    food.reportCount = (food.reportCount || 0) + 1;
    food.isFlagged = true;
    await food.save();

    // Notify Admins
    const admins = await User.find({ role: 'Admin', isActive: true });
    for (const admin of admins) {
      await createNotificationSafe({
        recipient: admin._id,
        type: 'report_alert',
        title: 'Food Listing Reported',
        message: `"${food.name}" was reported for "${reason}" by ${req.user.name}.`,
        relatedFood: food._id,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Report submitted for administrator review.',
      report,
    });
  } catch (error) {
    return next(error);
  }
};
