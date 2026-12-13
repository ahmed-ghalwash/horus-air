import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getBookingByPnr } from "@/lib/flights";
import { hoursUntil } from "@/lib/format";
import { boardingGroup } from "@/lib/pnr";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ pnr: string }> }) {
  const { pnr } = await params;
  const body = await request.json().catch(() => null);
  const lastName = String(body?.lastName ?? "").trim().toLowerCase();

  const booking = await getBookingByPnr(pnr);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (booking.status !== "CONFIRMED") return NextResponse.json({ error: "This booking is cancelled." }, { status: 409 });
  if (!booking.passengers.some((p) => p.lastName.toLowerCase() === lastName)) {
    return NextResponse.json({ error: "The family name does not match this booking." }, { status: 403 });
  }

  const hours = hoursUntil(booking.flight.departureAt);
  if (hours > 24) {
    return NextResponse.json(
      { error: `Check-in opens 24 hours before departure. This flight departs in ${Math.round(hours)} hours.` },
      { status: 409 },
    );
  }
  if (hours < 1) {
    return NextResponse.json({ error: "Check-in has closed for this flight (it closes one hour before departure)." }, { status: 409 });
  }

  await prisma.passenger.updateMany({
    where: { bookingId: booking.id, checkedIn: false },
    data: { checkedIn: true, boardedAt: new Date() },
  });

  // Boarding groups depend on the seat row, so they are set per passenger.
  for (const passenger of booking.passengers) {
    if (!passenger.seat) continue;
    await prisma.passenger.update({
      where: { id: passenger.id },
      data: { boardingGroup: boardingGroup(passenger.seat.row, passenger.seat.cabin) },
    });
  }

  const updated = await getBookingByPnr(pnr);
  return NextResponse.json({ booking: updated });
}
