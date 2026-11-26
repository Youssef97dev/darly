import prisma from '../lib/prisma.js';
import { checkRoomAvailability } from '../services/availabilityService.js';
import { deleteLocalFile } from '../services/storageService.js';

// Manager: Get rooms for property
export const getRoomsByProperty = async (req, res) => {
  try {
    const { propertyId } = req.params;
    // Verify ownership
    const property = await prisma.property.findFirst({
      where: { id: propertyId, ownerId: req.user.id }
    });
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const rooms = await prisma.room.findMany({
      where: { propertyId },
      include: {
        _count: { select: { reservations: true, blockedDates: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(rooms);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch rooms', error: err.message });
  }
};

// Manager: Get single room
export const getRoomById = async (req, res) => {
  try {
    const { id } = req.params;
    const room = await prisma.room.findUnique({
      where: { id },
      include: {
        property: true,
        blockedDates: {
          orderBy: { startDate: 'asc' }
        }
      }
    });

    if (!room || room.property.ownerId !== req.user.id) {
      return res.status(404).json({ message: 'Room not found' });
    }

    res.json(room);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch room', error: err.message });
  }
};

// Manager: Create room
export const createRoom = async (req, res) => {
  try {
    const { propertyId } = req.params;
    const property = await prisma.property.findFirst({
      where: { id: propertyId, ownerId: req.user.id }
    });

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    const {
      name,
      roomType,
      basePricePerNight,
      maxAdults,
      coverImage,
      maxChildren,
      description,
      sizeSqm,
      bedConfig,
      amenities,
      galleryImages,
      minStayNights,
      quantity,
      isActive
    } = req.body;

    // Validate Obliged (Required) Fields
    if (!name || !roomType || basePricePerNight === undefined || !maxAdults || !coverImage) {
      return res.status(400).json({
        message: 'Required fields missing: name, roomType, basePricePerNight, maxAdults, and coverImage are required.'
      });
    }

    const room = await prisma.room.create({
      data: {
        propertyId,
        name,
        roomType,
        basePricePerNight: Number(basePricePerNight),
        maxAdults: Number(maxAdults),
        coverImage,
        maxChildren: maxChildren !== undefined ? Number(maxChildren) : 0,
        description: description || null,
        sizeSqm: sizeSqm ? Number(sizeSqm) : null,
        bedConfig: bedConfig || null,
        amenities: amenities || [],
        galleryImages: galleryImages || [],
        minStayNights: minStayNights ? Number(minStayNights) : 1,
        quantity: quantity ? Number(quantity) : 1,
        isActive: isActive !== undefined ? Boolean(isActive) : true
      }
    });

    res.status(201).json(room);
  } catch (err) {
    console.error('Error creating room:', err);
    res.status(500).json({ message: 'Failed to create room', error: err.message });
  }
};

// Manager: Update room
export const updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const existingRoom = await prisma.room.findUnique({
      where: { id },
      include: { property: true }
    });

    if (!existingRoom || existingRoom.property.ownerId !== req.user.id) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const {
      name,
      roomType,
      basePricePerNight,
      maxAdults,
      coverImage,
      maxChildren,
      description,
      sizeSqm,
      bedConfig,
      amenities,
      galleryImages,
      minStayNights,
      quantity,
      isActive
    } = req.body;

    // If cover image replaced, clean up old file
    if (coverImage && existingRoom.coverImage && coverImage !== existingRoom.coverImage) {
      await deleteLocalFile(existingRoom.coverImage);
    }

    // If galleryImages updated, clean up any removed images
    if (galleryImages && Array.isArray(existingRoom.galleryImages)) {
      const removed = existingRoom.galleryImages.filter(img => !galleryImages.includes(img));
      for (const img of removed) {
        await deleteLocalFile(img);
      }
    }

    const updated = await prisma.room.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existingRoom.name,
        roomType: roomType !== undefined ? roomType : existingRoom.roomType,
        basePricePerNight: basePricePerNight !== undefined ? Number(basePricePerNight) : existingRoom.basePricePerNight,
        maxAdults: maxAdults !== undefined ? Number(maxAdults) : existingRoom.maxAdults,
        coverImage: coverImage !== undefined ? coverImage : existingRoom.coverImage,
        maxChildren: maxChildren !== undefined ? Number(maxChildren) : existingRoom.maxChildren,
        description: description !== undefined ? description : existingRoom.description,
        sizeSqm: sizeSqm !== undefined ? (sizeSqm ? Number(sizeSqm) : null) : existingRoom.sizeSqm,
        bedConfig: bedConfig !== undefined ? bedConfig : existingRoom.bedConfig,
        amenities: amenities !== undefined ? amenities : existingRoom.amenities,
        galleryImages: galleryImages !== undefined ? galleryImages : existingRoom.galleryImages,
        minStayNights: minStayNights !== undefined ? Number(minStayNights) : existingRoom.minStayNights,
        quantity: quantity !== undefined ? Number(quantity) : existingRoom.quantity,
        isActive: isActive !== undefined ? Boolean(isActive) : existingRoom.isActive
      }
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update room', error: err.message });
  }
};

// Manager: Delete room (with image cleanup)
export const deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;
    const room = await prisma.room.findUnique({
      where: { id },
      include: { property: true }
    });

    if (!room || room.property.ownerId !== req.user.id) {
      return res.status(404).json({ message: 'Room not found' });
    }

    if (room.coverImage) await deleteLocalFile(room.coverImage);
    if (Array.isArray(room.galleryImages)) {
      for (const img of room.galleryImages) {
        await deleteLocalFile(img);
      }
    }

    await prisma.room.delete({ where: { id } });
    res.json({ message: 'Room and associated images deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete room', error: err.message });
  }
};

