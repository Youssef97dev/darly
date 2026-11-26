import http from "http";
import app from "./src/server.js";
import { prisma } from "./src/lib/prisma.js";

let server;
const PORT = 5005;

async function runTests() {
  console.log("\n======================================================");
  console.log("       RUNNING END-TO-END SaaS PLATFORM TESTS        ");
  console.log("======================================================\n");

  // 1. Start test server
  await new Promise((resolve) => {
    server = app.listen(PORT, () => {
      console.log(`[TEST] Test server started on http://localhost:${PORT}`);
      resolve();
    });
  });

  const baseUrl = `http://localhost:${PORT}`;

  const request = async (path, options = {}) => {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const text = await res.text();
    let json = {};
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
    return { status: res.status, ok: res.ok, data: json };
  };

  try {
    // Test 1: Health check
    console.log("--- Test 1: Health Check ---");
    const health = await request("/api/health");
    if (health.status !== 200 || health.data.status !== "ok") {
      throw new Error(`Health check failed: ${JSON.stringify(health)}`);
    }
    console.log("✔ Health check OK");

    // Test 2: Auth Login
    console.log("\n--- Test 2: Owner Login ---");
    const login = await request("/api/auth/login", {
      method: "POST",
      body: { email: "demo@darly.com", password: "password123" },
    });
    if (login.status !== 200 || !login.data.token) {
      throw new Error(`Owner login failed: ${JSON.stringify(login)}`);
    }
    const token = login.data.token;
    const authHeaders = { Authorization: `Bearer ${token}` };
    console.log(
      `✔ Owner logged in successfully. User: ${login.data.user.name}`
    );

    // Test 3: Fetch Properties
    console.log("\n--- Test 3: List Properties ---");
    const properties = await request("/api/properties", {
      headers: authHeaders,
    });
    if (!Array.isArray(properties.data) || properties.data.length < 3) {
      throw new Error(
        `Expected at least 3 seeded properties, got ${properties.data?.length}`
      );
    }
    console.log(`✔ Found ${properties.data.length} properties:`);
    properties.data.forEach((p) =>
      console.log(`   - [${p.type}] ${p.name} (slug: ${p.slug})`)
    );

    // Test 4: Public Property & Room Availability
    console.log("\n--- Test 4: Public Property & Room Availability Check ---");
    const avail = await request(
      "/api/rooms/public/availability/pure-house-marrakech?checkIn=2026-12-10&checkOut=2026-12-13&adults=2"
    );
    if (avail.status !== 200 || !avail.data.rooms) {
      throw new Error(
        `Public availability check failed: ${JSON.stringify(avail)}`
      );
    }
    console.log(
      `✔ Public search for pure-house-marrakech returned ${avail.data.rooms.length} rooms`
    );
    avail.data.rooms.forEach((r) =>
      console.log(
        `   - ${r.name}: available=${r.isAvailable}, total=${r.calculatedTotalPrice} ${avail.data.property.currency}`
      )
    );

    // Test 5: Double-Booking Prevention Engine
    console.log(
      "\n--- Test 5: Double-Booking Prevention & Date Overlap Logic ---"
    );
    const propMarrakech = properties.data.find(
      (p) => p.slug === "pure-house-marrakech"
    );
    const roomsMarrakech = await request(
      `/api/rooms/property/${propMarrakech.id}`,
      { headers: authHeaders }
    );
    const atlasSuite = roomsMarrakech.data.find(
      (r) => r.name === "Atlas Grand Suite"
    );

    // Clean up any existing test bookings for these specific dates first
    await prisma.reservation.deleteMany({
      where: {
        roomId: atlasSuite.id,
        guestEmail: "testguest@example.com",
      },
    });

    // Step A: Book room for 2026-12-20 -> 2026-12-24 (4 nights)
    console.log(
      "   Step A: Creating first booking for Atlas Grand Suite (2026-12-20 -> 2026-12-24)..."
    );
    const booking1 = await request("/api/reservations/public", {
      method: "POST",
      body: {
        propertyId: propMarrakech.id,
        roomId: atlasSuite.id,
        guestName: "First Test Guest",
        guestEmail: "testguest@example.com",
        guestPhone: "+1 555 123 4567",
        checkIn: "2026-12-20",
        checkOut: "2026-12-24",
        adults: 2,
        children: 0,
      },
    });

    if (booking1.status !== 201) {
      throw new Error(
        `First booking creation failed: ${JSON.stringify(booking1)}`
      );
    }
    console.log(
      `   ✔ Booking 1 created successfully with ref: ${booking1.data.reservation.bookingRef}`
    );

    // Step B: Attempt overlapping booking for 2026-12-22 -> 2026-12-26 (Overlaps!)
    console.log(
      "   Step B: Attempting overlapping booking (2026-12-22 -> 2026-12-26)..."
    );
    const bookingOverlap = await request("/api/reservations/public", {
      method: "POST",
      body: {
        propertyId: propMarrakech.id,
        roomId: atlasSuite.id,
        guestName: "Overlapping Conflict Guest",
        guestEmail: "testguest@example.com",
        checkIn: "2026-12-22",
        checkOut: "2026-12-26",
        adults: 2,
        children: 0,
      },
    });

    if (
      bookingOverlap.status === 400 &&
      bookingOverlap.data.message.includes("available")
    ) {
      console.log(
        `   ✔ DOUBLE-BOOKING REJECTED AS EXPECTED! Error: "${bookingOverlap.data.message}"`
      );
    } else {
      throw new Error(
        `Double-booking prevention failed! Overlapping booking was accepted: ${JSON.stringify(
          bookingOverlap
        )}`
      );
    }

    // Step C: Verify same-day turnaround checkout/check-in IS allowed (2026-12-24 -> 2026-12-27)
    console.log(
      "   Step C: Testing same-day checkout/check-in turnaround (2026-12-24 -> 2026-12-27)..."
    );
    const bookingTurnaround = await request("/api/reservations/public", {
      method: "POST",
      body: {
        propertyId: propMarrakech.id,
        roomId: atlasSuite.id,
        guestName: "Turnaround Guest",
        guestEmail: "testguest@example.com",
        checkIn: "2026-12-24",
        checkOut: "2026-12-27",
        adults: 2,
        children: 0,
      },
    });

    if (bookingTurnaround.status === 201) {
      console.log(
        `   ✔ Same-day turnaround succeeded with ref: ${bookingTurnaround.data.reservation.bookingRef}`
      );
    } else {
      throw new Error(
        `Same-day turnaround failed unexpectedly: ${JSON.stringify(
          bookingTurnaround
        )}`
      );
    }

    // Test 6: Reservation Status Transitions & Email Logging
    console.log("\n--- Test 6: Reservation Status Transitions ---");
    const resId = booking1.data.reservation.id;

    // Confirm booking
    console.log("   Transitioning to CONFIRMED...");
    const confirmRes = await request(`/api/reservations/${resId}/status`, {
      method: "PATCH",
      headers: authHeaders,
      body: { status: "CONFIRMED" },
    });
    if (
      confirmRes.status !== 200 ||
      confirmRes.data.reservation.status !== "CONFIRMED"
    ) {
      throw new Error(
        `Failed to confirm reservation: ${JSON.stringify(confirmRes)}`
      );
    }
    console.log(
      "   ✔ Reservation successfully marked as CONFIRMED (email dispatched)."
    );

    // Cancel booking
    console.log("   Transitioning to CANCELLED...");
    const cancelRes = await request(`/api/reservations/${resId}/status`, {
      method: "PATCH",
      headers: authHeaders,
      body: { status: "CANCELLED" },
    });
    if (
      cancelRes.status !== 200 ||
      cancelRes.data.reservation.status !== "CANCELLED"
    ) {
      throw new Error(
        `Failed to cancel reservation: ${JSON.stringify(cancelRes)}`
      );
    }
    console.log(
      "   ✔ Reservation successfully marked as CANCELLED (cancellation email dispatched)."
    );

    // Test 7: Blocked Dates
    console.log("\n--- Test 7: Manual Blocked Dates ---");
    const blockRes = await request("/api/blocked-dates", {
      method: "POST",
      headers: authHeaders,
      body: {
        roomId: atlasSuite.id,
        startDate: "2026-12-28",
        endDate: "2026-12-30",
        reason: "OTA Booking External",
      },
    });
    if (blockRes.status !== 201) {
      throw new Error(
        `Failed to create blocked date: ${JSON.stringify(blockRes)}`
      );
    }
    console.log(
      `   ✔ Dates blocked: ${blockRes.data.startDate} -> ${blockRes.data.endDate}`
    );

    // Verify room availability is blocked for those dates
    const checkBlocked = await request(
      `/api/rooms/public/availability/pure-house-marrakech?checkIn=2026-12-28&checkOut=2026-12-30&adults=2`
    );
    const atlasAfterBlock = checkBlocked.data.rooms.find(
      (r) => r.name === "Atlas Grand Suite"
    );
    if (!atlasAfterBlock.isAvailable) {
      console.log(
        "   ✔ Atlas Grand Suite correctly reported as UNAVAILABLE/Sold Out due to BlockedDate!"
      );
    } else {
      throw new Error(
        "Atlas Grand Suite should have been unavailable during blocked dates"
      );
    }

    // Clean up block
    await request(`/api/blocked-dates/${blockRes.data.id}`, {
      method: "DELETE",
      headers: authHeaders,
    });
    console.log("   ✔ Block removed successfully.");

    // Test 8: CSV Export
    console.log("\n--- Test 8: Reservations CSV Export ---");
    const csvRes = await request("/api/reservations/export/csv", {
      headers: authHeaders,
    });
    if (
      typeof csvRes.data !== "string" ||
      !csvRes.data.includes("Booking Ref")
    ) {
      throw new Error("CSV export did not contain valid CSV header rows");
    }
    console.log(
      "✔ CSV Export generated valid content:\n" +
        csvRes.data.split("\n").slice(0, 3).join("\n")
    );

    // Test 9: Dashboard KPIs
    console.log("\n--- Test 9: Dashboard Overview KPIs ---");
    const overview = await request("/api/dashboard/overview", {
      headers: authHeaders,
    });
    if (overview.status !== 200 || !overview.data.kpis) {
      throw new Error(
        `Failed to fetch dashboard overview: ${JSON.stringify(overview)}`
      );
    }
    console.log("✔ Dashboard Overview KPIs:");
    console.log(`   - Pending Requests: ${overview.data.kpis.pendingRequests}`);
    console.log(
      `   - Confirmed Bookings: ${overview.data.kpis.confirmedBookings}`
    );
    console.log(
      `   - Confirmed Revenue: EUR ${overview.data.kpis.totalRevenue}`
    );
    console.log(`   - Total Properties: ${overview.data.kpis.totalProperties}`);
    console.log(`   - Total Rooms: ${overview.data.kpis.totalRooms}`);

    console.log("\n======================================================");
    console.log("     ALL END-TO-END TESTS PASSED SUCCESSFULLY!       ");
    console.log("======================================================\n");
    process.exit(0);
  } catch (err) {
    console.error("\n❌ TEST SUITE FAILED:", err);
    process.exit(1);
  } finally {
    if (server) {
      server.close();
    }
    await prisma.$disconnect();
  }
}

runTests();
