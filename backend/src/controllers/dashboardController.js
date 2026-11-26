import prisma from '../lib/prisma.js';

export const getDashboardOverview = async (req, res) => {
  try {
    const ownerId = req.user.id;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekEnd = new Date(todayStart.getTime() + 7 * 24 * 60 * 60 * 1000);

    // Filter by owner's properties
    const propertyWhere = { ownerId };
    const propertyIds = (
      await prisma.property.findMany({
        where: propertyWhere,
        select: { id: true }
      })
    ).map(p => p.id);

    if (propertyIds.length === 0) {
      return res.json({
        kpis: {
          pendingRequests: 0,
          confirmedBookings: 0,
          upcomingCheckInsThisWeek: 0,
          totalRevenue: 0,
          totalProperties: 0,
          totalRooms: 0
        },
        pendingReservations: [],
        recentConfirmed: []
      });
    }

    const [
      pendingRequestsCount,
      confirmedBookingsCount,
      upcomingCheckInsCount,
      confirmedReservations,
      pendingReservations,
      totalRoomsCount
    ] = await Promise.all([
      // 1. Pending Requests count
      prisma.reservation.count({
        where: {
          propertyId: { in: propertyIds },
          status: 'PENDING'
        }
      }),

      // 2. Confirmed Bookings count
      prisma.reservation.count({
        where: {
          propertyId: { in: propertyIds },
          status: 'CONFIRMED'
        }
      }),

      // 3. Upcoming Check-ins this week
      prisma.reservation.count({
        where: {
          propertyId: { in: propertyIds },
          status: 'CONFIRMED',
          checkIn: {
            gte: todayStart,
            lte: weekEnd
          }
        }
      }),

      // 4. Sum total price of confirmed reservations
      prisma.reservation.findMany({
        where: {
          propertyId: { in: propertyIds },
          status: 'CONFIRMED'
        },
        select: { totalPrice: true }
      }),

      // 5. Recent Pending reservations list for 1-click action
      prisma.reservation.findMany({
        where: {
          propertyId: { in: propertyIds },
          status: 'PENDING'
        },
        include: {
          property: { select: { name: true, slug: true, currency: true } },
          room: { select: { name: true, roomType: true } }
        },
        orderBy: { createdAt: 'desc' },
        take: 10
      }),

      // 6. Total active rooms
      prisma.room.count({
        where: {
          propertyId: { in: propertyIds },
          isActive: true
        }
      })
    ]);

    const estimatedRevenue = confirmedReservations.reduce((acc, curr) => acc + (curr.totalPrice || 0), 0);

    res.json({
      kpis: {
        pendingRequests: pendingRequestsCount,
        confirmedBookings: confirmedBookingsCount,
        upcomingCheckInsThisWeek: upcomingCheckInsCount,
        totalRevenue: Number(estimatedRevenue.toFixed(2)),
        totalProperties: propertyIds.length,
        totalRooms: totalRoomsCount
      },
      pendingReservations,
    });
  } catch (err) {
    console.error('Dashboard overview error:', err);
    res.status(500).json({ message: 'Failed to fetch dashboard metrics', error: err.message });
  }
};
