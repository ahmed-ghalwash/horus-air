import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getBookingByPnr } from "@/lib/flights";
import { hoursUntil } from "@/lib/format";
import { refundFor } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ pnr: string }> }) {
  const { pnr } = await params;
  const body = await request.json().catch(() => null);
  const lastName = String(body?.lastName ?? "").trim().toLowerCase();

  const booking = await getBookingByPnr(pnr);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  if (!booking.passengers.some((p) => p.lastName.toLowerCase() === lastName)) {
    return NextResponse.json({ error: "The family name does not match this booking." }, { status: 403 });
  }
  if (booking.status === "CANCELLED") return NextResponse.json({ error: "This booking is already cancelled." }, { status: 409 });
  if (booking.passengers.some((p) => p.checkedIn)) {
    return NextResponse.json({ error: "A passenger has already checked in, so the booking cannot be cancelled online." }, { status: 409 });
  }

  const quote = refundFor({
    brand: booking.brand,
    totalAmount: booking.totalAmount,
    taxes: booking.taxes,
    serviceFee: booking.serviceFee,
    hoursToDeparture: hoursUntil(booking.flight.departureAt),
  });

  await prisma.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: booking.id },
      data: { status: "CANCELLED", cancelledAt: new Date(), refundAmount: quote.refund },
    });
    const seatIds = booking.passengers.map((p) => p.seatId).filter((id): id is number => typeof id === "number");
    if (seatIds.length) {
      await tx.seat.updateMany({ where: { id: { in: seatIds } }, data: { status: "AVAILABLE" } });
    }
    const fare = await tx.fare.findFirst({ where: { flightId: booking.flightId, brand: booking.brand } });
    if (fare) {
      await tx.fare.update({ where: { id: fare.id }, data: { seatsLeft: fare.seatsLeft + booking.passengerCount } });
    }
    if (booking.userId && booking.milesEarned > 0) {
      const user = await tx.user.findUnique({ where: { id: booking.userId } });
      if (user) {
        const nextMiles = Math.max(0, user.miles - booking.milesEarned);
        await tx.user.update({
          where: { id: user.id },
          data: { miles: nextMiles, tier: nextMiles >= 40_000 ? "GOLD" : nextMiles >= 15_000 ? "SILVER" : "BLUE" },
        });
        await tx.milesTransaction.create({
          data: {
            userId: user.id,
            bookingId: booking.id,
            miles: -booking.milesEarned,
            kind: "ADJUST",
            description: `Cancelled booking ${booking.pnr}`,
          },
        });
      }
    }
  });

  return NextResponse.json({ status: "CANCELLED", refund: quote.refund, reason: quote.reason });
}
