import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Plane, Ticket } from "lucide-react";
import { getBookingByPnr } from "@/lib/flights";
import { CABIN_LABELS, duration, flightDate, flightTime, money } from "@/lib/format";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function ConfirmationPage({ params }: { params: Promise<{ pnr: string }> }) {
  const { pnr } = await params;
  const booking = await getBookingByPnr(pnr);
  if (!booking) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="card overflow-hidden">
        <div className="flex items-center gap-3 border-b border-white/10 bg-teal/10 px-5 py-4">
          <CheckCircle2 size={22} className="text-teal" />
          <div>
            <p className="text-sm font-semibold">Booking confirmed</p>
            <p className="text-xs text-sand/50">A confirmation has been recorded for {booking.contactEmail}</p>
          </div>
        </div>

        <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto]">
          <div>
            <p className="eyebrow">Booking reference</p>
            <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.18em] text-goldsoft">{booking.pnr}</p>
            <p className="mt-1 text-[11px] text-sand/40">Keep this reference; you need it with your family name to manage the booking.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-sand/60">
            <p className="flex items-center gap-1.5 text-sand"><Ticket size={13} className="text-gold" /> {CABIN_LABELS[booking.brand]}</p>
            <p className="mt-1">{booking.passengerCount} passenger(s)</p>
            <p className="mt-1 text-goldsoft">{money(booking.totalAmount)} paid</p>
            {booking.milesEarned > 0 && <p className="mt-1 text-teal">+{booking.milesEarned} Horus Miles</p>}
          </div>
        </div>

        <div className="border-t border-white/10 p-5">
          <div className="flex flex-wrap items-center gap-4">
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
            <p className="text-[11px] text-sand/40">Terminal {booking.flight.terminal ?? "TBA"} · Gate {booking.flight.gate ?? "TBA"}</p>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/[0.04] text-[10px] uppercase tracking-widest text-sand/40">
                <tr>
                  <th className="px-3 py-2">Passenger</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Seat</th>
                  <th className="px-3 py-2">Ticket</th>
                </tr>
              </thead>
              <tbody>
                {booking.passengers.map((passenger) => (
                  <tr key={passenger.id} className="table-row">
                    <td className="px-3 py-2">{passenger.firstName} {passenger.lastName}</td>
                    <td className="px-3 py-2 text-sand/50">{passenger.type.toLowerCase()}</td>
                    <td className="px-3 py-2">{passenger.seat?.number ?? "at check-in"}</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-sand/50">{passenger.ticketNumber}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 grid gap-1 text-xs sm:grid-cols-2">
            <div className="space-y-1 text-sand/60">
              <p className="flex justify-between"><span>Fare</span><span>{money(booking.fareTotal)}</span></p>
              <p className="flex justify-between"><span>Taxes & airport fees</span><span>{money(booking.taxes)}</span></p>
              <p className="flex justify-between"><span>Seats</span><span>{money(booking.seatFees)}</span></p>
              <p className="flex justify-between"><span>Service fee</span><span>{money(booking.serviceFee)}</span></p>
              <p className="flex justify-between border-t border-white/10 pt-1 font-semibold text-sand"><span>Total</span><span className="text-goldsoft">{money(booking.totalAmount)}</span></p>
            </div>
            <div className="flex flex-col justify-end gap-2 sm:items-end">
              <Link href={`/manage/${booking.pnr}?name=${encodeURIComponent(booking.passengers[0]?.lastName ?? "")}`} className="btn-ghost !py-2 text-xs">
                Manage booking
              </Link>
              <Link href={`/checkin/${booking.pnr}?name=${encodeURIComponent(booking.passengers[0]?.lastName ?? "")}`} className="btn-gold !py-2 text-xs">
                Check in online
              </Link>
              <PrintButton />
            </div>
          </div>
        </div>
      </div>

      <p className="text-center text-[11px] text-sand/30">
        Demonstration booking. Check-in opens 24 hours before departure; the seeded demo flight may already be inside that window.
      </p>
    </div>
  );
}
