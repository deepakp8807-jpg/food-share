import express from 'express';
import { body, param } from 'express-validator';
import {
  createFood,
  deleteFood,
  getFoodById,
  getFoods,
  reportFood,
  updateFood,
} from '../controllers/foodController.js';
import { uploadSingleImage } from '../config/cloudinary.js';
import {
  authorize,
  protect,
  validateRequest,
} from '../middleware/authMiddleware.js';
import {
  FOOD_CATEGORIES,
  FOOD_STATUSES,
  STORAGE_CONDITIONS,
} from '../models/Food.js';
import { REPORT_REASONS } from '../models/Report.js';

const router = express.Router();

router.get('/', getFoods);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid food ID format.')],
  validateRequest,
  getFoodById
);

router.post(
  '/',
  protect,
  authorize('Donor'),
  uploadSingleImage,
  [
    body('name').trim().notEmpty().withMessage('Food name is required.'),
    body('category')
      .notEmpty()
      .withMessage('Food category is required.')
      .isIn(FOOD_CATEGORIES)
      .withMessage(`Category must be one of: ${FOOD_CATEGORIES.join(', ')}.`),
    body('quantity')
      .notEmpty()
      .withMessage('Quantity is required.')
      .isFloat({ gt: 0 })
      .withMessage('Quantity must be a positive number.'),
    body('unit').trim().notEmpty().withMessage('Unit is required.'),
    body('preparedDate')
      .notEmpty()
      .withMessage('Preparation date is required.')
      .isISO8601()
      .withMessage('Preparation date must be a valid ISO date.'),
    body('expiryDate')
      .notEmpty()
      .withMessage('Expiry date is required.')
      .isISO8601()
      .withMessage('Expiry date must be a valid ISO date.'),
    body('pickupLocation')
      .trim()
      .notEmpty()
      .withMessage('Pickup location is required.'),
    body('storageCondition')
      .optional()
      .isIn(STORAGE_CONDITIONS)
      .withMessage(`Storage condition must be one of: ${STORAGE_CONDITIONS.join(', ')}.`),
  ],
  validateRequest,
  createFood
);

router.put(
  '/:id',
  protect,
  authorize('Donor', 'Admin'),
  uploadSingleImage,
  [
    param('id').isMongoId().withMessage('Invalid food ID format.'),
    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Food name cannot be empty.'),
    body('category')
      .optional()
      .isIn(FOOD_CATEGORIES)
      .withMessage(`Category must be one of: ${FOOD_CATEGORIES.join(', ')}.`),
    body('quantity')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Quantity cannot be negative.'),
    body('unit')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Unit cannot be empty.'),
    body('preparedDate')
      .optional()
      .isISO8601()
      .withMessage('Preparation date must be a valid ISO date.'),
    body('expiryDate')
      .optional()
      .isISO8601()
      .withMessage('Expiry date must be a valid ISO date.'),
    body('pickupLocation')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Pickup location cannot be empty.'),
    body('status')
      .optional()
      .isIn(FOOD_STATUSES)
      .withMessage(`Status must be one of: ${FOOD_STATUSES.join(', ')}.`),
    body('storageCondition')
      .optional()
      .isIn(STORAGE_CONDITIONS)
      .withMessage(`Storage condition must be one of: ${STORAGE_CONDITIONS.join(', ')}.`),
  ],
  validateRequest,
  updateFood
);

router.delete(
  '/:id',
  protect,
  authorize('Donor', 'Admin'),
  [param('id').isMongoId().withMessage('Invalid food ID format.')],
  validateRequest,
  deleteFood
);

router.post(
  '/:id/report',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid food ID format.'),
    body('reason')
      .notEmpty()
      .withMessage('Report reason is required.')
      .isIn(REPORT_REASONS)
      .withMessage(`Reason must be one of: ${REPORT_REASONS.join(', ')}.`),
  ],
  validateRequest,
  reportFood
);

export default router;
