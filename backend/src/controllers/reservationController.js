import prisma from '../lib/prisma.js';
import { createReservationWithLock } from '../services/availabilityService.js';
import { emailService } from '../services/emailService.js';

// Public: Create reservation request via booking page
export const createPublicReservation = async (req, res) => {
  try {
    const {
      propertyId,
      roomId,
      guestName,
      guestEmail,
      guestPhone,
      guestNotes,
      checkIn,
      checkOut,
      adults,
      children
    } = req.body;

    if (!propertyId || !roomId || !guestName || !guestEmail || !checkIn || !checkOut || !adults) {
      return res.status(400).json({
        message: 'Missing required fields: propertyId, roomId, guestName, guestEmail, checkIn, checkOut, and adults are required.'
      });
    }

    const reservation = await createReservationWithLock({
      propertyId,
      roomId,
      guestName,
      guestEmail,
      guestPhone,
      guestNotes,
      checkIn,
      checkOut,
      adults,
      children,
      source: 'DIRECT_LINK'
    });

    // Fire emails asynchronously without blocking response
    emailService.sendGuestRequestReceived({
      reservation,
      property: reservation.property,
      room: reservation.room
    }).catch(err => console.error('Failed to send guest request email:', err));

    emailService.sendManagerNewRequest({
      reservation,
      property: reservation.property,
      room: reservation.room
    }).catch(err => console.error('Failed to send manager request email:', err));

    res.status(201).json({
      message: 'Reservation request submitted successfully',
      reservation
    });
  } catch (err) {
    console.error('Error creating public reservation:', err);
    res.status(400).json({ message: err.message || 'Failed to submit reservation' });
  }
};

// Manager: Create manual reservation (Phone / WhatsApp)
export const createManualReservation = async (req, res) => {
  try {
    const {
      propertyId,
      roomId,
      guestName,
      guestEmail,
      guestPhone,
      guestNotes,
      checkIn,
      checkOut,
      adults,
      children,
      status
    } = req.body;

    if (!propertyId || !roomId || !guestName || !guestEmail || !checkIn || !checkOut || !adults) {
      return res.status(400).json({ message: 'Missing required reservation fields' });
    }

    // Verify property belongs to current manager
    const property = await prisma.property.findFirst({
      where: { id: propertyId, ownerId: req.user.id }
    });
    if (!property) {
      return res.status(403).json({ message: 'Unauthorized property' });
    }

    const reservation = await createReservationWithLock({
      propertyId,
      roomId,
      guestName,
      guestEmail,
      guestPhone,
      guestNotes,
      checkIn,
      checkOut,
      adults,
      children,
      source: 'MANUAL'
    });

    // If manager created it directly as CONFIRMED
    if (status === 'CONFIRMED') {
      const confirmedReservation = await prisma.reservation.update({
        where: { id: reservation.id },
        data: { status: 'CONFIRMED' },
        include: { property: true, room: true }
      });

      emailService.sendGuestConfirmation({
        reservation: confirmedReservation,
        property: confirmedReservation.property,
        room: confirmedReservation.room
      }).catch(err => console.error('Failed to send confirmation email:', err));

      return res.status(201).json({
        message: 'Manual reservation created and confirmed',
        reservation: confirmedReservation
      });
    }

    res.status(201).json({
      message: 'Manual reservation created as pending',
      reservation
    });
  } catch (err) {
    console.error('Error creating manual reservation:', err);
    res.status(400).json({ message: err.message || 'Failed to create manual reservation' });
  }
};

