import prisma from '../lib/prisma.js';
import { deleteLocalFile } from '../services/storageService.js';

// Helper to make URL-safe slug
const slugify = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-');
};

// Manager: List all properties owned by current user
export const getMyProperties = async (req, res) => {
  try {
    const properties = await prisma.property.findMany({
      where: { ownerId: req.user.id },
      include: {
        _count: {
          select: { rooms: true, reservations: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(properties);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch properties', error: err.message });
  }
};

// Manager: Get specific property by ID
export const getPropertyById = async (req, res) => {
  try {
    const property = await prisma.property.findFirst({
      where: { id: req.params.id, ownerId: req.user.id },
      include: {
        rooms: true,
        _count: { select: { reservations: true } }
      }
    });
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }
    res.json(property);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch property', error: err.message });
  }
};

// Manager: Create property
export const createProperty = async (req, res) => {
  try {
    const {
      name,
      slug: customSlug,
      type,
      websiteUrl,
      contactEmail,
      phone,
      address,
      city,
      currency,
      description,
      logoUrl,
      coverImage,
      checkInTime,
      checkOutTime
    } = req.body;

    if (!name || !contactEmail) {
      return res.status(400).json({ message: 'Property name and contact email are required' });
    }

    let slug = customSlug ? slugify(customSlug) : slugify(name);
    // Ensure slug uniqueness
    let existing = await prisma.property.findUnique({ where: { slug } });
    let counter = 1;
    while (existing) {
      slug = `${slugify(customSlug || name)}-${counter++}`;
      existing = await prisma.property.findUnique({ where: { slug } });
    }

    const property = await prisma.property.create({
      data: {
        ownerId: req.user.id,
        name,
        slug,
        type: type || 'RIAD',
        websiteUrl: websiteUrl || null,
        contactEmail,
        phone: phone || null,
        address: address || null,
        city: city || null,
        currency: currency || 'EUR',
        description: description || null,
        logoUrl: logoUrl || null,
        coverImage: coverImage || null,
        checkInTime: checkInTime || '15:00',
        checkOutTime: checkOutTime || '11:00'
      }
    });

    res.status(201).json(property);
  } catch (err) {
    console.error('Error creating property:', err);
    res.status(500).json({ message: 'Failed to create property', error: err.message });
  }
};

// Manager: Update property
export const updateProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const existingProperty = await prisma.property.findFirst({
      where: { id, ownerId: req.user.id }
    });

    if (!existingProperty) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const {
      name,
      slug: newSlug,
      type,
      websiteUrl,
      contactEmail,
      phone,
      address,
      city,
      currency,
      description,
      logoUrl,
      coverImage,
      checkInTime,
      checkOutTime
    } = req.body;

    let updatedSlug = existingProperty.slug;
    if (newSlug && slugify(newSlug) !== existingProperty.slug) {
      const candidateSlug = slugify(newSlug);
      const duplicate = await prisma.property.findFirst({
        where: { slug: candidateSlug, id: { not: id } }
      });
      if (duplicate) {
        return res.status(409).json({ message: 'Slug is already in use by another property' });
      }
      updatedSlug = candidateSlug;
    }

    // If coverImage replaced, delete previous local file
    if (coverImage && existingProperty.coverImage && coverImage !== existingProperty.coverImage) {
      await deleteLocalFile(existingProperty.coverImage);
    }

    const updated = await prisma.property.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existingProperty.name,
        slug: updatedSlug,
        type: type !== undefined ? type : existingProperty.type,
        websiteUrl: websiteUrl !== undefined ? websiteUrl : existingProperty.websiteUrl,
        contactEmail: contactEmail !== undefined ? contactEmail : existingProperty.contactEmail,
        phone: phone !== undefined ? phone : existingProperty.phone,
        address: address !== undefined ? address : existingProperty.address,
        city: city !== undefined ? city : existingProperty.city,
        currency: currency !== undefined ? currency : existingProperty.currency,
        description: description !== undefined ? description : existingProperty.description,
        logoUrl: logoUrl !== undefined ? logoUrl : existingProperty.logoUrl,
        coverImage: coverImage !== undefined ? coverImage : existingProperty.coverImage,
        checkInTime: checkInTime !== undefined ? checkInTime : existingProperty.checkInTime,
        checkOutTime: checkOutTime !== undefined ? checkOutTime : existingProperty.checkOutTime
      }
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update property', error: err.message });
  }
};

// Manager: Delete property (with local file cleanup)
export const deleteProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await prisma.property.findFirst({
      where: { id, ownerId: req.user.id },
      include: { rooms: true }
    });

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    // Clean up images for property
    if (property.coverImage) await deleteLocalFile(property.coverImage);
    if (property.logoUrl) await deleteLocalFile(property.logoUrl);

    // Clean up images for all rooms in property
    for (const room of property.rooms) {
      if (room.coverImage) await deleteLocalFile(room.coverImage);
      if (Array.isArray(room.galleryImages)) {
        for (const img of room.galleryImages) {
          await deleteLocalFile(img);
        }
      }
    }

    await prisma.property.delete({ where: { id } });
    res.json({ message: 'Property and associated media deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete property', error: err.message });
  }
};

// Public: Get property by slug for guest booking engine
export const getPublicPropertyBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const property = await prisma.property.findUnique({
      where: { slug },
      include: {
        rooms: {
          where: { isActive: true },
          orderBy: { basePricePerNight: 'asc' }
        }
      }
    });

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    res.json(property);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch public property details', error: err.message });
  }
};
