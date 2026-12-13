import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not authorised." }, { status: 401 });

  const [bookings, flights, routes, users, chatMessages] = await Promise.all([
    prisma.booking.findMany({ include: { flight: { include: { route: { include: { origin: true, destination: true } } } } } }),
    prisma.flight.count(),
    prisma.route.count(),
    prisma.user.count(),
    prisma.chatMessage.count(),
  ]);

  const confirmed = bookings.filter((b) => b.status === "CONFIRMED");
  const revenue = confirmed.reduce((sum, b) => sum + b.totalAmount, 0);
  const refunds = bookings.reduce((sum, b) => sum + b.refundAmount, 0);
  const seatsSold = confirmed.reduce((sum, b) => sum + b.passengerCount, 0);
  const capacity = flights * 180;

  const byRoute = new Map<string, { route: string; bookings: number; revenue: number }>();
  for (const booking of confirmed) {
    const key = `${booking.flight.route.origin.iata}-${booking.flight.route.destination.iata}`;
    const row = byRoute.get(key) ?? { route: key, bookings: 0, revenue: 0 };
    row.bookings += 1;
    row.revenue += booking.totalAmount;
    byRoute.set(key, row);
  }

  return NextResponse.json({
    bookings: bookings.length,
    confirmedBookings: confirmed.length,
    revenue,
    refunds,
    seatsSold,
    loadFactor: capacity ? Math.round((seatsSold / capacity) * 1000) / 10 : 0,
    flights,
    routes,
    users,
    chatMessages,
    topRoutes: [...byRoute.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
  });
}
