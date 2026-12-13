import Link from "next/link";
import { Clock, Plane, PlaneTakeoff } from "lucide-react";
import StatusPill from "./StatusPill";
import { CABIN_SHORT, duration, flightTime, money } from "@/lib/format";

type Row = {
  id: number;
  flightNumber: string;
  status: string;
  delayMin: number;
  departureAt: Date | string;
  arrivalAt: Date | string;
  durationMin: number;
  origin: { iata: string; city: string; name: string };
  destination: { iata: string; city: string; name: string };
  aircraft: string;
  fares: { brand: string; price: number; seatsLeft: number; checkedBagKg: number }[];
  cheapestPrice: number;
};

export default function FlightCard({ row, passengers }: { row: Row; passengers: number }) {
  const cheapest = row.fares[0];
  return (
    <article className="card card-hover overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center">
        <div className="flex items-center gap-3 md:w-40">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gold/30 bg-gold/10 text-gold">
            <Plane size={18} />
          </span>
          <div>
            <p className="text-sm font-semibold">{row.flightNumber}</p>
            <p className="text-[11px] text-sand/40">{row.aircraft}</p>
          </div>
        </div>

        <div className="flex flex-1 items-center gap-3">
          <div className="text-center">
            <p className="text-xl font-semibold tracking-tight">{flightTime(row.departureAt)}</p>
            <p className="text-[11px] uppercase tracking-widest text-sand/40">{row.origin.iata}</p>
          </div>
          <div className="flex-1">
            <div className="relative h-px w-full bg-gradient-to-r from-transparent via-white/25 to-transparent">
              <PlaneTakeoff size={13} className="absolute -top-2 left-1/2 -translate-x-1/2 text-gold/70" />
            </div>
            <p className="mt-1.5 flex items-center justify-center gap-1 text-[11px] text-sand/40">
              <Clock size={11} /> {duration(row.durationMin)} · direct
            </p>
          </div>
          <div className="text-center">
            <p className="text-xl font-semibold tracking-tight">{flightTime(row.arrivalAt)}</p>
            <p className="text-[11px] uppercase tracking-widest text-sand/40">{row.destination.iata}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-white/5 pt-3 md:w-56 md:flex-col md:items-end md:border-0 md:pt-0">
          <div className="md:text-right">
            <p className="text-[11px] uppercase tracking-widest text-sand/40">from</p>
            <p className="text-lg font-semibold text-goldsoft">{money(row.cheapestPrice)}</p>
            <p className="text-[11px] text-sand/40">per adult · {cheapest?.checkedBagKg ?? 0} kg bag</p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusPill status={row.status} delayMin={row.delayMin} />
            <Link
              href={`/book/${row.id}?passengers=${passengers}&brand=${cheapest?.brand ?? "ECONOMY_LIGHT"}`}
              className="btn-gold !px-4 !py-2 text-xs"
            >
              Select
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-white/5 bg-black/20 px-4 py-2.5 sm:px-5">
        {row.fares.map((fare) => (
          <Link
            key={fare.brand}
            href={`/book/${row.id}?passengers=${passengers}&brand=${fare.brand}`}
            className="group flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] transition hover:border-gold/40"
          >
            <span className="font-medium text-sand/80">{CABIN_SHORT[fare.brand] ?? fare.brand}</span>
            <span className="text-goldsoft">{money(fare.price)}</span>
            <span className="text-sand/35">{fare.seatsLeft} left</span>
          </Link>
        ))}
        <span className="ml-auto text-[11px] text-sand/35">{row.departureAt instanceof Date ? "" : ""}Direct flight · {row.durationMin} min</span>
      </div>
    </article>
  );
}
