import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import AdminNav from "@/components/admin/AdminNav";
import { prisma } from "@/lib/db";
import { flightDateTime, money } from "@/lib/format";
import StatusPill from "@/components/StatusPill";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  if (!(await isAdmin())) redirect("/admin/login");

  const [bookings, flightCount, routeCount, users, chats] = await Promise.all([
    prisma.booking.findMany({
      include: { flight: { include: { route: { include: { origin: true, destination: true } } } }, passengers: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.flight.count(),
    prisma.route.count(),
    prisma.user.count(),
    prisma.chatMessage.findMany({ where: { role: "user" }, orderBy: { createdAt: "desc" }, take: 8 }),
  ]);

  const confirmed = bookings.filter((b) => b.status === "CONFIRMED");
  const revenue = confirmed.reduce((sum, b) => sum + b.totalAmount, 0);
  const seatsSold = confirmed.reduce((sum, b) => sum + b.passengerCount, 0);
  const loadFactor = flightCount ? Math.round((seatsSold / (flightCount * 180)) * 1000) / 10 : 0;

  const byRoute = new Map<string, { route: string; bookings: number; revenue: number }>();
  for (const booking of confirmed) {
    const key = `${booking.flight.route.origin.iata} → ${booking.flight.route.destination.iata}`;
    const row = byRoute.get(key) ?? { route: key, bookings: 0, revenue: 0 };
    row.bookings += 1;
    row.revenue += booking.totalAmount;
    byRoute.set(key, row);
  }
  const topRoutes = [...byRoute.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

  const cards = [
    { label: "Revenue", value: money(revenue), hint: `${confirmed.length} confirmed bookings` },
    { label: "Seats sold", value: seatsSold.toLocaleString(), hint: `${loadFactor}% load factor` },
    { label: "Flights", value: flightCount.toLocaleString(), hint: `${routeCount} routes` },
    { label: "Accounts", value: users.toLocaleString(), hint: `${chats.length} recent questions` },
  ];

  return (
    <div className="space-y-5">
      <AdminNav />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-[10px] uppercase tracking-widest text-sand/40">{card.label}</p>
            <p className="mt-1 text-xl font-semibold text-goldsoft">{card.value}</p>
            <p className="text-[11px] text-sand/40">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="card p-4">
          <p className="mb-3 text-sm font-semibold">Latest bookings</p>
          {bookings.length === 0 ? (
            <p className="text-xs text-sand/50">No bookings yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {bookings.slice(0, 8).map((booking) => (
                <li key={booking.id} className="flex items-center justify-between gap-2 border-b border-white/5 pb-2 last:border-0">
                  <div>
                    <p className="text-sand">
                      <span className="font-mono text-goldsoft">{booking.pnr}</span> · {booking.flight.route.origin.iata} → {booking.flight.route.destination.iata}
                    </p>
                    <p className="text-[10px] text-sand/40">
                      {booking.passengers[0]?.firstName} {booking.passengers[0]?.lastName} · {flightDateTime(booking.flight.departureAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sand/70">{money(booking.totalAmount)}</p>
                    <StatusPill status={booking.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-4">
            <p className="mb-2 text-sm font-semibold">Top routes by revenue</p>
            <ul className="space-y-1.5 text-xs">
              {topRoutes.length === 0 && <li className="text-sand/50">No confirmed revenue yet.</li>}
              {topRoutes.map((row) => (
                <li key={row.route} className="flex justify-between">
                  <span className="text-sand/60">{row.route}</span>
                  <span className="text-goldsoft">{money(row.revenue)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card p-4">
            <p className="mb-2 text-sm font-semibold">Assistant questions</p>
            <ul className="space-y-1.5 text-[11px] text-sand/50">
              {chats.length === 0 && <li>No questions yet.</li>}
              {chats.map((chat) => (
                <li key={chat.id} className="truncate">“{chat.content}”</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="flex gap-3 text-xs">
        <Link href="/admin/flights" className="btn-ghost !py-2">Manage flights</Link>
        <Link href="/admin/routes" className="btn-ghost !py-2">Manage routes</Link>
        <Link href="/admin/bookings" className="btn-ghost !py-2">All bookings</Link>
      </div>
    </div>
  );
}
