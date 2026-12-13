import { redirect } from "next/navigation";
import AdminNav from "@/components/admin/AdminNav";
import StatusPill from "@/components/StatusPill";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CABIN_LABELS, flightDateTime, money } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const bookings = await prisma.booking.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      flight: { include: { route: { include: { origin: true, destination: true } } } },
      passengers: { include: { seat: true } },
    },
  });

  return (
    <div className="space-y-4">
      <AdminNav />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Bookings</h1>
        <p className="text-xs text-sand/45">{bookings.length} most recent bookings across the network.</p>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-xs">
          <thead className="bg-white/[0.04] text-[10px] uppercase tracking-widest text-sand/40">
            <tr>
              <th className="px-3 py-2">PNR</th>
              <th className="px-3 py-2">Passenger</th>
              <th className="px-3 py-2">Flight</th>
              <th className="px-3 py-2">Cabin</th>
              <th className="px-3 py-2">Seats</th>
              <th className="px-3 py-2">Total</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id} className="table-row">
                <td className="px-3 py-2 font-mono text-[11px] text-goldsoft">{booking.pnr}</td>
                <td className="px-3 py-2">{booking.passengers[0]?.firstName} {booking.passengers[0]?.lastName}</td>
                <td className="px-3 py-2 text-sand/60">
                  {booking.flight.flightNumber} · {booking.flight.route.origin.iata}→{booking.flight.route.destination.iata}
                  <span className="block text-[10px] text-sand/35">{flightDateTime(booking.flight.departureAt)}</span>
                </td>
                <td className="px-3 py-2 text-sand/60">{CABIN_LABELS[booking.brand]}</td>
                <td className="px-3 py-2 text-sand/60">{booking.passengers.map((p) => p.seat?.number ?? "—").join(", ")}</td>
                <td className="px-3 py-2 text-sand/70">{money(booking.totalAmount)}</td>
                <td className="px-3 py-2"><StatusPill status={booking.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
