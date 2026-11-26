import multer from 'multer';
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

export const ensureUploadDirectories = () => {
  const dirs = [
    path.join(UPLOADS_ROOT, 'properties'),
    path.join(UPLOADS_ROOT, 'rooms')
  ];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'), false);
  }
};

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 10
  },
  fileFilter
});

export const processAndSaveImage = async (buffer, targetFolder = 'rooms') => {
  ensureUploadDirectories();
  const folder = targetFolder === 'properties' ? 'properties' : 'rooms';
  const filename = `${crypto.randomUUID()}.webp`;
  const destinationPath = path.join(UPLOADS_ROOT, folder, filename);

  await sharp(buffer)
    .resize({ width: 1600, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(destinationPath);

  return `/uploads/${folder}/${filename}`;
};

export const deleteLocalFile = async (relativePath) => {
  if (!relativePath || typeof relativePath !== 'string') return;
  try {
    const cleanPath = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
    const resolvedPath = path.resolve(__dirname, '../../', cleanPath);

    // Path-traversal check: verify resolved path starts with UPLOADS_ROOT
    if (!resolvedPath.startsWith(UPLOADS_ROOT)) {
      console.warn(`[Storage] Path traversal blocked: ${relativePath}`);
      return;
    }

    if (fs.existsSync(resolvedPath)) {
      await fs.promises.unlink(resolvedPath);
      console.log(`[Storage] Cleaned up file: ${relativePath}`);
    }
  } catch (error) {
    console.error(`[Storage] Error deleting local file ${relativePath}:`, error.message);
  }
};