// Manager: List reservations with filter and search
export const getReservations = async (req, res) => {
  try {
    const { propertyId, status, search, startDate, endDate, roomId } = req.query;

    const where = {
      property: { ownerId: req.user.id }
    };

    if (propertyId) {
      where.propertyId = propertyId;
    }

    if (roomId) {
      where.roomId = roomId;
    }

    if (status && ['PENDING', 'CONFIRMED', 'CANCELLED', 'DECLINED'].includes(status)) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { bookingRef: { contains: search, mode: 'insensitive' } },
        { guestName: { contains: search, mode: 'insensitive' } },
        { guestEmail: { contains: search, mode: 'insensitive' } },
        { guestPhone: { contains: search, mode: 'insensitive' } }
      ];
    }

    if (startDate && endDate) {
      where.checkIn = { gte: new Date(startDate) };
      where.checkOut = { lte: new Date(endDate) };
    }

    const reservations = await prisma.reservation.findMany({
      where,
      include: {
        property: { select: { id: true, name: true, slug: true, currency: true } },
        room: { select: { id: true, name: true, roomType: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(reservations);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch reservations', error: err.message });
  }
};

// Manager: Get single reservation
export const getReservationById = async (req, res) => {
  try {
    const { id } = req.params;
    const reservation = await prisma.reservation.findFirst({
      where: {
        id,
        property: { ownerId: req.user.id }
      },
      include: {
        property: true,
        room: true
      }
    });

    if (!reservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }

    res.json(reservation);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch reservation', error: err.message });
  }
};

// Manager: Update reservation status (CONFIRM / DECLINE / CANCEL)
export const updateReservationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['CONFIRMED', 'DECLINED', 'CANCELLED', 'PENDING'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const existingReservation = await prisma.reservation.findFirst({
      where: {
        id,
        property: { ownerId: req.user.id }
      },
      include: { property: true, room: true }
    });

    if (!existingReservation) {
      return res.status(404).json({ message: 'Reservation not found' });
    }

    const updated = await prisma.reservation.update({
      where: { id },
      data: { status },
      include: { property: true, room: true }
    });

    // Trigger emails based on status change
    if (status === 'CONFIRMED') {
      emailService.sendGuestConfirmation({
        reservation: updated,
        property: updated.property,
        room: updated.room
      }).catch(err => console.error('Failed to send confirmation email:', err));
    } else if (status === 'DECLINED' || status === 'CANCELLED') {
      emailService.sendGuestCancellation({
        reservation: updated,
        property: updated.property,
        room: updated.room,
        status
      }).catch(err => console.error('Failed to send cancellation email:', err));
    }

    res.json({
      message: `Reservation marked as ${status}`,
      reservation: updated
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update reservation status', error: err.message });
  }
};

// Manager: Get Calendar Events (Rooms + Reservations + Blocked Dates)
export const getCalendarData = async (req, res) => {
  try {
    const { propertyId, month, year } = req.query;

    const propertyWhere = { ownerId: req.user.id };
    if (propertyId) {
      propertyWhere.id = propertyId;
    }

    const properties = await prisma.property.findMany({
      where: propertyWhere,
      include: {
        rooms: {
          where: { isActive: true },
          include: {
            reservations: {
              where: {
                status: { in: ['CONFIRMED', 'PENDING'] }
              },
              select: {
                id: true,
                bookingRef: true,
                guestName: true,
                guestEmail: true,
                checkIn: true,
                checkOut: true,
                status: true,
                adults: true,
                children: true,
                totalPrice: true,
                source: true
              }
            },
            blockedDates: {
              select: {
                id: true,
                startDate: true,
                endDate: true,
                reason: true
              }
            }
          }
        }
      }
    });

    res.json(properties);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch calendar data', error: err.message });
  }
};

// Manager: Export reservations to CSV
export const exportReservationsCsv = async (req, res) => {
  try {
    const { propertyId, status } = req.query;
    const where = {
      property: { ownerId: req.user.id }
    };
    if (propertyId) where.propertyId = propertyId;
    if (status) where.status = status;

    const reservations = await prisma.reservation.findMany({
      where,
      include: {
        property: { select: { name: true, currency: true } },
        room: { select: { name: true, roomType: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    const headers = [
      'Booking Ref',
      'Property',
      'Room',
      'Room Type',
      'Guest Name',
      'Guest Email',
      'Guest Phone',
      'Check In',
      'Check Out',
      'Adults',
      'Children',
      'Total Price',
      'Currency',
      'Status',
      'Source',
      'Created At'
    ];

    const escapeCsv = (str) => {
      if (str === null || str === undefined) return '""';
      const escaped = String(str).replace(/"/g, '""');
      return `"${escaped}"`;
    };

    const rows = reservations.map(r => [
      escapeCsv(r.bookingRef),
      escapeCsv(r.property.name),
      escapeCsv(r.room.name),
      escapeCsv(r.room.roomType),
      escapeCsv(r.guestName),
      escapeCsv(r.guestEmail),
      escapeCsv(r.guestPhone || ''),
      escapeCsv(new Date(r.checkIn).toISOString().slice(0, 10)),
      escapeCsv(new Date(r.checkOut).toISOString().slice(0, 10)),
      r.adults,
      r.children,
      r.totalPrice,
      escapeCsv(r.property.currency),
      escapeCsv(r.status),
      escapeCsv(r.source),
      escapeCsv(new Date(r.createdAt).toISOString())
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="reservations.csv"');
    res.status(200).send(csvContent);
  } catch (err) {
    res.status(500).json({ message: 'Failed to export CSV', error: err.message });
  }
};
