import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import sharp from "sharp";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const prisma = new PrismaClient();

const UPLOADS_ROOT = path.resolve(__dirname, "../uploads");

const escapeXml = (unsafe) => {
  return String(unsafe).replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      case '"':
        return "&quot;";
    }
  });
};

// Helper to create an offline minimalist placeholder WebP image with sharp
async function createOfflinePlaceholderWebp(
  folder,
  filename,
  title,
  subtitle,
  bgColor = "#262626",
  textColor = "#ffffff"
) {
  const dirPath = path.join(UPLOADS_ROOT, folder);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }

  const filePath = path.join(dirPath, filename);
  if (fs.existsSync(filePath)) {
    return `/uploads/${folder}/${filename}`;
  }

  const width = 1200;
  const height = 800;

  // Clean SVG overlay with high-contrast minimalist typography
  const svgOverlay = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="${bgColor}"/>
      <rect x="40" y="40" width="${width - 80}" height="${
    height - 80
  }" fill="none" stroke="${textColor}" stroke-opacity="0.15" stroke-width="2"/>
      <g font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" text-anchor="middle">
        <text x="${width / 2}" y="${
    height / 2 - 20
  }" font-size="44" font-weight="700" fill="${textColor}" letter-spacing="-0.03em">${escapeXml(
    title
  )}</text>
        <text x="${width / 2}" y="${
    height / 2 + 40
  }" font-size="20" font-weight="400" fill="${textColor}" fill-opacity="0.75" letter-spacing="0.1em" text-transform="uppercase">${escapeXml(
    subtitle
  )}</text>
        <text x="${width / 2}" y="${
    height - 80
  }" font-size="14" font-weight="500" fill="${textColor}" fill-opacity="0.4" letter-spacing="0.2em">PURE HOUSE HOSPITALITY</text>
      </g>
    </svg>
  `;

  await sharp(Buffer.from(svgOverlay)).webp({ quality: 85 }).toFile(filePath);

  return `/uploads/${folder}/${filename}`;
}

async function main() {
  console.log("--- Starting Database Seeding ---");

  // Ensure directories
  fs.mkdirSync(path.join(UPLOADS_ROOT, "properties"), { recursive: true });
  fs.mkdirSync(path.join(UPLOADS_ROOT, "rooms"), { recursive: true });

  // 1. Create or get Demo Owner User
  const demoEmail = "demo@darly.com";
  const passwordHash = await bcrypt.hash("password123", 10);

  const owner = await prisma.user.upsert({
    where: { email: demoEmail },
    update: { passwordHash },
    create: {
      name: "Pure House Management",
      email: demoEmail,
      passwordHash,
      role: "OWNER",
    },
  });

  console.log(`Demo owner ready: ${owner.email} (Password: password123)`);

  // 2. Generate Offline Placeholder Images
  const p1Cover = await createOfflinePlaceholderWebp(
    "properties",
    "marrakech-cover.webp",
    "Pure House Marrakech",
    "Medina Luxury Riad",
    "#292524",
    "#f5f5f4"
  );
  const p2Cover = await createOfflinePlaceholderWebp(
    "properties",
    "farmhouse-cover.webp",
    "Pure Farmhouse",
    "Country Estate & Organic Farm",
    "#1c1917",
    "#e7e5e4"
  );
  const p3Cover = await createOfflinePlaceholderWebp(
    "properties",
    "lake-cover.webp",
    "Pure House on the Lake",
    "Lakeside Serenity & Wellness",
    "#1e293b",
    "#f8fafc"
  );

  const r1Img = await createOfflinePlaceholderWebp(
    "rooms",
    "marrakech-suite-atlas.webp",
    "Atlas Grand Suite",
    "Pure House Marrakech",
    "#3f3f46",
    "#ffffff"
  );
  const r2Img = await createOfflinePlaceholderWebp(
    "rooms",
    "marrakech-room-patio.webp",
    "Patio Courtyard Room",
    "Pure House Marrakech",
    "#52525b",
    "#ffffff"
  );
  const r3Img = await createOfflinePlaceholderWebp(
    "rooms",
    "farmhouse-olive-pavilion.webp",
    "Olive Grove Pavilion",
    "Pure Farmhouse",
    "#365314",
    "#ffffff"
  );
  const r4Img = await createOfflinePlaceholderWebp(
    "rooms",
    "farmhouse-master-suite.webp",
    "Farmhouse Master Suite",
    "Pure Farmhouse",
    "#44403c",
    "#ffffff"
  );
  const r5Img = await createOfflinePlaceholderWebp(
    "rooms",
    "lake-waterfront-chalet.webp",
    "Waterfront Chalet",
    "Pure House on the Lake",
    "#0f172a",
    "#ffffff"
  );
  const r6Img = await createOfflinePlaceholderWebp(
    "rooms",
    "lake-panoramic-suite.webp",
    "Panoramic Lakeview Suite",
    "Pure House on the Lake",
    "#1e293b",
    "#ffffff"
  );

  // 3. Property 1: Pure House Marrakech (RIAD)
  const prop1 = await prisma.property.upsert({
    where: { slug: "pure-house-marrakech" },
    update: {
      name: "Pure House Marrakech",
      type: "RIAD",
      websiteUrl: "https://purehousemarrakech.com/",
      contactEmail: "stay@purehousemarrakech.com",
      phone: "+212 524 38 90 00",
      address: "Derb Sidi Bouamar, Medina",
      city: "Marrakech",
      currency: "EUR",
      description:
        "An intimate sanctuary nestled in the historical heart of the Marrakech Medina. Offering authentic Moroccan architectural charm, traditional tadelakt finishes, handcrafted cedar wood, and a serene inner courtyard pool.",
      coverImage: p1Cover,
      checkInTime: "15:00",
      checkOutTime: "11:00",
    },
    create: {
      ownerId: owner.id,
      name: "Pure House Marrakech",
      slug: "pure-house-marrakech",
      type: "RIAD",
      websiteUrl: "https://purehousemarrakech.com/",
      contactEmail: "stay@purehousemarrakech.com",
      phone: "+212 524 38 90 00",
      address: "Derb Sidi Bouamar, Medina",
      city: "Marrakech",
      currency: "EUR",
      description:
        "An intimate sanctuary nestled in the historical heart of the Marrakech Medina. Offering authentic Moroccan architectural charm, traditional tadelakt finishes, handcrafted cedar wood, and a serene inner courtyard pool.",
      coverImage: p1Cover,
      checkInTime: "15:00",
      checkOutTime: "11:00",
    },
  });

  // Rooms for Property 1
  await prisma.room.upsert({
    where: { id: `${prop1.id}-room-1` },
    update: {},
    create: {
      id: `${prop1.id}-room-1`,
      propertyId: prop1.id,
      name: "Atlas Grand Suite",
      roomType: "Suite",
      basePricePerNight: 280.0,
      maxAdults: 2,
      maxChildren: 1,
      coverImage: r1Img,
      description:
        "Expansive private suite with a fireplace, cedar ceilings, private lounge corner, and an ensuite bath carved out of artisan tadelakt.",
      sizeSqm: 55,
      bedConfig: "1 King Bed",
      amenities: [
        "Wi-Fi",
        "Air Conditioning",
        "Fireplace",
        "Breakfast Included",
        "Private Terrace Access",
        "Espresso Machine",
      ],
      galleryImages: [r1Img, p1Cover],
      minStayNights: 2,
      quantity: 1,
      isActive: true,
    },
  });

  await prisma.room.upsert({
    where: { id: `${prop1.id}-room-2` },
    update: {},
    create: {
      id: `${prop1.id}-room-2`,
      propertyId: prop1.id,
      name: "Patio Courtyard Room",
      roomType: "Double Room",
      basePricePerNight: 195.0,
      maxAdults: 2,
      maxChildren: 0,
      coverImage: r2Img,
      description:
        "Elegant ground-floor room opening directly onto the tranquil orange tree courtyard and dipping pool.",
      sizeSqm: 38,
      bedConfig: "1 Queen Bed",
      amenities: [
        "Wi-Fi",
        "Air Conditioning",
        "Pool View",
        "Breakfast Included",
        "Safe",
      ],
      galleryImages: [r2Img],
      minStayNights: 1,
      quantity: 2,
      isActive: true,
    },
  });

  // 4. Property 2: Pure Farmhouse (FARMHOUSE)
  const prop2 = await prisma.property.upsert({
    where: { slug: "pure-farmhouse" },
    update: {
      name: "Pure Farmhouse",
      type: "FARMHOUSE",
      websiteUrl: "https://purefarmhouse.com/",
      contactEmail: "contact@purefarmhouse.com",
      phone: "+212 524 49 11 22",
      address: "Km 24 Route de l’Ourika",
      city: "Ourika",
      currency: "EUR",
      description:
        "A secluded country retreat surrounded by hundred-year-old olive trees, organic permaculture vegetable gardens, and majestic High Atlas mountain views.",
      coverImage: p2Cover,
      checkInTime: "15:00",
      checkOutTime: "12:00",
    },
    create: {
      ownerId: owner.id,
      name: "Pure Farmhouse",
      slug: "pure-farmhouse",
      type: "FARMHOUSE",
      websiteUrl: "https://purefarmhouse.com/",
      contactEmail: "contact@purefarmhouse.com",
      phone: "+212 524 49 11 22",
      address: "Km 24 Route de l’Ourika",
      city: "Ourika",
      currency: "EUR",
      description:
        "A secluded country retreat surrounded by hundred-year-old olive trees, organic permaculture vegetable gardens, and majestic High Atlas mountain views.",
      coverImage: p2Cover,
      checkInTime: "15:00",
      checkOutTime: "12:00",
    },
  });

  // Rooms for Property 2
  await prisma.room.upsert({
    where: { id: `${prop2.id}-room-1` },
    update: {},
    create: {
      id: `${prop2.id}-room-1`,
      propertyId: prop2.id,
      name: "Olive Grove Pavilion",
      roomType: "Pavilion",
      basePricePerNight: 240.0,
      maxAdults: 2,
      maxChildren: 1,
      coverImage: r3Img,
      description:
        "Freestanding earthy stone pavilion set inside the organic olive orchard with floor-to-ceiling panoramic glass windows.",
      sizeSqm: 62,
      bedConfig: "1 Super King Bed",
      amenities: [
        "Wi-Fi",
        "Floor Heating",
        "Organic Farm Breakfast",
        "Private Garden",
        "Mountain View",
        "Outdoor Shower",
      ],
      galleryImages: [r3Img, p2Cover],
      minStayNights: 2,
      quantity: 1,
      isActive: true,
    },
  });

  await prisma.room.upsert({
    where: { id: `${prop2.id}-room-2` },
    update: {},
    create: {
      id: `${prop2.id}-room-2`,
      propertyId: prop2.id,
      name: "Farmhouse Master Suite",
      roomType: "Suite",
      basePricePerNight: 320.0,
      maxAdults: 3,
      maxChildren: 2,
      coverImage: r4Img,
      description:
        "Spacious main residence suite with private fireplace salon, handcrafted terracotta floors, and sweeping terrace overlooking the Atlas summits.",
      sizeSqm: 80,
      bedConfig: "1 King Bed + 1 Daybed",
      amenities: [
        "Wi-Fi",
        "Fireplace",
        "Balcony",
        "Breakfast Included",
        "Kitchenette",
        "Mini Bar",
      ],
      galleryImages: [r4Img],
      minStayNights: 2,
      quantity: 1,
      isActive: true,
    },
  });

  // 5. Property 3: Pure House on the Lake (HOTEL_RURAL)
  const prop3 = await prisma.property.upsert({
    where: { slug: "pure-house-on-the-lake" },
    update: {
      name: "Pure House on the Lake",
      type: "HOTEL_RURAL",
      websiteUrl: "https://purehouseonthelake.com/",
      contactEmail: "hello@purehouseonthelake.com",
      phone: "+212 524 55 66 77",
      address: "Lac Lalla Takerkoust",
      city: "Agafay",
      currency: "EUR",
      description:
        "Spectacular rural boutique hotel situated directly on the shoreline of Lake Lalla Takerkoust. Sunset views, kayak launch, infinity pool, and open-air fine dining.",
      coverImage: p3Cover,
      checkInTime: "15:00",
      checkOutTime: "11:00",
    },
    create: {
      ownerId: owner.id,
      name: "Pure House on the Lake",
      slug: "pure-house-on-the-lake",
      type: "HOTEL_RURAL",
      websiteUrl: "https://purehouseonthelake.com/",
      contactEmail: "hello@purehouseonthelake.com",
      phone: "+212 524 55 66 77",
      address: "Lac Lalla Takerkoust",
      city: "Agafay",
      currency: "EUR",
      description:
        "Spectacular rural boutique hotel situated directly on the shoreline of Lake Lalla Takerkoust. Sunset views, kayak launch, infinity pool, and open-air fine dining.",
      coverImage: p3Cover,
      checkInTime: "15:00",
      checkOutTime: "11:00",
    },
  });

  // Rooms for Property 3
  await prisma.room.upsert({
    where: { id: `${prop3.id}-room-1` },
    update: {},
    create: {
      id: `${prop3.id}-room-1`,
      propertyId: prop3.id,
      name: "Waterfront Chalet",
      roomType: "Chalet",
      basePricePerNight: 350.0,
      maxAdults: 2,
      maxChildren: 0,
      coverImage: r5Img,
      description:
        "Architectural lakeside chalet featuring a private wooden sun deck extending over the water.",
      sizeSqm: 70,
      bedConfig: "1 King Bed",
      amenities: [
        "Wi-Fi",
        "Direct Lake Access",
        "Infinity Pool Access",
        "Breakfast Included",
        "Sun Loungers",
        "Bluetooth Sound System",
      ],
      galleryImages: [r5Img, p3Cover],
      minStayNights: 2,
      quantity: 1,
      isActive: true,
    },
  });

  await prisma.room.upsert({
    where: { id: `${prop3.id}-room-2` },
    update: {},
    create: {
      id: `${prop3.id}-room-2`,
      propertyId: prop3.id,
      name: "Panoramic Lakeview Suite",
      roomType: "Suite",
      basePricePerNight: 290.0,
      maxAdults: 2,
      maxChildren: 1,
      coverImage: r6Img,
      description:
        "Elevated second-floor suite with expansive glass bay windows looking across the azure waters toward the snowcapped peaks.",
      sizeSqm: 58,
      bedConfig: "1 King Bed",
      amenities: [
        "Wi-Fi",
        "Panoramic View",
        "Breakfast Included",
        "Espresso Machine",
        "Air Conditioning",
      ],
      galleryImages: [r6Img],
      minStayNights: 1,
      quantity: 2,
      isActive: true,
    },
  });

  // 6. Seed Sample Reservations & Blocked Dates for instant testing
  const now = new Date();
  const sampleIn1 = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 3
  );
  const sampleOut1 = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 6
  );

  await prisma.reservation.upsert({
    where: { bookingRef: "PH-2026-DEMO1" },
    update: {},
    create: {
      bookingRef: "PH-2026-DEMO1",
      propertyId: prop1.id,
      roomId: `${prop1.id}-room-1`,
      guestName: "Sarah Jenkins",
      guestEmail: "sarah.jenkins@example.com",
      guestPhone: "+44 7700 900123",
      guestNotes:
        "Arriving in the evening. Would love airport transfer if possible.",
      checkIn: sampleIn1,
      checkOut: sampleOut1,
      adults: 2,
      children: 0,
      totalPrice: 840.0,
      status: "PENDING",
      source: "DIRECT_LINK",
    },
  });

  const sampleIn2 = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 7
  );
  const sampleOut2 = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 10
  );

  await prisma.reservation.upsert({
    where: { bookingRef: "PH-2026-DEMO2" },
    update: {},
    create: {
      bookingRef: "PH-2026-DEMO2",
      propertyId: prop1.id,
      roomId: `${prop1.id}-room-2`,
      guestName: "Marc Delacroix",
      guestEmail: "marc.delacroix@example.fr",
      guestPhone: "+33 612 345678",
      checkIn: sampleIn2,
      checkOut: sampleOut2,
      adults: 2,
      children: 0,
      totalPrice: 585.0,
      status: "CONFIRMED",
      source: "DIRECT_LINK",
    },
  });

  // Seed one Blocked Date
  const blockStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 12
  );
  const blockEnd = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 14
  );

  const existingBlock = await prisma.blockedDate.findFirst({
    where: {
      roomId: `${prop2.id}-room-1`,
      reason: "Scheduled Orchard Maintenance",
    },
  });

  if (!existingBlock) {
    await prisma.blockedDate.create({
      data: {
        roomId: `${prop2.id}-room-1`,
        startDate: blockStart,
        endDate: blockEnd,
        reason: "Scheduled Orchard Maintenance",
      },
    });
  }

  console.log("--- Database Seeding Completed Successfully! ---");
  console.log(
    "Created 3 Pure House properties with rooms, offline WebP images, and sample reservations."
  );
}

main()
  .catch((e) => {
    console.error("Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
