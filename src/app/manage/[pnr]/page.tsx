import Link from "next/link";
import { notFound } from "next/navigation";
import { Plane, Ticket } from "lucide-react";
import { getBookingByPnr } from "@/lib/flights";
import { CABIN_LABELS, duration, flightDate, flightTime, hoursUntil, money } from "@/lib/format";
import { refundFor } from "@/lib/pricing";
import StatusPill from "@/components/StatusPill";
import CancelBooking from "@/components/CancelBooking";
import LookupForm from "@/components/LookupForm";

export const dynamic = "force-dynamic";

export default async function ManageBookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ pnr: string }>;
  searchParams: Promise<{ name?: string }>;
}) {
  const { pnr } = await params;
  const { name } = await searchParams;
  const booking = await getBookingByPnr(pnr);
  if (!booking) notFound();

  const lastName = (name ?? "").trim();
  const authorised = booking.passengers.some((p) => p.lastName.toLowerCase() === lastName.toLowerCase());
  if (!authorised) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          That family name does not match booking {booking.pnr}. Enter the family name used on the booking.
        </div>
        <LookupForm action="manage" defaultPnr={booking.pnr} />
      </div>
    );
  }

  const hours = hoursUntil(booking.flight.departureAt);
  const quote =
    booking.status === "CONFIRMED"
      ? refundFor({
          brand: booking.brand,
          totalAmount: booking.totalAmount,
          taxes: booking.taxes,
          serviceFee: booking.serviceFee,
          hoursToDeparture: hours,
        })
      : null;
  const checkedIn = booking.passengers.some((p) => p.checkedIn);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Booking reference</p>
            <p className="font-mono text-2xl font-semibold tracking-[0.18em] text-goldsoft">{booking.pnr}</p>
            <p className="mt-1 text-xs text-sand/45">
              Booked {flightDate(booking.createdAt)} · {CABIN_LABELS[booking.brand]} · {booking.passengerCount} passenger(s)
            </p>
          </div>
          <div className="text-right">
            <StatusPill status={booking.status} />
            <p className="mt-2 text-xs text-sand/50">{money(booking.totalAmount)}</p>
            {booking.status === "CANCELLED" && booking.refundAmount > 0 && (
              <p className="text-[11px] text-teal">Refunded {money(booking.refundAmount)}</p>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold/10 text-gold"><Plane size={18} /></span>
          <div className="flex-1">
            <p className="text-sm font-semibold">
              {booking.flight.route.origin.city} → {booking.flight.route.destination.city}
            </p>
            <p className="text-xs text-sand/50">
              {flightDate(booking.flight.departureAt)} · {flightTime(booking.flight.departureAt)} → {flightTime(booking.flight.arrivalAt)} ·{" "}
              {duration(booking.flight.route.durationMin)} · {booking.flight.flightNumber}
            </p>
          </div>
          <StatusPill status={booking.flight.status} delayMin={booking.flight.delayMin} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <p className="mb-3 text-sm font-semibold">Passengers</p>
          <ul className="space-y-2 text-xs">
            {booking.passengers.map((passenger) => (
              <li key={passenger.id} className="flex items-center justify-between gap-3 border-b border-white/5 pb-2 last:border-0 last:pb-0">
                <div>
                  <p className="text-sand">{passenger.firstName} {passenger.lastName}</p>
                  <p className="text-sand/40">{passenger.type.toLowerCase()} · {passenger.nationality}</p>
                </div>
                <div className="text-right">
                  <p className="text-sand/70">Seat {passenger.seat?.number ?? "—"}</p>
                  <p className="text-[10px] text-sand/35">{passenger.checkedIn ? "checked in" : passenger.boardingGroup ?? "not checked in"}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5">
          <p className="mb-3 text-sm font-semibold">Payment</p>
          <div className="space-y-1 text-xs text-sand/60">
            <p className="flex justify-between"><span>Fare</span><span>{money(booking.fareTotal)}</span></p>
            <p className="flex justify-between"><span>Taxes</span><span>{money(booking.taxes)}</span></p>
            <p className="flex justify-between"><span>Seats</span><span>{money(booking.seatFees)}</span></p>
            <p className="flex justify-between"><span>Service fee</span><span>{money(booking.serviceFee)}</span></p>
            <p className="flex justify-between border-t border-white/10 pt-1 text-sm font-semibold text-sand"><span>Total</span><span className="text-goldsoft">{money(booking.totalAmount)}</span></p>
            <p className="pt-1 text-[11px] text-sand/35">{booking.paymentMethod.replace(/_/g, " ").toLowerCase()} · {booking.paymentRef}</p>
          </div>
        </div>
      </div>

      {booking.status === "CONFIRMED" && (
        <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-sm font-semibold">Next steps</p>
            <p className="text-xs text-sand/50">
              {hours > 24
                ? `Online check-in opens in ${Math.round(hours - 24)} hours.`
                : hours > 1
                  ? "Check-in is open now."
                  : "Check-in is closed for this flight."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/checkin/${booking.pnr}?name=${encodeURIComponent(lastName)}`} className="btn-gold !py-2 text-xs">
              <Ticket size={13} /> {checkedIn ? "View boarding passes" : "Check in"}
            </Link>
            {!checkedIn && (
              <CancelBooking pnr={booking.pnr} lastName={lastName} refundPreview={quote?.refund ?? 0} reason={quote?.reason ?? ""} />
            )}
          </div>
        </div>
      )}

      {booking.status === "CONFIRMED" && quote && (
        <p className="px-1 text-[11px] leading-relaxed text-sand/35">
          Cancellation policy for this fare: {quote.reason} Refund would be {money(quote.refund)}.
        </p>
      )}
    </div>
  );
}
