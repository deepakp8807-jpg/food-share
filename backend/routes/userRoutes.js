import express from 'express';
import { body, param } from 'express-validator';
import {
  addSavedLocation,
  getUserProfile,
  removeSavedLocation,
  updateUserProfile,
} from '../controllers/userController.js';
import { uploadSingleImage } from '../config/cloudinary.js';
import { protect, validateRequest } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/profile', protect, getUserProfile);

router.put(
  '/profile',
  protect,
  uploadSingleImage,
  [
    body('name')
      .optional()
      .trim()
      .isLength({ min: 2 })
      .withMessage('Name must be at least 2 characters.'),
    body('email')
      .optional()
      .trim()
      .isEmail()
      .withMessage('Please provide a valid email address.'),
    body('phone')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Phone number cannot be empty.'),
  ],
  validateRequest,
  updateUserProfile
);

router.post(
  '/locations',
  protect,
  [
    body('label').trim().notEmpty().withMessage('Location label is required.'),
    body('address').trim().notEmpty().withMessage('Address is required.'),
  ],
  validateRequest,
  addSavedLocation
);

router.delete(
  '/locations/:locationId',
  protect,
  [param('locationId').isMongoId().withMessage('Invalid location ID format.')],
  validateRequest,
  removeSavedLocation
);

export default router;
