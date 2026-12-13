# Horus Air — full-stack airline booking platform

A working airline booking system: search live schedules, pick a seat on a real cabin map, pay through a simulated
gateway, then manage the booking, check in and print a boarding pass. The operations side creates flights and routes
and watches revenue, load factor and the questions travellers ask.

Built with **Next.js 15 (App Router, TypeScript)**, **Prisma**, **SQLite**, **Tailwind CSS**, and a bilingual
assistant that answers from the same database the booking flow uses.

![Home page](docs/screenshots/01-home.png)

## What actually works

Every item below is wired end to end: it reads and writes the database, and it is covered by an automated test.

**Traveller side**

- **Flight search** by route, date, cabin and party size, sorted by cheapest, earliest or fastest.
- **Flexible-date fare calendar** — the cheapest fare for each day within three days either side of the search date,
  computed from live fares rather than hard-coded.
- **Three fare brands** (Economy Light, Economy Flex, Business) with different baggage, refund and change rules.
- **Interactive seat map** per aircraft: window/middle/aisle positions, exit and front rows priced higher, occupied and
  blocked seats, one selection per passenger.
- **Passenger details** for adults, children and infants, with per-type pricing and validation (infants on a lap, at
  least one adult, matching contact details).
- **Simulated payment gateway** with Luhn validation, an intentional decline path (any card ending `0000`) and no card
  data stored anywhere.
- **Booking reference (PNR)** generation from an unambiguous alphabet, plus per-passenger ticket numbers.
- **Manage booking** behind a PNR + family-name check: passengers, seats, price breakdown, cancellation quote.
- **Cancellation with real refund rules** per fare brand and time to departure; seats and inventory are released.
- **Online check-in** inside the 24-hour window, with boarding group by seat row and a **QR boarding pass** per
  passenger.
- **Horus Miles loyalty**: 1 mile per EGP 10 spent, Blue/Silver/Gold tiers with 1x/1.25x/1.5x multipliers, miles
  credited on booking and reversed on cancellation, with a full miles ledger.
- **Accounts** (bcrypt password hashing, signed JWT session cookie) and a personal dashboard of trips and miles.
- **Flight status** by number, with delay state, gate, terminal and a status history.
- **Bilingual booking assistant** (English + Egyptian Arabic) that answers from the live database: finds flights from a
  sentence like "flights from Cairo to Jeddah tomorrow for 2", looks up a PNR, quotes baggage and refund rules, and
  explains check-in.

**Operations side** (separate cookie, credentials from environment)

- Dashboard with revenue, seats sold, load factor, top routes by revenue and the latest assistant questions.
- Flight management: create departures (fares generated from the base fare), change status, delete flights with no
  bookings (the API refuses to delete a flight that has bookings).
- Route management with featured routes for the home page.
- Booking list across the network.

## Screenshots

| | |
|---|---|
| ![Search results with the fare calendar](docs/screenshots/02-search-results.png) | ![Seat map](docs/screenshots/03-seat-map.png) |
| Search results and the 7-day fare calendar | Seat map with exit rows, fees and live occupancy |
| ![Payment](docs/screenshots/04-payment.png) | ![Confirmation](docs/screenshots/05-confirmation.png) |
| Payment step with the simulated gateway | Confirmation with PNR, tickets and price breakdown |
| ![Manage booking](docs/screenshots/06-manage-booking.png) | ![Boarding pass](docs/screenshots/07-boarding-pass.png) |
| Manage booking with the cancellation quote | Check-in boarding passes with QR codes |
| ![Assistant](docs/screenshots/08-assistant.png) | ![Admin](docs/screenshots/09-admin-dashboard.png) |
| Assistant answering with real flights | Operations dashboard |

## Run it locally

```bash
git clone https://github.com/ahmed-ghalwash/horus-air.git
cd horus-air
cp .env.example .env      # then change SESSION_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
npm run setup             # install, generate the client, create the SQLite schema, seed
npm run dev               # http://localhost:3000
```

`npm run setup` seeds 15 airports, 4 aircraft, 32 routes, ~1,340 flights across 21 days and a demo booking that departs
in four hours, so the check-in flow can be tried immediately.

