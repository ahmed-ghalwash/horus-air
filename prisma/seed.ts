/**
 * Deterministic seed data for Horus Air.
 *
 * - 14 airports, 4 aircraft, 30 directional routes
 * - 21 days of schedules (2 departures per route per day)
 * - 3 fare brands per flight
 * - a demo loyalty account with one confirmed and one cancelled booking
 *
 * Run with: npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// --- deterministic PRNG so every run produces the same catalogue ------------
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const AIRPORTS = [
  { iata: "CAI", icao: "HECA", name: "Cairo International", city: "Cairo", country: "Egypt", lat: 30.1115, lon: 31.4139 },
  { iata: "HBE", icao: "HEBA", name: "Borg El Arab International", city: "Alexandria", country: "Egypt", lat: 30.9177, lon: 29.6964 },
  { iata: "HRG", icao: "HEGN", name: "Hurghada International", city: "Hurghada", country: "Egypt", lat: 27.1783, lon: 33.7994 },
  { iata: "SSH", icao: "HESH", name: "Sharm El Sheikh International", city: "Sharm El Sheikh", country: "Egypt", lat: 27.9773, lon: 34.3947 },
  { iata: "LXR", icao: "HELX", name: "Luxor International", city: "Luxor", country: "Egypt", lat: 25.6708, lon: 32.7064 },
  { iata: "ASW", icao: "HESN", name: "Aswan International", city: "Aswan", country: "Egypt", lat: 23.9644, lon: 32.82 },
  { iata: "JED", icao: "OEJN", name: "King Abdulaziz International", city: "Jeddah", country: "Saudi Arabia", lat: 21.6796, lon: 39.1565 },
  { iata: "RUH", icao: "OERK", name: "King Khalid International", city: "Riyadh", country: "Saudi Arabia", lat: 24.9576, lon: 46.6988 },
  { iata: "DXB", icao: "OMDB", name: "Dubai International", city: "Dubai", country: "United Arab Emirates", lat: 25.2532, lon: 55.3657 },
  { iata: "AUH", icao: "OMAA", name: "Zayed International", city: "Abu Dhabi", country: "United Arab Emirates", lat: 24.433, lon: 54.6511 },
  { iata: "DOH", icao: "OTHH", name: "Hamad International", city: "Doha", country: "Qatar", lat: 25.2731, lon: 51.6081 },
  { iata: "KWI", icao: "OKBK", name: "Kuwait International", city: "Kuwait City", country: "Kuwait", lat: 29.2266, lon: 47.9689 },
  { iata: "IST", icao: "LTFM", name: "Istanbul Airport", city: "Istanbul", country: "Turkey", lat: 41.2753, lon: 28.7519 },
  { iata: "ATH", icao: "LGAV", name: "Athens International", city: "Athens", country: "Greece", lat: 37.9364, lon: 23.9445 },
  { iata: "LHR", icao: "EGLL", name: "London Heathrow", city: "London", country: "United Kingdom", lat: 51.47, lon: -0.4543 },
];

const AIRCRAFT = [
  { registration: "SU-HRA", model: "A320neo", manufacturer: "Airbus", economyRows: 26, businessRows: 2 },
  { registration: "SU-HRB", model: "737-800", manufacturer: "Boeing", economyRows: 28, businessRows: 2 },
  { registration: "SU-HRC", model: "A330-300", manufacturer: "Airbus", economyRows: 32, businessRows: 3 },
  { registration: "SU-HRD", model: "787-9", manufacturer: "Boeing", economyRows: 30, businessRows: 3 },
];

// Directional pairs. `true` marks the routes featured on the home page.
const ROUTES: [string, string, boolean][] = [
  ["CAI", "JED", true],
  ["JED", "CAI", true],
  ["CAI", "DXB", true],
  ["DXB", "CAI", true],
  ["CAI", "RUH", true],
  ["RUH", "CAI", true],
  ["CAI", "DOH", false],
  ["DOH", "CAI", false],
  ["CAI", "AUH", false],
  ["AUH", "CAI", false],
  ["CAI", "KWI", false],
  ["KWI", "CAI", false],
  ["CAI", "IST", true],
  ["IST", "CAI", true],
  ["CAI", "ATH", false],
  ["ATH", "CAI", false],
  ["CAI", "LHR", false],
  ["LHR", "CAI", false],
  ["CAI", "HRG", true],
  ["HRG", "CAI", true],
  ["CAI", "SSH", false],
  ["SSH", "CAI", false],
  ["CAI", "LXR", false],
  ["LXR", "CAI", false],
  ["CAI", "ASW", false],
  ["ASW", "CAI", false],
  ["CAI", "HBE", false],
  ["HBE", "CAI", false],
  ["HBE", "DXB", false],
  ["DXB", "HBE", false],
  ["HRG", "DXB", false],
  ["DXB", "HRG", false],
];

const DEPARTURE_SLOTS = [
  { hour: 6, minute: 20 },
  { hour: 13, minute: 45 },
];

const SEED_HOURS_AHEAD = 21; // how many days of schedule to generate

function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/** Egypt is UTC+2 (UTC+3 during summer DST); schedule is stored in UTC. */
function utcDate(daysAhead: number, hour: number, minute: number) {
  const now = new Date();
  const base = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysAhead, hour - 2, minute, 0);
  return new Date(base);
}

