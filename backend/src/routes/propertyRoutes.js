import { Router } from 'express';
import {
  getMyProperties,
  getPropertyById,
  createProperty,
  updateProperty,
  deleteProperty,
  getPublicPropertyBySlug
} from '../controllers/propertyController.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

// Public route for booking engine
router.get('/public/:slug', getPublicPropertyBySlug);

// Manager protected routes
router.use(authenticateToken);
router.get('/', getMyProperties);
router.get('/:id', getPropertyById);
router.post('/', createProperty);
router.put('/:id', updateProperty);
router.delete('/:id', deleteProperty);

export default router;
