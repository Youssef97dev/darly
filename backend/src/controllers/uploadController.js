import { processAndSaveImage } from '../services/storageService.js';

export const uploadCoverImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No image file uploaded' });
    }

    const folder = req.query.folder === 'properties' ? 'properties' : 'rooms';
    const relativeUrl = await processAndSaveImage(req.file.buffer, folder);

    res.status(201).json({
      message: 'Cover image processed and stored successfully',
      url: relativeUrl
    });
  } catch (err) {
    console.error('Upload cover image error:', err);
    res.status(500).json({ message: 'Failed to process image', error: err.message });
  }
};

export const uploadGalleryImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No image files uploaded' });
    }

    const folder = req.query.folder === 'properties' ? 'properties' : 'rooms';
    const urls = [];

    for (const file of req.files) {
      const url = await processAndSaveImage(file.buffer, folder);
      urls.push(url);
    }

    res.status(201).json({
      message: `${urls.length} images processed and stored successfully`,
      urls
    });
  } catch (err) {
    console.error('Upload gallery images error:', err);
    res.status(500).json({ message: 'Failed to process images', error: err.message });
  }
};
