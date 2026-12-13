import Link from "next/link";
import StatusSearch from "@/components/StatusSearch";
import StatusPill from "@/components/StatusPill";
import { prisma } from "@/lib/db";
import { dayWindow } from "@/lib/flights";
import { flightTime, isoDateCairo } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Flight status · Horus Air" };

export default async function StatusPage() {
  const { start, end } = dayWindow(isoDateCairo());
  const flights = await prisma.flight.findMany({
    where: { departureAt: { gte: start, lt: end } },
    orderBy: { departureAt: "asc" },
    take: 14,
    include: { route: { include: { origin: true, destination: true } } },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="eyebrow">Flight status</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Today across the network</h1>
        <p className="mt-2 text-sm text-sand/50">Track any Horus Air flight by number, or pick one of today's departures.</p>
      </div>

      <StatusSearch />

      <div className="card overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.04] text-[10px] uppercase tracking-widest text-sand/40">
            <tr>
              <th className="px-4 py-2">Flight</th>
              <th className="px-4 py-2">Route</th>
              <th className="px-4 py-2">Departure</th>
              <th className="px-4 py-2">Gate</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {flights.map((flight) => (
              <tr key={flight.id} className="table-row hover:bg-white/[0.03]">
                <td className="px-4 py-2.5">
                  <Link href={`/status/${flight.flightNumber}`} className="font-mono text-xs text-goldsoft hover:underline">
                    {flight.flightNumber}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-xs">
                  {flight.route.origin.city} → {flight.route.destination.city}
                </td>
                <td className="px-4 py-2.5 text-xs text-sand/60">{flightTime(flight.departureAt)}</td>
                <td className="px-4 py-2.5 text-xs text-sand/60">{flight.gate ?? "TBA"}</td>
                <td className="px-4 py-2.5"><StatusPill status={flight.status} delayMin={flight.delayMin} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