**Demo credentials**

| What | Value |
| --- | --- |
| Booking reference | `HRDEMO` |
| Family name | `Traveller` |
| Traveller account | `demo@horusair.example` / `Demo123!` |
| Admin console | `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env` (`/admin`) |
| Test card | `4242 4242 4242 4242`, any future expiry, any CVV |
| Declined card | any number ending `0000` |

Production mode: `npm run build && npm start`. With Docker: `docker compose up --build`.

## Stack and why

| Layer | Choice | Reason |
| --- | --- | --- |
| Framework | Next.js 15 App Router + TypeScript | Server components render the data-heavy pages (search, manage, admin) on the server; client components own only the interactive booking steps. One deployable for UI and API. |
| Data | Prisma ORM + SQLite | A relational model is the point of a booking system (routes → flights → fares → seats → bookings → passengers). SQLite keeps the demo to a single command; the schema is portable to PostgreSQL by changing the provider. |
| Styling | Tailwind CSS | Design tokens in one config, no CSS drift between screens. |
| Auth | bcryptjs + jose JWT cookies | Traveller sessions (30 days) and a separate admin session (12 hours) with different cookies. |
| Validation | Zod at the API boundary | Booking payloads are rejected before any database work. |
| QR | `qrcode` (server side) | Boarding passes are generated as data URLs during rendering, nothing is stored. |
| Tests | Vitest + Playwright | Pure domain rules get unit tests; the money path gets a browser test. |

## Architecture

```
Browser
  │
  ├── Server components (app/**/page.tsx) ──► lib/flights.ts ──► Prisma ──► SQLite
  │        search, manage, check-in, admin, status
  │
  └── Client components (BookingWizard, SeatMap, ChatWidget, admin forms)
           │  fetch
           ▼
        Route handlers (app/api/**) ──► lib/{pricing,payments,pnr,seats,assistant}.ts
                                             │
                                             └── prisma.$transaction (seat claim, booking,
                                                 inventory, miles)
```

Design decisions worth knowing:

- **Money rules live in one pure module** (`src/lib/pricing.ts`). The API, the UI preview and the tests all call
  `priceBooking` and `refundFor`, so a price shown in the browser is the price stored in the database.
- **Seats are claimed inside a transaction.** `updateMany({ where: { id, status: "AVAILABLE" } })` must report exactly
  one row, otherwise the booking fails with "that seat was just taken" and nothing is charged. Seat maps are
  materialised on first use (`ensureSeats`) and then persist, so occupancy is real state.
- **Flight numbers repeat daily** (as they do in real life), so the unique key is `(flightNumber, departureAt)` and the
  status lookup resolves the next departure from today.
- **All timestamps are stored in UTC** and rendered in `Africa/Cairo`; the search date is converted to a local-day
  window before querying.
- **The assistant is deterministic.** No API key, no network call: intent parsing plus SQL. It understands both
  languages and returns structured flight cards, which is why it can be tested like any other function.

```
src/
  app/                 routes: home, search, book, confirmation, manage, checkin, status, account, admin
  app/api/             REST handlers: auth, flights, bookings, checkin, chat, admin
  components/          BookingWizard, SeatMap, SearchForm, ChatWidget, admin managers
  lib/                 prisma client, flights queries, pricing, payments, seats, pnr, auth, assistant
prisma/
  schema.prisma        data model
  seed.ts              deterministic 21-day schedule + demo booking
tests/
  unit/                Vitest: pricing, refunds, loyalty, seats, PNR, payment, assistant parsing
  e2e/                 Playwright: booking, declined card, manage, check-in, assistant, admin
scripts/screenshots.mjs  regenerates the screenshots in this README
```

## Data model

