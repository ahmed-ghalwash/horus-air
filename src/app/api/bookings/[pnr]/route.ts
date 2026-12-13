import { NextResponse } from "next/server";
import { getBookingByPnr } from "@/lib/flights";
import { hoursUntil } from "@/lib/format";
import { refundFor } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ pnr: string }> }) {
  const { pnr } = await params;
  const url = new URL(request.url);
  const lastName = (url.searchParams.get("lastName") ?? "").trim().toLowerCase();
  const booking = await getBookingByPnr(pnr);
  if (!booking) return NextResponse.json({ error: "Booking not found." }, { status: 404 });

  const nameMatches = booking.passengers.some((p) => p.lastName.toLowerCase() === lastName);
  if (!lastName || !nameMatches) {
    return NextResponse.json({ error: "The family name does not match this booking." }, { status: 403 });
  }

  const quote =
    booking.status === "CONFIRMED"
      ? refundFor({
          brand: booking.brand,
          totalAmount: booking.totalAmount,
          taxes: booking.taxes,
          serviceFee: booking.serviceFee,
          hoursToDeparture: hoursUntil(booking.flight.departureAt),
        })
      : null;

  return NextResponse.json({ booking, refundQuote: quote });
}
