import { Router } from 'express';
import { uploadCoverImage, uploadGalleryImages } from '../controllers/uploadController.js';
import { uploadMiddleware } from '../services/storageService.js';
import { authenticateToken } from '../middlewares/authMiddleware.js';

const router = Router();

router.use(authenticateToken);
router.post('/single', uploadMiddleware.single('image'), uploadCoverImage);
router.post('/multiple', uploadMiddleware.array('images', 10), uploadGalleryImages);

export default router;
