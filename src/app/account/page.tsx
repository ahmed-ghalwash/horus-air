import Link from "next/link";
import { Plane, Sparkles, Ticket } from "lucide-react";
import AuthPanel from "@/components/AuthPanel";
import LogoutButton from "@/components/LogoutButton";
import StatusPill from "@/components/StatusPill";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { CABIN_LABELS, flightDate, flightTime, money } from "@/lib/format";
import { tierFor, TIERS } from "@/lib/pricing";

export const dynamic = "force-dynamic";
export const metadata = { title: "My account · Horus Air" };

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <div className="text-center">
          <p className="eyebrow">Horus Miles</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Sign in to your account</h1>
          <p className="mt-2 text-sm text-sand/50">Earn miles on every booking and keep all your trips in one place.</p>
        </div>
        <AuthPanel />
      </div>
    );
  }

  const [bookings, miles] = await Promise.all([
    prisma.booking.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { flight: { include: { route: { include: { origin: true, destination: true } } } }, passengers: true },
    }),
    prisma.milesTransaction.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);

  const tier = tierFor(user.miles);
  const nextTier = TIERS.find((t) => t.minMiles > user.miles);
  const progress = nextTier ? Math.min(100, Math.round((user.miles / nextTier.minMiles) * 100)) : 100;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Welcome back</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">{user.name}</h1>
            <p className="text-xs text-sand/45">Loyalty number {user.loyaltyNumber} · {user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-medium text-goldsoft">
              {tier.label} member
            </span>
            <LogoutButton />
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-sand/40">
              <Sparkles size={11} /> Miles balance
            </p>
            <p className="mt-1 text-2xl font-semibold text-goldsoft">{user.miles.toLocaleString()}</p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-goldsoft to-gold" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-1 text-[10px] text-sand/40">
              {nextTier ? `${(nextTier.minMiles - user.miles).toLocaleString()} miles to ${nextTier.label}` : "Top tier reached"}
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-sand/40">
              <Ticket size={11} /> Bookings
            </p>
            <p className="mt-1 text-2xl font-semibold">{bookings.length}</p>
            <p className="mt-1 text-[10px] text-sand/40">{bookings.filter((b) => b.status === "CONFIRMED").length} active</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-sand/40">
              <Plane size={11} /> Miles multiplier
            </p>
            <p className="mt-1 text-2xl font-semibold">{tier.multiplier}x</p>
            <p className="mt-1 text-[10px] text-sand/40">1 mile per EGP 10 spent</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <p className="mb-3 text-sm font-semibold">My bookings</p>
          {bookings.length === 0 ? (
            <p className="text-xs text-sand/50">
              No bookings yet. <Link href="/search" className="text-goldsoft underline">Search a flight</Link>.
            </p>
          ) : (
            <ul className="space-y-2">
              {bookings.map((booking) => (
                <li key={booking.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm">
                        {booking.flight.route.origin.city} → {booking.flight.route.destination.city}
                      </p>
                      <p className="text-[11px] text-sand/45">
                        {flightDate(booking.flight.departureAt)} · {flightTime(booking.flight.departureAt)} · {booking.flight.flightNumber} ·{" "}
                        {CABIN_LABELS[booking.brand]}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill status={booking.status} />
                      <Link
                        href={`/manage/${booking.pnr}?name=${encodeURIComponent(booking.passengers[0]?.lastName ?? "")}`}
                        className="text-[11px] text-goldsoft underline"
                      >
                        {booking.pnr}
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <p className="mb-3 text-sm font-semibold">Miles activity</p>
          {miles.length === 0 ? (
            <p className="text-xs text-sand/50">Book a flight to start earning.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {miles.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between border-b border-white/5 pb-2 last:border-0">
                  <div>
                    <p className="text-sand/80">{entry.description}</p>
                    <p className="text-[10px] text-sand/35">{flightDate(entry.createdAt)}</p>
                  </div>
                  <span className={entry.miles >= 0 ? "text-teal" : "text-rose-300"}>
                    {entry.miles >= 0 ? "+" : ""}{entry.miles}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
