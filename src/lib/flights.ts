import { prisma } from "./db";
import { ensureSeats } from "./seats";
import { isoDateCairo, addDaysIso } from "./format";

export type SearchParams = {
  from?: string;
  to?: string;
  date?: string;
  passengers?: number;
  brand?: string;
  sort?: "price" | "departure" | "duration";
};

/** A local (Cairo) calendar date string to the UTC window that covers it. */
export function dayWindow(iso: string) {
  const start = new Date(`${iso}T00:00:00+02:00`);
  const end = new Date(start.getTime() + 24 * 3600_000);
  return { start, end };
}

export async function listAirports() {
  return prisma.airport.findMany({ orderBy: { city: "asc" } });
}

export async function popularRoutes() {
  const routes = await prisma.route.findMany({
    where: { popular: true },
    include: { origin: true, destination: true },
  });
  const prices = await Promise.all(
    routes.map(async (route) => {
      const flight = await prisma.flight.findFirst({
        where: { routeId: route.id, departureAt: { gt: new Date() } },
        orderBy: { departureAt: "asc" },
        include: { fares: true },
      });
      const from = flight ? Math.min(...flight.fares.map((f) => f.price)) : null;
      return { ...route, fromPrice: from, nextDeparture: flight?.departureAt ?? null };
    }),
  );
  return prices;
}

export async function searchFlights(params: SearchParams) {
  const date = params.date || isoDateCairo();
  const { start, end } = dayWindow(date);
  const origin = params.from?.toUpperCase();
  const destination = params.to?.toUpperCase();

  const flights = await prisma.flight.findMany({
    where: {
      departureAt: { gte: start, lt: end },
      status: { not: "CANCELLED" },
      route: {
        ...(origin ? { origin: { iata: origin } } : {}),
        ...(destination ? { destination: { iata: destination } } : {}),
      },
    },
    include: {
      fares: true,
      route: { include: { origin: true, destination: true } },
      aircraft: true,
    },
    orderBy: { departureAt: "asc" },
  });

  const rows = flights.map((flight) => {
    const fares = [...flight.fares].sort((a, b) => a.price - b.price);
    const cheapest = fares[0];
    return {
      id: flight.id,
      flightNumber: flight.flightNumber,
      status: flight.status,
      delayMin: flight.delayMin,
      departureAt: flight.departureAt,
      arrivalAt: flight.arrivalAt,
      durationMin: flight.route.durationMin,
      distanceKm: flight.route.distanceKm,
      origin: flight.route.origin,
      destination: flight.route.destination,
      aircraft: `${flight.aircraft.manufacturer} ${flight.aircraft.model}`,
      gate: flight.gate,
      terminal: flight.terminal,
      fares,
      cheapestPrice: cheapest?.price ?? 0,
      seatsLeft: fares.reduce((sum, f) => sum + f.seatsLeft, 0),
    };
  });

  if (params.brand) {
    const filtered = rows.filter((r) => r.fares.some((f) => f.brand === params.brand));
    return sortRows(filtered, params.sort);
  }
  return sortRows(rows, params.sort);
}

function sortRows<T extends { cheapestPrice: number; departureAt: Date; durationMin: number }>(rows: T[], sort?: string) {
  const copy = [...rows];
  if (sort === "departure") copy.sort((a, b) => +a.departureAt - +b.departureAt);
  else if (sort === "duration") copy.sort((a, b) => a.durationMin - b.durationMin);
  else copy.sort((a, b) => a.cheapestPrice - b.cheapestPrice);
  return copy;
}

/** Cheapest fare per day around a date - the "flexible dates" grid. */
export async function fareCalendar(from: string, to: string, date: string, span = 3) {
  const days: { date: string; price: number | null; flights: number }[] = [];
  for (let offset = -span; offset <= span; offset++) {
    const iso = addDaysIso(date, offset);
    const { start, end } = dayWindow(iso);
    const flights = await prisma.flight.findMany({
      where: {
        departureAt: { gte: start, lt: end },
        status: { not: "CANCELLED" },
        route: { origin: { iata: from.toUpperCase() }, destination: { iata: to.toUpperCase() } },
      },
      include: { fares: true },
    });
    const price = flights.length
      ? Math.min(...flights.flatMap((f) => f.fares.map((fare) => fare.price)))
      : null;
    days.push({ date: iso, price, flights: flights.length });
  }
  return days;
}

export async function getFlight(id: number) {
  return prisma.flight.findUnique({
    where: { id },
    include: {
      fares: { orderBy: { price: "asc" } },
      route: { include: { origin: true, destination: true } },
      aircraft: true,
    },
  });
}

export async function getFlightWithSeats(id: number) {
  const flight = await getFlight(id);
  if (!flight) return null;
  const seats = await ensureSeats(id);
  return { flight, seats };
}

export async function getBookingByPnr(pnr: string) {
  return prisma.booking.findUnique({
    where: { pnr: pnr.trim().toUpperCase() },
    include: {
      flight: { include: { route: { include: { origin: true, destination: true } }, aircraft: true } },
      passengers: { include: { seat: true } },
      user: true,
    },
  });
}

export async function flightStatusByNumber(number: string) {
  const flightNumber = number.trim().toUpperCase();
  const startOfToday = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  const include = {
    route: { include: { origin: true, destination: true } },
    aircraft: true,
    statusEvents: { orderBy: { createdAt: "desc" as const }, take: 8 },
  };

  // Flight numbers repeat every day, so prefer the next departure from today on.
  return (
    (await prisma.flight.findFirst({
      where: { flightNumber, departureAt: { gte: startOfToday } },
      orderBy: { departureAt: "asc" },
      include,
    })) ??
    (await prisma.flight.findFirst({
      where: { flightNumber },
      orderBy: { departureAt: "desc" },
      include,
    }))
  );
}

export async function airportsByIata() {
  const airports = await listAirports();
  return new Map(airports.map((a) => [a.iata, a]));
}
