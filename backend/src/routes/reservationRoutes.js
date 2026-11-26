import { Router } from 'express';
import {
  createPublicReservation,
  createManualReservation,
  getReservations,
  getReservationById,
  updateReservationStatus,
  getCalendarData,
  exportReservationsCsv
} from '../controllers/reservationController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

// Public booking submission
router.post('/public', createPublicReservation);

// Manager protected routes
router.get('/', authenticateToken, getReservations);
router.get('/calendar', authenticateToken, getCalendarData);
router.get('/export/csv', authenticateToken, exportReservationsCsv);
router.get('/:id', authenticateToken, getReservationById);
router.post('/manual', authenticateToken, createManualReservation);
router.patch('/:id/status', authenticateToken, updateReservationStatus);

export default router;