```
Airport ──┐                        ┌── Fare (brand, price, baggage, refund rules)
          ├── Route ── Flight ─────┤
Airport ──┘     │    │             └── Seat (row, letter, cabin, position, fee, status)
                │    │
                │    ├── Booking ── Passenger ── Seat
                │    │      │           │
                │    │      │           └── ticket number, checked-in, boarding group
                │    │      └── milesEarned, paymentRef, refundAmount
                │    └── FlightStatusEvent
                └── Aircraft (cabin size → seat layout)

User ── Booking
  └──── MilesTransaction (earn / adjust ledger)
```

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/flights/search?from&to&date&passengers&brand&sort` | Search departures with fares |
| GET | `/api/flights/calendar?from&to&date` | Cheapest fare per day |
| GET | `/api/flights/{id}/seats` | Flight plus materialised seat map |
| POST | `/api/bookings` | Create a booking (Zod-validated, transactional) |
| GET | `/api/bookings/{pnr}?lastName=` | Booking lookup + refund quote |
| POST | `/api/bookings/{pnr}/cancel` | Cancel and compute the refund |
| POST | `/api/checkin/{pnr}` | Check in and issue boarding groups |
| POST | `/api/chat` | Assistant reply (text + flight cards) |
| POST | `/api/auth/{register,login,logout}` | Traveller session |
| POST | `/api/admin/login`, `/api/admin/logout` | Admin session |
| GET | `/api/admin/stats` | Revenue, load factor, top routes |
| GET/POST | `/api/admin/flights` | List / create flights |
| PATCH/DELETE | `/api/admin/flights/{id}` | Status change / delete |
| GET/POST | `/api/admin/routes` | List / create routes |

## Domain rules (and where they live)

| Rule | Implementation |
| --- | --- |
| Child 75%, infant 10% of the adult fare; infants pay no airport tax | `priceBooking` |
| 12% tax plus EGP 350 airport fee per passenger, EGP 75 service fee | `priceBooking` |
| Business fully refundable; Flex minus EGP 250; Light returns taxes minus EGP 500 | `refundFor` |
| No refunds inside 24 hours of departure (except Business) | `refundFor` |
| Exit rows EGP 450, front rows EGP 250, business included | `seatLayout` |
| 1 mile per EGP 10, ×1.25 Silver, ×1.5 Gold; reversed on cancellation | `milesFor`, cancel handler |
| Check-in opens 24h before departure and closes 1h before | `api/checkin` |
| Boarding group from seat row and cabin | `boardingGroup` |

## Testing

```bash
npm test          # 34 unit tests (Vitest)
npm run test:e2e  # 9 browser tests (Playwright) against a running server
```

The Playwright suite covers the money path: a full booking through the wizard, a declined card that creates nothing, the
demo booking lookup, a rejected family name, check-in issuing a QR boarding pass, two assistant conversations, admin
sign-in and the guest redirect away from `/admin`. CI runs type-checking, the build, the unit tests and the browser
tests on every push (`.github/workflows/ci.yml`).

## Deployment notes

SQLite is perfect for a local demo and a single-container deploy (the Docker image keeps `prisma/dev.db` on a volume).
For a serverless host such as Vercel, switch the Prisma provider to PostgreSQL, point `DATABASE_URL` at a managed
database and run `prisma migrate deploy`; no application code changes are required because all data access goes through
Prisma.

## Scope decisions

- **One-way bookings only.** Round trips need multi-segment pricing and rebooking rules; half of that would be worse
  than none.
- **Payments are simulated.** The gateway validates the card, declines on request and stores only a reference. No real
  card data is accepted or persisted.
- **No e-ticket email delivery.** The confirmation page is the receipt; wiring a provider would only add an external
  dependency to the demo.

## نبذة بالعربي

هورس إير منصة حجز طيران كاملة: بحث عن الرحلات بالتاريخ والمسار، خريطة مقاعد حقيقية لكل طائرة، دفع تجريبي، رقم حجز
(PNR)، إدارة الحجز والإلغاء بحساب الاسترداد حسب نوع التذكرة، تسجيل وصول مع بطاقة صعود فيها QR، برنامج أميال، ومساعد
ذكي يفهم العربي والإنجليزي ويجاوب من نفس قاعدة البيانات. وفيه لوحة تحكم للإدارة: إنشاء رحلات ومسارات، متابعة
الإيرادات ونسبة الإشغال، وأكثر المسارات ربحًا. المشروع مبني بـ Next.js وTypeScript وPrisma وقاعدة SQLite، ومعه
اختبارات آلية (34 اختبار وحدة و9 اختبارات متصفح) تعمل تلقائيًا على GitHub Actions.
