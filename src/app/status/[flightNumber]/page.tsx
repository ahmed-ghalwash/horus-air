import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, MapPin, Plane } from "lucide-react";
import StatusPill from "@/components/StatusPill";
import { flightStatusByNumber } from "@/lib/flights";
import { duration, flightDate, flightTime, money } from "@/lib/format";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function FlightStatusPage({ params }: { params: Promise<{ flightNumber: string }> }) {
  const { flightNumber } = await params;
  const flight = await flightStatusByNumber(flightNumber);
  if (!flight) notFound();

  const fares = await prisma.fare.findMany({ where: { flightId: flight.id }, orderBy: { price: "asc" } });

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/status" className="inline-flex items-center gap-1 text-xs text-sand/40 hover:text-goldsoft">
        <ArrowLeft size={12} /> All flights
      </Link>

      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Flight {flight.flightNumber}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              {flight.route.origin.city} → {flight.route.destination.city}
            </h1>
            <p className="text-xs text-sand/50">
              {flightDate(flight.departureAt)} · {flight.aircraft.manufacturer} {flight.aircraft.model}
            </p>
          </div>
          <StatusPill status={flight.status} delayMin={flight.delayMin} />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-sand/40">
              <Plane size={11} /> Departure
            </p>
            <p className="mt-1 text-2xl font-semibold">{flightTime(flight.departureAt)}</p>
            <p className="text-xs text-sand/50">{flight.route.origin.name} ({flight.route.origin.iata})</p>
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-sand/40">
              <MapPin size={11} /> Terminal {flight.terminal ?? "TBA"} · Gate {flight.gate ?? "TBA"}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-sand/40">
              <Plane size={11} className="rotate-90" /> Arrival
            </p>
            <p className="mt-1 text-2xl font-semibold">{flightTime(flight.arrivalAt)}</p>
            <p className="text-xs text-sand/50">{flight.route.destination.name} ({flight.route.destination.iata})</p>
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-sand/40">
              <Clock size={11} /> {duration(flight.route.durationMin)} · {flight.route.distanceKm.toLocaleString()} km
            </p>
          </div>
        </div>

        {flight.delayMin > 0 && (
          <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs text-amber-200">
            This flight is delayed by {flight.delayMin} minutes. New departure {flightTime(flight.departureAt)}.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <p className="mb-3 text-sm font-semibold">Status history</p>
          <ul className="space-y-2 text-xs">
            {(flight.statusEvents.length ? flight.statusEvents : [{ id: 0, status: flight.status, note: "Scheduled departure", createdAt: flight.departureAt }]).map((event) => (
              <li key={event.id} className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-gold" />
                <div>
                  <p className="text-sand">{event.status}</p>
                  <p className="text-[11px] text-sand/40">{event.note ?? "—"}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5">
          <p className="mb-3 text-sm font-semibold">Fares</p>
          <ul className="space-y-2 text-xs">
            {fares.map((fare) => (
              <li key={fare.id} className="flex items-center justify-between">
                <span className="text-sand/60">{fare.brand.replace(/_/g, " ").toLowerCase()}</span>
                <span className="text-goldsoft">{money(fare.price)}</span>
              </li>
            ))}
          </ul>
          <Link href={`/book/${flight.id}`} className="btn-gold mt-4 w-full !py-2 text-xs">Book this flight</Link>
        </div>
      </div>
    </div>
  );
}
