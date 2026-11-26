import prisma from '../lib/prisma.js';

/**
 * Strict date-overlap logic:
 * Two date ranges overlap when: existingCheckIn < requestedCheckOut AND existingCheckOut > requestedCheckIn
 * (Note: same-day checkout and check-in is allowed!)
 */
export const checkRoomAvailability = async ({
  roomId,
  checkIn,
  checkOut,
  excludeReservationId = null,
  tx = null
}) => {
  const db = tx || prisma;
  const requestedIn = new Date(checkIn);
  const requestedOut = new Date(checkOut);

  if (isNaN(requestedIn.getTime()) || isNaN(requestedOut.getTime())) {
    throw new Error('Invalid dates provided');
  }

  if (requestedIn >= requestedOut) {
    throw new Error('Check-out date must be after check-in date');
  }

  // 1. Fetch room details
  const room = await db.room.findUnique({
    where: { id: roomId },
    include: { property: true }
  });

  if (!room || !room.isActive) {
    return { available: false, reason: 'Room is inactive or not found', room: null };
  }

  const roomQuantity = room.quantity || 1;

  // 2. Count overlapping reservations (CONFIRMED and PENDING)
  // Date overlap formula: checkIn < requestedOut AND checkOut > requestedIn
  const reservationWhere = {
    roomId,
    status: { in: ['CONFIRMED', 'PENDING'] },
    checkIn: { lt: requestedOut },
    checkOut: { gt: requestedIn }
  };

  if (excludeReservationId) {
    reservationWhere.id = { not: excludeReservationId };
  }

  const overlappingReservationsCount = await db.reservation.count({
    where: reservationWhere
  });

  // 3. Count overlapping manual blocked dates
  const overlappingBlockedDatesCount = await db.blockedDate.count({
    where: {
      roomId,
      startDate: { lt: requestedOut },
      endDate: { gt: requestedIn }
    }
  });

  const totalOccupied = overlappingReservationsCount + overlappingBlockedDatesCount;
  const availableUnits = Math.max(0, roomQuantity - totalOccupied);
  const isAvailable = availableUnits > 0;

  return {
    available: isAvailable,
    roomQuantity,
    totalOccupied,
    availableUnits,
    room
  };
};

/**
 * Generates a readable booking reference like PH-2026-X8K2
 */
export const generateBookingRef = (propertySlug = 'PH') => {
  const year = new Date().getFullYear();
  const prefix = (propertySlug.replace(/[^a-zA-Z]/g, '').slice(0, 2) || 'PH').toUpperCase();
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let randomCode = '';
  for (let i = 0; i < 4; i++) {
    randomCode += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${year}-${randomCode}`;
};

/**
 * Creates a reservation wrapped in a Prisma transaction
 * that re-verifies availability before inserting to prevent race conditions.
 */
export const createReservationWithLock = async ({
  propertyId,
  roomId,
  guestName,
  guestEmail,
  guestPhone,
  guestNotes,
  checkIn,
  checkOut,
  adults,
  children = 0,
  source = 'DIRECT_LINK'
}) => {
  const requestedIn = new Date(checkIn);
  const requestedOut = new Date(checkOut);

  // Calculate number of nights
  const diffTime = requestedOut.getTime() - requestedIn.getTime();
  const nights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  if (nights < 1) {
    throw new Error('Reservation must be at least 1 night');
  }

  return await prisma.$transaction(async (tx) => {
    // 1. Re-verify availability inside the transaction
    const availability = await checkRoomAvailability({
      roomId,
      checkIn: requestedIn,
      checkOut: requestedOut,
      tx
    });

    if (!availability.available) {
      throw new Error('Room is no longer available for the selected dates');
    }

    const room = availability.room;

    // Validate min stay
    if (room.minStayNights && nights < room.minStayNights) {
      throw new Error(`Minimum stay requirement is ${room.minStayNights} night(s)`);
    }

    // Validate max occupancy
    if (adults > room.maxAdults) {
      throw new Error(`Maximum adults allowed for this room is ${room.maxAdults}`);
    }
    if (children > (room.maxChildren || 0)) {
      throw new Error(`Maximum children allowed for this room is ${room.maxChildren || 0}`);
    }

    // Calculate total price
    const totalPrice = Number((room.basePricePerNight * nights).toFixed(2));

    // Generate unique bookingRef
    let bookingRef = generateBookingRef(room.property.slug);
    // Ensure uniqueness
    let existingRef = await tx.reservation.findUnique({ where: { bookingRef } });
    while (existingRef) {
      bookingRef = generateBookingRef(room.property.slug);
      existingRef = await tx.reservation.findUnique({ where: { bookingRef } });
    }

    // 2. Insert reservation record
    const reservation = await tx.reservation.create({
      data: {
        bookingRef,
        propertyId: room.propertyId,
        roomId: room.id,
        guestName,
        guestEmail,
        guestPhone: guestPhone || null,
        guestNotes: guestNotes || null,
        checkIn: requestedIn,
        checkOut: requestedOut,
        adults: Number(adults),
        children: Number(children) || 0,
        totalPrice,
        status: 'PENDING',
        source: source === 'MANUAL' ? 'MANUAL' : 'DIRECT_LINK',
      },
      include: {
        property: true,
        room: true
      }
    });

    return reservation;
  });
};
