import { Router } from 'express';
import { getDashboardOverview } from '../controllers/dashboardController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/overview', authenticateToken, getDashboardOverview);

export default router;
