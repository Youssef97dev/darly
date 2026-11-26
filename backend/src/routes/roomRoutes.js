import { Router } from 'express';
import {
  getRoomsByProperty,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
  getAvailableRoomsForProperty
} from '../controllers/roomController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

// Public search for booking engine
router.get('/public/availability/:slug', getAvailableRoomsForProperty);

// Manager protected routes
router.get('/property/:propertyId', authenticateToken, getRoomsByProperty);
router.get('/:id', authenticateToken, getRoomById);
router.post('/property/:propertyId', authenticateToken, createRoom);
router.put('/:id', authenticateToken, updateRoom);
router.delete('/:id', authenticateToken, deleteRoom);

export default router;