async function main() {
  console.log("Seeding Horus Air…");
  await prisma.milesTransaction.deleteMany();
  await prisma.passenger.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.fare.deleteMany();
  await prisma.flightStatusEvent.deleteMany();
  await prisma.flight.deleteMany();
  await prisma.route.deleteMany();
  await prisma.aircraft.deleteMany();
  await prisma.airport.deleteMany();
  await prisma.user.deleteMany();
  await prisma.chatMessage.deleteMany();

  const airportIds = new Map<string, number>();
  for (const a of AIRPORTS) {
    const created = await prisma.airport.create({ data: { ...a, timezone: "Africa/Cairo" } });
    airportIds.set(a.iata, created.id);
  }
  console.log(`  ${AIRPORTS.length} airports`);

  const aircraftRows = [];
  for (const a of AIRCRAFT) {
    const seatsTotal = a.economyRows * 6 + a.businessRows * 4;
    aircraftRows.push(await prisma.aircraft.create({ data: { ...a, seatsTotal } }));
  }
  console.log(`  ${AIRCRAFT.length} aircraft`);

  const byIata = new Map(AIRPORTS.map((a) => [a.iata, a]));
  const rand = mulberry32(20261213);

  let routeIndex = 0;
  let flightCount = 0;
  for (const [from, to, popular] of ROUTES) {
    const origin = byIata.get(from)!;
    const destination = byIata.get(to)!;
    const distanceKm = haversineKm(origin, destination);
    const durationMin = Math.round((distanceKm / 780) * 60 + 30);

    const route = await prisma.route.create({
      data: {
        originId: airportIds.get(from)!,
        destinationId: airportIds.get(to)!,
        distanceKm,
        durationMin,
        popular,
      },
    });
    routeIndex += 1;

    for (let day = 0; day < SEED_HOURS_AHEAD; day++) {
      for (const [slotIndex, slot] of DEPARTURE_SLOTS.entries()) {
        const jitter = Math.floor(rand() * 15);
        const departureAt = utcDate(day, slot.hour, slot.minute + (slotIndex === 0 ? jitter : -jitter));
        const arrivalAt = new Date(departureAt.getTime() + durationMin * 60_000);
        const flightNumber = `HR${100 + routeIndex * 2 + slotIndex}`;
        const aircraft = aircraftRows[(routeIndex + day + slotIndex) % aircraftRows.length];
        const base = Math.round((900 + distanceKm * 1.45) * (0.9 + rand() * 0.25) / 10) * 10;

        const flight = await prisma.flight.create({
          data: {
            flightNumber,
            routeId: route.id,
            aircraftId: aircraft.id,
            departureAt,
            arrivalAt,
            economyBase: base,
            gate: `${String.fromCharCode(65 + ((routeIndex + day) % 6))}${1 + ((day * 3 + slotIndex) % 24)}`,
            terminal: routeIndex % 2 === 0 ? "T3" : "T1",
            status: day === 0 && slotIndex === 1 ? "DELAYED" : "SCHEDULED",
            delayMin: day === 0 && slotIndex === 1 ? 35 : 0,
          },
        });
        flightCount += 1;

        await prisma.fare.createMany({
          data: [
            {
              flightId: flight.id,
              brand: "ECONOMY_LIGHT",
              price: base,
              seatsLeft: aircraft.economyRows * 6,
              checkedBagKg: 15,
              cabinBagKg: 7,
              refundable: false,
              changeFee: 900,
            },
            {
              flightId: flight.id,
              brand: "ECONOMY_FLEX",
              price: Math.round((base * 1.28) / 10) * 10,
              seatsLeft: Math.round(aircraft.economyRows * 1.2),
              checkedBagKg: 30,
              cabinBagKg: 10,
              refundable: true,
              changeFee: 250,
            },
            {
              flightId: flight.id,
              brand: "BUSINESS",
              price: Math.round((base * 2.9) / 10) * 10,
              seatsLeft: aircraft.businessRows * 4,
              checkedBagKg: 40,
              cabinBagKg: 12,
              refundable: true,
              changeFee: 0,
            },
          ],
        });
      }
    }
  }
  console.log(`  ${ROUTES.length} routes, ${flightCount} flights`);

  // --- demo loyalty account -------------------------------------------------
  const passwordHash = await bcrypt.hash("Demo123!", 10);
  const demo = await prisma.user.create({
    data: {
      email: "demo@horusair.example",
      name: "Demo Traveller",
      passwordHash,
      loyaltyNumber: "HR-1000001",
      miles: 0,
      tier: "BLUE",
    },
  });

  const { ensureSeats } = await import("../src/lib/seats");

  // A demo flight departing in four hours, so online check-in is open the
  // moment the database is seeded and the boarding-pass flow can be shown.
  const demoRoute = await prisma.route.findFirst({
    where: { origin: { iata: "CAI" }, destination: { iata: "HRG" } },
  });
  const demoAircraft = aircraftRows[0];
  const departureAt = new Date(Date.now() + 4 * 3600_000);
  const arrivalAt = new Date(departureAt.getTime() + (demoRoute?.durationMin ?? 90) * 60_000);

  const demoFlight = await prisma.flight.create({
    data: {
      flightNumber: "HR700",
      routeId: demoRoute!.id,
      aircraftId: demoAircraft.id,
      departureAt,
      arrivalAt,
      economyBase: 2150,
      gate: "B7",
      terminal: "T3",
      status: "SCHEDULED",
      fares: {
        create: [
          { brand: "ECONOMY_LIGHT", price: 2150, seatsLeft: demoAircraft.economyRows * 6, checkedBagKg: 15, cabinBagKg: 7, refundable: false, changeFee: 900 },
          { brand: "ECONOMY_FLEX", price: 2750, seatsLeft: 40, checkedBagKg: 30, cabinBagKg: 10, refundable: true, changeFee: 250 },
          { brand: "BUSINESS", price: 6240, seatsLeft: demoAircraft.businessRows * 4, checkedBagKg: 40, cabinBagKg: 12, refundable: true, changeFee: 0 },
        ],
      },
    },
    include: { fares: true },
  });

  const seats = await ensureSeats(demoFlight.id);
  const windowSeat = seats.find((s) => s.cabin === "ECONOMY" && s.position === "WINDOW" && s.status === "AVAILABLE")!;
  const aisleSeat = seats.find((s) => s.cabin === "ECONOMY" && s.position === "AISLE" && s.status === "AVAILABLE" && s.id !== windowSeat.id)!;
  const light = demoFlight.fares.find((f) => f.brand === "ECONOMY_LIGHT")!;
  const fareTotal = light.price * 2;
  const taxes = Math.round(fareTotal * 0.12) + 700;
  const totalAmount = fareTotal + taxes + windowSeat.extraFee + aisleSeat.extraFee + 75;

  const booking = await prisma.booking.create({
    data: {
      pnr: "HRDEMO",
      status: "CONFIRMED",
      brand: "ECONOMY_LIGHT",
      flightId: demoFlight.id,
      userId: demo.id,
      contactEmail: "demo@horusair.example",
      contactPhone: "+201000000000",
      passengerCount: 2,
      fareTotal,
      taxes,
      seatFees: windowSeat.extraFee + aisleSeat.extraFee,
      serviceFee: 75,
      totalAmount,
      paymentMethod: "CARD",
      paymentRef: "PAY-DEMO-0001",
      milesEarned: Math.floor(totalAmount / 10),
      passengers: {
        create: [
          {
            type: "ADULT",
            firstName: "Demo",
            lastName: "Traveller",
            dob: "1994-04-12",
            nationality: "Egyptian",
            passport: "A12345678",
            seatId: windowSeat.id,
            ticketNumber: "HRT-000001",
          },
          {
            type: "ADULT",
            firstName: "Nour",
            lastName: "Traveller",
            dob: "1996-09-03",
            nationality: "Egyptian",
            passport: "A87654321",
            seatId: aisleSeat.id,
            ticketNumber: "HRT-000002",
          },
        ],
      },
    },
  });
  await prisma.seat.updateMany({ where: { id: { in: [windowSeat.id, aisleSeat.id] } }, data: { status: "OCCUPIED" } });
  await prisma.user.update({
    where: { id: demo.id },
    data: {
      miles: booking.milesEarned,
      milesTx: { create: { miles: booking.milesEarned, kind: "EARN", bookingId: booking.id, description: "Cairo → Hurghada" } },
    },
  });
  console.log(`  demo booking ${booking.pnr} on ${demoFlight.flightNumber} (departs in 4h, check-in open)`);

  console.log("Seed complete.");
  console.log("Demo login: demo@horusair.example / Demo123!  (PNR HRDEMO)");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
