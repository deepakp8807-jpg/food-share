import express from 'express';
import { param } from 'express-validator';
import {
  getMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notificationController.js';
import { protect, validateRequest } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getMyNotifications);
router.put('/read-all', protect, markAllNotificationsRead);
router.put(
  '/:id/read',
  protect,
  [param('id').isMongoId().withMessage('Invalid notification ID format.')],
  validateRequest,
  markNotificationRead
);

export default router;
