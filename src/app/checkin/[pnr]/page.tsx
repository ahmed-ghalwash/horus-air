import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Clock, Plane } from "lucide-react";
import { getBookingByPnr } from "@/lib/flights";
import { duration, flightDate, flightTime, hoursUntil } from "@/lib/format";
import CheckInButton from "@/components/CheckInButton";
import LookupForm from "@/components/LookupForm";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function CheckInPage({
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
          That family name does not match booking {booking.pnr}.
        </div>
        <LookupForm action="checkin" defaultPnr={booking.pnr} />
      </div>
    );
  }

  const hours = hoursUntil(booking.flight.departureAt);
  const checkedIn = booking.passengers.every((p) => p.checkedIn);

  const passes = checkedIn
    ? await Promise.all(
        booking.passengers.map(async (passenger) => ({
          passenger,
          qr: await QRCode.toDataURL(
            JSON.stringify({
              airline: "HR",
              pnr: booking.pnr,
              name: `${passenger.firstName} ${passenger.lastName}`,
              flight: booking.flight.flightNumber,
              route: `${booking.flight.route.origin.iata}-${booking.flight.route.destination.iata}`,
              seat: passenger.seat?.number ?? "TBA",
              gate: booking.flight.gate ?? "TBA",
              boarding: passenger.boardingGroup ?? "Group 4",
            }),
            { margin: 1, width: 220, color: { dark: "#0C1424", light: "#F5EFE2" } },
          ),
        })),
      )
    : [];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Booking {booking.pnr}</p>
            <h1 className="mt-1 text-xl font-semibold tracking-tight">
              {booking.flight.route.origin.city} → {booking.flight.route.destination.city}
            </h1>
            <p className="text-xs text-sand/50">
              {flightDate(booking.flight.departureAt)} · {flightTime(booking.flight.departureAt)} ·{" "}
              {duration(booking.flight.route.durationMin)} · {booking.flight.flightNumber}
            </p>
          </div>
          {booking.status !== "CONFIRMED" ? (
            <p className="rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-1.5 text-xs text-rose-200">
              This booking is cancelled.
            </p>
          ) : checkedIn ? (
            <p className="rounded-lg border border-teal/40 bg-teal/10 px-3 py-1.5 text-xs text-teal">Checked in</p>
          ) : hours > 24 ? (
            <p className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-sand/60">
              <Clock size={12} /> Opens in {Math.round(hours - 24)}h
            </p>
          ) : hours > 1 ? (
            <CheckInButton pnr={booking.pnr} lastName={lastName} />
          ) : (
            <p className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-sand/60">Check-in closed</p>
          )}
        </div>
      </div>

      {checkedIn && (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Boarding passes</p>
            <PrintButton />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {passes.map(({ passenger, qr }) => (
              <div key={passenger.id} className="overflow-hidden rounded-2xl border border-white/10 bg-sand text-ink">
                <div className="flex items-center justify-between bg-night px-4 py-3 text-sand">
                  <div className="flex items-center gap-2">
                    <Plane size={16} className="text-gold" />
                    <span className="text-sm font-semibold">Horus Air</span>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-sand/50">Boarding pass</span>
                </div>
                <div className="flex gap-3 p-4">
                  <div className="flex-1 text-xs">
                    <p className="text-[10px] uppercase tracking-widest text-ink/50">Passenger</p>
                    <p className="text-sm font-semibold">{passenger.firstName} {passenger.lastName}</p>
                    <div className="mt-2 grid grid-cols-2 gap-y-1.5">
                      <div>
                        <p className="text-[9px] uppercase tracking-widest text-ink/40">Flight</p>
                        <p className="font-semibold">{booking.flight.flightNumber}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-widest text-ink/40">Seat</p>
                        <p className="font-semibold">{passenger.seat?.number ?? "TBA"}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-widest text-ink/40">Gate</p>
                        <p className="font-semibold">{booking.flight.gate ?? "TBA"}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-widest text-ink/40">Boarding</p>
                        <p className="font-semibold">{passenger.boardingGroup ?? "Group 4"}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-widest text-ink/40">From</p>
                        <p className="font-semibold">{booking.flight.route.origin.iata}</p>
                      </div>
                      <div>
                        <p className="text-[9px] uppercase tracking-widest text-ink/40">To</p>
                        <p className="font-semibold">{booking.flight.route.destination.iata}</p>
                      </div>
                    </div>
                  </div>
                  <img src={qr} alt={`Boarding pass QR for ${passenger.firstName}`} className="h-28 w-28 rounded-lg" />
                </div>
                <div className="flex items-center justify-between border-t border-dashed border-ink/20 px-4 py-2 text-[10px] text-ink/60">
                  <span>PNR {booking.pnr}</span>
                  <span>{flightDate(booking.flight.departureAt)} · {flightTime(booking.flight.departureAt)}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {!checkedIn && booking.status === "CONFIRMED" && hours <= 24 && hours > 1 && (
        <div className="card p-5 text-sm text-sand/60">
          <p className="font-semibold text-sand">Ready when you are</p>
          <p className="mt-1 text-xs">
            Checking in confirms every passenger on this booking and issues boarding passes with seat and gate details.
          </p>
        </div>
      )}

      <p className="text-center text-[11px] text-sand/30">
        <Link href={`/manage/${booking.pnr}?name=${encodeURIComponent(lastName)}`} className="underline hover:text-goldsoft">
          Back to booking
        </Link>
      </p>
    </div>
  );
}