// Public: Search available rooms for a property slug with date overlap calculation
export const getAvailableRoomsForProperty = async (req, res) => {
  try {
    const { slug } = req.params;
    const { checkIn, checkOut, adults = 1, children = 0 } = req.query;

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

    const adultsNum = Number(adults) || 1;
    const childrenNum = Number(children) || 0;

    let hasDateFilter = Boolean(checkIn && checkOut);
    let nights = 1;

    if (hasDateFilter) {
      const start = new Date(checkIn);
      const end = new Date(checkOut);
      if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
        return res.status(400).json({ message: 'Invalid check-in or check-out date' });
      }
      nights = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    }

    // Evaluate availability for each room
    const roomsWithAvailability = await Promise.all(
      property.rooms.map(async (room) => {
        let isAvailable = true;
        let reason = null;
        let availableUnits = room.quantity;

        // Check capacity
        if (room.maxAdults < adultsNum) {
          isAvailable = false;
          reason = `Exceeds max adults capacity (${room.maxAdults})`;
        } else if ((room.maxChildren || 0) < childrenNum) {
          isAvailable = false;
          reason = `Exceeds max children capacity (${room.maxChildren || 0})`;
        }

        // Check min stay if dates specified
        if (hasDateFilter && isAvailable && room.minStayNights && nights < room.minStayNights) {
          isAvailable = false;
          reason = `Minimum stay is ${room.minStayNights} night(s)`;
        }

        // Check date overlap if dates specified
        if (hasDateFilter && isAvailable) {
          const avail = await checkRoomAvailability({
            roomId: room.id,
            checkIn,
            checkOut
          });
          isAvailable = avail.available;
          availableUnits = avail.availableUnits;
          if (!isAvailable) {
            reason = 'Sold Out for selected dates';
          }
        }

        const calculatedTotalPrice = Number((room.basePricePerNight * nights).toFixed(2));

        return {
          ...room,
          isAvailable,
          reason,
          availableUnits,
          calculatedTotalPrice,
          nightsCount: nights
        };
      })
    );

    res.json({
      property,
      nights,
      rooms: roomsWithAvailability
    });
  } catch (err) {
    console.error('Error in getAvailableRoomsForProperty:', err);
    res.status(500).json({ message: 'Failed to search rooms', error: err.message });
  }
};
