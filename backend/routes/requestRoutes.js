import express from 'express';
import { body, param } from 'express-validator';
import {
  cancelFoodRequest,
  createFoodRequest,
  getMyRequests,
  getReceivedRequests,
  updateRequestStatus,
} from '../controllers/requestController.js';
import {
  authorize,
  protect,
  validateRequest,
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.post(
  '/',
  protect,
  authorize('Receiver'),
  [
    body('foodId')
      .custom((value, { req }) => Boolean(value || req.body.food))
      .withMessage('Food ID is required.')
      .bail()
      .custom((value, { req }) => {
        const target = value || req.body.food;
        return /^[a-f\d]{24}$/i.test(String(target));
      })
      .withMessage('Invalid food ID format.'),
    body('quantityRequested')
      .notEmpty()
      .withMessage('Requested quantity is required.')
      .isInt({ min: 1 })
      .withMessage('Requested quantity must be at least 1.'),
  ],
  validateRequest,
  createFoodRequest
);

router.get('/my', protect, authorize('Receiver'), getMyRequests);

router.get('/received', protect, authorize('Donor'), getReceivedRequests);

router.put(
  '/:id/status',
  protect,
  authorize('Donor', 'Admin'),
  [
    param('id').isMongoId().withMessage('Invalid request ID format.'),
    body('status')
      .notEmpty()
      .withMessage('Status is required.')
      .isIn(['Accepted', 'Rejected', 'Collected'])
      .withMessage('Status must be Accepted, Rejected, or Collected.'),
  ],
  validateRequest,
  updateRequestStatus
);

router.put(
  '/:id/cancel',
  protect,
  authorize('Receiver', 'Admin'),
  [param('id').isMongoId().withMessage('Invalid request ID format.')],
  validateRequest,
  cancelFoodRequest
);

export default router;
