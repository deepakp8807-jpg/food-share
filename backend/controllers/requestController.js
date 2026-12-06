import Food from '../models/Food.js';
import FoodRequest from '../models/FoodRequest.js';
import { createNotificationSafe } from '../utils/expiryMonitor.js';

const syncFoodStatusFromRequests = async (food) => {
  if (new Date(food.expiryDate) <= new Date() && food.status !== 'Collected') {
    food.status = 'Expired';
    await food.save();
    return food;
  }

  if (food.quantity <= 0) {
    food.status = 'Collected';
    await food.save();
    return food;
  }

  const [acceptedCount, pendingCount] = await Promise.all([
    FoodRequest.countDocuments({ food: food._id, status: 'Accepted' }),
    FoodRequest.countDocuments({ food: food._id, status: 'Pending' }),
  ]);

  if (acceptedCount > 0) {
    food.status = 'Reserved';
  } else if (pendingCount > 0) {
    food.status = 'Requested';
  } else {
    food.status = 'Available';
  }

  await food.save();
  return food;
};

// @desc    Create a food pickup request
// @route   POST /api/requests
// @access  Private (Receiver)
export const createFoodRequest = async (req, res, next) => {
  try {
    const foodId = req.body.foodId || req.body.food;
    const quantityRequested = Number(req.body.quantityRequested);
    const { message, pickupTime } = req.body;

    const food = await Food.findById(foodId);

    if (!food) {
      return res.status(404).json({
        success: false,
        message: 'Food listing not found.',
      });
    }

    if (food.donor.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot request your own food donation.',
      });
    }

    if (new Date(food.expiryDate) <= new Date()) {
      food.status = 'Expired';
      await food.save();
      return res.status(400).json({
        success: false,
        message: 'This food item has expired and can no longer be requested.',
      });
    }

    if (!['Available', 'Requested'].includes(food.status) || food.quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: `Food listing is currently ${food.status} and unavailable for requests.`,
      });
    }

    const existingRequest = await FoodRequest.findOne({
      food: food._id,
      receiver: req.user._id,
      status: { $in: ['Pending', 'Accepted'] },
    });

    if (existingRequest) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active request for this food item.',
      });
    }

    if (quantityRequested > food.quantity) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity (${quantityRequested}) exceeds available quantity (${food.quantity} ${food.unit}).`,
      });
    }

    const foodRequest = await FoodRequest.create({
      food: food._id,
      receiver: req.user._id,
      donor: food.donor,
      quantityRequested,
      message: message || '',
      pickupTime: pickupTime || '',
      status: 'Pending',
    });

    if (food.status === 'Available') {
      food.status = 'Requested';
      await food.save();
    }

    await createNotificationSafe({
      recipient: food.donor,
      type: 'request_received',
      title: 'New Food Request Received',
      message: `${req.user.name} requested ${quantityRequested} ${food.unit} of "${food.name}".`,
      relatedFood: food._id,
      relatedRequest: foodRequest._id,
    });

    const populatedRequest = await foodRequest.populate([
      { path: 'food', select: 'name category quantity unit pickupLocation status expiryDate image' },
      { path: 'donor', select: 'name organization phone email location' },
      { path: 'receiver', select: 'name organization phone email location' },
    ]);

    return res.status(201).json({
      success: true,
      message: 'Food request submitted successfully.',
      request: populatedRequest,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get requests submitted by logged-in receiver (paginated)
// @route   GET /api/requests/my
// @access  Private (Receiver)
export const getMyRequests = async (req, res, next) => {
  try {
    const pageNum = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [requests, total] = await Promise.all([
      FoodRequest.find({ receiver: req.user._id })
        .populate('food', 'name category quantity unit pickupLocation status expiryDate image')
        .populate('donor', 'name organization phone email location')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      FoodRequest.countDocuments({ receiver: req.user._id }),
    ]);

    return res.status(200).json({
      success: true,
      count: requests.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      requests,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get requests received by logged-in donor (paginated)
// @route   GET /api/requests/received
// @access  Private (Donor)
export const getReceivedRequests = async (req, res, next) => {
  try {
    const pageNum = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [requests, total] = await Promise.all([
      FoodRequest.find({ donor: req.user._id })
        .populate('food', 'name category quantity unit pickupLocation status expiryDate image')
        .populate('receiver', 'name organization phone email location')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      FoodRequest.countDocuments({ donor: req.user._id }),
    ]);

    return res.status(200).json({
      success: true,
      count: requests.length,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      requests,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update request status (Accept, Reject, or Collected) with atomic concurrency safety
// @route   PUT /api/requests/:id/status
// @access  Private (Donor owner or Admin)
export const updateRequestStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    let foodRequest = await FoodRequest.findById(req.params.id);
    if (!foodRequest) {
      return res.status(404).json({
        success: false,
        message: 'Food request not found.',
      });
    }

    const isDonorOwner = foodRequest.donor.toString() === req.user._id.toString();
    if (!isDonorOwner && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this request.',
      });
    }

    if (['Rejected', 'Collected', 'Cancelled'].includes(foodRequest.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status of a request that is already ${foodRequest.status}.`,
      });
    }

    let food = await Food.findById(foodRequest.food);
    if (!food) {
      return res.status(404).json({
        success: false,
        message: 'Associated food listing no longer exists.',
      });
    }

    if (new Date(food.expiryDate) <= new Date() && status !== 'Rejected') {
      food.status = 'Expired';
      await food.save();
      return res.status(400).json({
        success: false,
        message: 'Cannot accept or collect expired food.',
      });
    }

    if (status === 'Accepted') {
      if (foodRequest.status !== 'Pending') {
        return res.status(400).json({
          success: false,
          message: 'Only pending requests can be accepted.',
        });
      }

      if (foodRequest.quantityRequested > food.quantity) {
        return res.status(400).json({
          success: false,
          message: `Cannot accept request: requested quantity (${foodRequest.quantityRequested}) exceeds remaining food quantity (${food.quantity}).`,
        });
      }

      const claimed = await FoodRequest.findOneAndUpdate(
        { _id: foodRequest._id, status: 'Pending' },
        { $set: { status: 'Accepted' } },
        { new: true }
      );
      if (!claimed) {
        return res.status(409).json({
          success: false,
          message: 'Request state changed concurrently. Please refresh and try again.',
        });
      }
      foodRequest = claimed;
      await syncFoodStatusFromRequests(food);

      await createNotificationSafe({
        recipient: foodRequest.receiver,
        type: 'request_accepted',
        title: 'Food Request Accepted',
        message: `Your request for "${food.name}" (${foodRequest.quantityRequested} ${food.unit}) was accepted!`,
        relatedFood: food._id,
        relatedRequest: foodRequest._id,
      });

      await createNotificationSafe({
        recipient: foodRequest.receiver,
        type: 'collection_reminder',
        title: 'Food Collection Reminder',
        message: `Remember to collect "${food.name}" from ${food.pickupLocation}${
          foodRequest.pickupTime ? ` (${foodRequest.pickupTime})` : ''
        } before expiry.`,
        relatedFood: food._id,
        relatedRequest: foodRequest._id,
      });
    } else if (status === 'Rejected') {
      foodRequest.status = 'Rejected';
      await foodRequest.save();
      await syncFoodStatusFromRequests(food);

      await createNotificationSafe({
        recipient: foodRequest.receiver,
        type: 'request_rejected',
        title: 'Food Request Rejected',
        message: `Your request for "${food.name}" was declined by the donor.`,
        relatedFood: food._id,
        relatedRequest: foodRequest._id,
      });
    } else if (status === 'Collected') {
      if (foodRequest.status !== 'Accepted') {
        return res.status(400).json({
          success: false,
          message: 'Request must be Accepted before marking as Collected.',
        });
      }

      const claimedReq = await FoodRequest.findOneAndUpdate(
        { _id: foodRequest._id, status: 'Accepted' },
        { $set: { status: 'Collected' } },
        { new: true }
      );

      if (!claimedReq) {
        return res.status(409).json({
          success: false,
          message: 'Request was already processed concurrently.',
        });
      }

      const updatedFood = await Food.findOneAndUpdate(
        { _id: food._id, quantity: { $gte: foodRequest.quantityRequested } },
        { $inc: { quantity: -foodRequest.quantityRequested } },
        { new: true }
      );

      if (!updatedFood) {
        // Rollback request status if concurrent collection depleted available stock
        await FoodRequest.findOneAndUpdate(
          { _id: foodRequest._id, status: 'Collected' },
          { $set: { status: 'Accepted' } }
        );
        return res.status(409).json({
          success: false,
          message: `Insufficient food quantity remaining (${food.quantity}) to collect ${foodRequest.quantityRequested}.`,
        });
      }

      foodRequest = claimedReq;
      food = updatedFood;
      await syncFoodStatusFromRequests(food);
    }

    const populatedRequest = await foodRequest.populate([
      { path: 'food', select: 'name category quantity unit pickupLocation status expiryDate image' },
      { path: 'donor', select: 'name organization phone email location' },
      { path: 'receiver', select: 'name organization phone email location' },
    ]);

    return res.status(200).json({
      success: true,
      message: `Request marked as ${foodRequest.status}.`,
      request: populatedRequest,
      food,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Cancel a food request (Receiver owner or Admin)
// @route   PUT /api/requests/:id/cancel
// @access  Private (Receiver owner or Admin)
export const cancelFoodRequest = async (req, res, next) => {
  try {
    const foodRequest = await FoodRequest.findById(req.params.id);

    if (!foodRequest) {
      return res.status(404).json({
        success: false,
        message: 'Food request not found.',
      });
    }

    const isReceiverOwner =
      foodRequest.receiver.toString() === req.user._id.toString();
    if (!isReceiverOwner && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this request.',
      });
    }

    if (!['Pending', 'Accepted'].includes(foodRequest.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a request that is already ${foodRequest.status}.`,
      });
    }

    foodRequest.status = 'Cancelled';
    await foodRequest.save();

    const food = await Food.findById(foodRequest.food);
    if (food && !['Collected', 'Expired'].includes(food.status)) {
      await syncFoodStatusFromRequests(food);
    }

    return res.status(200).json({
      success: true,
      message: 'Food request cancelled successfully.',
      request: foodRequest,
    });
  } catch (error) {
    return next(error);
  }
};
