import { Router } from 'express';
import {
  getBlockedDates,
  createBlockedDate,
  deleteBlockedDate
} from '../controllers/blockedDateController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.use(authenticateToken);
router.get('/', getBlockedDates);
router.post('/', createBlockedDate);
router.delete('/:id', deleteBlockedDate);

export default router;
