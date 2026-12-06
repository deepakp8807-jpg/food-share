import express from 'express';
import { body } from 'express-validator';
import {
  getMe,
  loginUser,
  registerUser,
} from '../controllers/authController.js';
import { protect, validateRequest } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/errorMiddleware.js';

const router = express.Router();

const PUBLIC_REGISTER_ROLES = ['Donor', 'Receiver'];

router.post(
  '/register',
  authRateLimiter,
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Full name is required.')
      .isLength({ min: 2 })
      .withMessage('Name must be at least 2 characters.'),
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required.')
      .isEmail()
      .withMessage('Please provide a valid email address.'),
    body('password')
      .notEmpty()
      .withMessage('Password is required.')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters.'),
    body('phone')
      .trim()
      .notEmpty()
      .withMessage('Phone number is required.'),
    body('role')
      .optional()
      .isIn(PUBLIC_REGISTER_ROLES)
      .withMessage('Public registration role must be Donor or Receiver.'),
  ],
  validateRequest,
  registerUser
);

router.post(
  '/login',
  authRateLimiter,
  [
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required.')
      .isEmail()
      .withMessage('Please provide a valid email address.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  loginUser
);

router.get('/me', protect, getMe);

export default router;
