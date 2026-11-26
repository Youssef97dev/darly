import prisma from '../lib/prisma.js';

// Manager: Get blocked dates for room or property
export const getBlockedDates = async (req, res) => {
  try {
    const { roomId, propertyId } = req.query;

    const where = {};
    if (roomId) {
      where.roomId = roomId;
    } else if (propertyId) {
      where.room = { propertyId, property: { ownerId: req.user.id } };
    } else {
      where.room = { property: { ownerId: req.user.id } };
    }

    const blockedDates = await prisma.blockedDate.findMany({
      where,
      include: {
        room: {
          select: { id: true, name: true, propertyId: true, property: { select: { name: true } } }
        }
      },
      orderBy: { startDate: 'asc' }
    });

    res.json(blockedDates);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch blocked dates', error: err.message });
  }
};

// Manager: Create blocked date entry
export const createBlockedDate = async (req, res) => {
  try {
    const { roomId, startDate, endDate, reason } = req.body;

    if (!roomId || !startDate || !endDate) {
      return res.status(400).json({ message: 'roomId, startDate, and endDate are required' });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
      return res.status(400).json({ message: 'Invalid start or end date' });
    }

    // Verify room belongs to property owned by user
    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: { property: true }
    });

    if (!room || room.property.ownerId !== req.user.id) {
      return res.status(404).json({ message: 'Room not found or unauthorized' });
    }

    const blockedDate = await prisma.blockedDate.create({
      data: {
        roomId,
        startDate: start,
        endDate: end,
        reason: reason || 'Manual Block'
      },
      include: {
        room: { select: { id: true, name: true } }
      }
    });

    res.status(201).json(blockedDate);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create blocked date', error: err.message });
  }
};

// Manager: Delete blocked date
export const deleteBlockedDate = async (req, res) => {
  try {
    const { id } = req.params;
    const blockedDate = await prisma.blockedDate.findUnique({
      where: { id },
      include: { room: { include: { property: true } } }
    });

    if (!blockedDate || blockedDate.room.property.ownerId !== req.user.id) {
      return res.status(404).json({ message: 'Blocked date record not found' });
    }

    await prisma.blockedDate.delete({ where: { id } });
    res.json({ message: 'Blocked date removed successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete blocked date', error: err.message });
  }
};
