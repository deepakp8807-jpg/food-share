import express from 'express';
import { body, param } from 'express-validator';
import {
  getAdminFoods,
  getAdminOverview,
  getAdminReports,
  getAdminRequests,
  getAdminUsers,
  moderateFood,
  resolveReport,
  toggleUserStatus,
} from '../controllers/adminController.js';
import {
  authorize,
  protect,
  validateRequest,
} from '../middleware/authMiddleware.js';
import { FOOD_STATUSES } from '../models/Food.js';
import { REPORT_STATUSES } from '../models/Report.js';

const router = express.Router();

router.use(protect, authorize('Admin'));

router.get('/overview', getAdminOverview);
router.get('/users', getAdminUsers);
router.put(
  '/users/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid user ID format.'),
    body('isActive').isBoolean().withMessage('isActive must be a boolean.'),
  ],
  validateRequest,
  toggleUserStatus
);

router.get('/foods', getAdminFoods);
router.put(
  '/foods/:id/moderate',
  [
    param('id').isMongoId().withMessage('Invalid food ID format.'),
    body('status')
      .optional()
      .isIn(FOOD_STATUSES)
      .withMessage(`Status must be one of: ${FOOD_STATUSES.join(', ')}.`),
  ],
  validateRequest,
  moderateFood
);

router.get('/requests', getAdminRequests);
router.get('/reports', getAdminReports);
router.put(
  '/reports/:id/resolve',
  [
    param('id').isMongoId().withMessage('Invalid report ID format.'),
    body('status')
      .optional()
      .isIn(REPORT_STATUSES)
      .withMessage(`Status must be one of: ${REPORT_STATUSES.join(', ')}.`),
  ],
  validateRequest,
  resolveReport
);

export default router;
