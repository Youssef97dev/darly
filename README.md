# Darly — Multi-Tenant Hotel & Riad Reservation SaaS (HotelRunner-Style)

**Darly** is a full-stack, multi-tenant reservation SaaS platform built with **plain JavaScript (ES Modules, no TypeScript)** where hospitality owners (hotels, riads, farmhouses, rural hotels) can manage multiple properties, rooms, availability calendars, and direct guest bookings via shareable booking links.

---

## 1. Tech Stack & Architecture

- **Backend (`/backend`):**
  - Node.js & Express.js REST API
  - PostgreSQL with **Prisma ORM** (relational integrity, transactional locks preventing double-bookings)
  - **Multer + Sharp** local image optimization pipeline (WebP conversion, max 1600px width, quality 82, auto directory creation & disk cleanup)
  - **Nodemailer** transactional email workflow (guest receipt, manager alert, confirmation & cancellation with console fallback)
  - **JWT + bcrypt** for secure multi-tenant authentication

- **Frontend (`/frontend`):**
  - **Next.js 14 (App Router)** + **Tailwind CSS**
  - **Minimalist & Flat Design Language**: crisp `1px` solid borders (`border-neutral-200`), flat solid surfaces (`bg-white`, `bg-neutral-50`), zero heavy drop shadows/gradients, high contrast typography, flat pastel status badges
  - **Lucide Icons**

---

## 2. Seeded Demo Data

The database comes pre-populated via `prisma/seed.js` with:
- **Demo Owner Account:**
  - **Email:** `demo@hotelrunner.com`
  - **Password:** `password123`
- **3 Realistic Hospitality Properties:**
  1. **Pure House Marrakech** (`slug: pure-house-marrakech`, type: `RIAD`, website: `https://purehousemarrakech.com/`)
  2. **Pure Farmhouse** (`slug: pure-farmhouse`, type: `FARMHOUSE`, website: `https://purefarmhouse.com/`)
  3. **Pure House on the Lake** (`slug: pure-house-on-the-lake`, type: `HOTEL_RURAL`, website: `https://purehouseonthelake.com/`)
- **Offline-Ready WebP Media:** Generated using `sharp` into `/backend/uploads/` so all property covers and room suites load immediately with zero external dependencies.

---

## 3. Quick Start & Running the Project

### Prerequisites
- Node.js (v18+)
- PostgreSQL (running on `localhost:5432`)

### Backend Setup
```bash
cd backend
npm install
npx prisma db push
npm run db:seed
npm run dev
```
Backend API will start at: `http://localhost:5000`

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend Web App will start at: `http://localhost:3000`

---

## 4. Key SaaS Features

1. **Double-Booking Prevention Engine:**
   - Strict date overlap logic: `existingCheckIn < requestedCheckOut AND existingCheckOut > requestedCheckIn` (allows same-day checkout/check-in turnaround).
   - Wrapped inside a **Prisma database transaction** that re-evaluates occupancy against room quantity before inserting.
   - Blocks conflicting `PENDING` and `CONFIRMED` reservations as well as manual manager blocks.

2. **Automated Transactional Email Service:**
   - Guest booking request acknowledgment
   - Manager new request notification with 1-click dashboard link
   - Guest official confirmation upon approval
   - Guest polite decline/cancellation notification

3. **Public Booking Engine (`/book/[property-slug]`):**
   - Deep-linking query parameter support (`?checkIn=...&checkOut=...&adults=2`)
   - Real-time room availability, photo gallery viewer, amenities, and auto-calculated totals
   - Unavailable/sold out rooms displayed with reason

4. **Manager Dashboard (`/dashboard`):**
   - **Overview:** KPI cards (Pending requests, Confirmed bookings, Check-ins this week, Total revenue) + 1-click pending request actions.
   - **Properties & Rooms:** Full CRUD with required vs. optional fields clearly distinguished, cover and multi-photo gallery uploads.
   - **Interactive Calendar:** Monthly timeline matrix showing rooms on Y-axis and dates on X-axis, color-coded booking bars, side-drawer booking details, and manual date blocking.
   - **Reservations Table:** Search, filter by property and status, record manual phone/WhatsApp bookings, and export to CSV.
   - **Share & Embed Center:** Copy public booking links, generate pre-filled URLs, copy HTML button snippets, and embed responsive iframes.

---

## 5. Automated End-to-End Verification

Run the test suite to verify the full flow:
```bash
cd backend
npm test
```
Verifies health check, authentication, property retrieval, public availability engine, race-condition double-booking prevention, same-day checkout/check-in turnaround, status updates & email logs, blocked date enforcement, and CSV export.
