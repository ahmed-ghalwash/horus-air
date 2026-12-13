import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const flights = await prisma.flight.findMany({
    orderBy: { departureAt: "asc" },
    take: 200,
    include: { route: { include: { origin: true, destination: true } }, aircraft: true, fares: true, _count: { select: { bookings: true } } },
  });
  return NextResponse.json({ flights });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const routeId = Number(body?.routeId);
  const aircraftId = Number(body?.aircraftId);
  const departureAt = new Date(String(body?.departureAt ?? ""));
  const economyBase = Number(body?.economyBase);

  if (!routeId || !aircraftId || Number.isNaN(departureAt.getTime()) || !economyBase) {
    return NextResponse.json({ error: "Route, aircraft, departure time and base fare are required." }, { status: 400 });
  }

  const [route, aircraft] = await Promise.all([
    prisma.route.findUnique({ where: { id: routeId } }),
    prisma.aircraft.findUnique({ where: { id: aircraftId } }),
  ]);
  if (!route || !aircraft) return NextResponse.json({ error: "Route or aircraft not found." }, { status: 404 });

  const arrivalAt = new Date(departureAt.getTime() + route.durationMin * 60_000);
  const count = await prisma.flight.count();
  const flightNumber = String(body?.flightNumber ?? "").trim().toUpperCase() || `HR${900 + count}`;

  const clash = await prisma.flight.findFirst({ where: { flightNumber, departureAt } });
  if (clash) {
    return NextResponse.json({ error: `Flight ${flightNumber} is already scheduled at that time.` }, { status: 409 });
  }

  const flight = await prisma.flight.create({
    data: {
      flightNumber,
      routeId,
      aircraftId,
      departureAt,
      arrivalAt,
      economyBase,
      gate: String(body?.gate ?? "").trim() || null,
      terminal: String(body?.terminal ?? "").trim() || null,
      status: "SCHEDULED",
      fares: {
        create: [
          { brand: "ECONOMY_LIGHT", price: economyBase, seatsLeft: aircraft.economyRows * 6, checkedBagKg: 15, cabinBagKg: 7, refundable: false, changeFee: 900 },
          { brand: "ECONOMY_FLEX", price: Math.round((economyBase * 1.28) / 10) * 10, seatsLeft: Math.round(aircraft.economyRows * 1.2), checkedBagKg: 30, cabinBagKg: 10, refundable: true, changeFee: 250 },
          { brand: "BUSINESS", price: Math.round((economyBase * 2.9) / 10) * 10, seatsLeft: aircraft.businessRows * 4, checkedBagKg: 40, cabinBagKg: 12, refundable: true, changeFee: 0 },
        ],
      },
    },
  });
  return NextResponse.json({ flight });
}
