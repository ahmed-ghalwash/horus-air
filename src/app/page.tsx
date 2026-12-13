import Link from "next/link";
import { ArrowRight, Bot, CalendarRange, CreditCard, Luggage, PlaneTakeoff, ShieldCheck, Sparkles, Ticket } from "lucide-react";
import SearchForm from "@/components/SearchForm";
import StatusPill from "@/components/StatusPill";
import { listAirports, popularRoutes } from "@/lib/flights";
import { prisma } from "@/lib/db";
import { duration, flightDate, flightTime, money, moneyShort } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [airports, routes, upcoming, totals] = await Promise.all([
    listAirports(),
    popularRoutes(),
    prisma.flight.findMany({
      where: { departureAt: { gt: new Date() } },
      orderBy: { departureAt: "asc" },
      take: 4,
      include: { route: { include: { origin: true, destination: true } }, fares: true },
    }),
    Promise.all([prisma.flight.count(), prisma.route.count(), prisma.booking.count()]),
  ]);

  return (
    <div className="space-y-16">
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] via-transparent to-transparent px-5 py-10 sm:px-10 sm:py-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-gold/10 blur-3xl" />
        <div className="relative max-w-3xl animate-fadeUp">
          <p className="eyebrow">Full-stack airline platform</p>
          <h1 className="mt-3 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
            Egypt, from gate to gate.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-sand/60 sm:text-base">
            Search live schedules, pick a real seat on a real cabin map, and hold a booking reference in under a minute.
            Then manage it, check in and collect a boarding pass, all in one place.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-2 text-[11px] text-sand/50">
            <span className="chip"><PlaneTakeoff size={12} className="text-gold" /> {totals[0]} scheduled flights</span>
            <span className="chip"><CalendarRange size={12} className="text-gold" /> {totals[1]} routes</span>
            <span className="chip"><Ticket size={12} className="text-gold" /> {totals[2]} bookings created</span>
          </div>
        </div>

        <div className="relative mt-8">
          <SearchForm airports={airports} />
        </div>
      </section>

      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Popular right now</p>
            <h2 className="section-title mt-1">Where Egypt is flying</h2>
          </div>
          <Link href="/search" className="hidden items-center gap-1 text-sm text-sand/60 transition hover:text-goldsoft sm:flex">
            All routes <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {routes.slice(0, 6).map((route) => (
            <Link
              key={route.id}
              href={`/search?from=${route.origin.iata}&to=${route.destination.iata}`}
              className="card card-hover group p-5"
            >
              <div className="flex items-center justify-between text-xs text-sand/40">
                <span>{route.distanceKm.toLocaleString()} km</span>
                <span>{duration(route.durationMin)}</span>
              </div>
              <div className="mt-3 flex items-center gap-2 text-lg font-semibold tracking-tight">
                <span>{route.origin.city}</span>
                <ArrowRight size={16} className="text-gold transition group-hover:translate-x-1" />
                <span>{route.destination.city}</span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-xs text-sand/40">{route.origin.iata} → {route.destination.iata}</p>
                {route.fromPrice ? (
                  <p className="text-sm text-goldsoft">from {money(route.fromPrice)}</p>
                ) : (
                  <p className="text-xs text-sand/30">no upcoming departures</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="card p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="eyebrow">Live network</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight">Next departures</h2>
            </div>
            <Link href="/status" className="text-xs text-sand/50 hover:text-goldsoft">Track a flight</Link>
          </div>
          <div className="divide-y divide-white/5">
            {upcoming.map((flight) => (
              <Link key={flight.id} href={`/status/${flight.flightNumber}`} className="flex items-center gap-3 py-3 transition hover:opacity-80">
                <div className="w-16 shrink-0">
                  <p className="text-sm font-semibold">{flightTime(flight.departureAt)}</p>
                  <p className="text-[10px] uppercase tracking-widest text-sand/35">{flight.flightNumber}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">
                    {flight.route.origin.city} <span className="text-sand/30">→</span> {flight.route.destination.city}
                  </p>
                  <p className="text-[11px] text-sand/40">
                    {flightDate(flight.departureAt)} · gate {flight.gate ?? "TBA"} · {money(Math.min(...flight.fares.map((f) => f.price)))}
                  </p>
                </div>
                <StatusPill status={flight.status} delayMin={flight.delayMin} />
              </Link>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {[
            { icon: Sparkles, title: "Fare calendar", copy: "Cheapest price for every day around your date, computed from live fares." },
            { icon: Bot, title: "Bilingual assistant", copy: "Ask in English or Arabic; it answers from the same database the booking flow uses." },
            { icon: ShieldCheck, title: "Real pricing rules", copy: "Taxes, seat fees, refunds and miles all come from one tested pricing module." },
          ].map((feature) => (
            <div key={feature.title} className="card p-5">
              <feature.icon size={18} className="text-gold" />
              <p className="mt-3 text-sm font-semibold">{feature.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-sand/50">{feature.copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-3xl border border-gold/20 bg-gradient-to-r from-gold/10 via-transparent to-transparent p-6 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="eyebrow">Horus Miles</p>
            <h2 className="section-title mt-1">Every booking earns miles</h2>
            <p className="mt-2 max-w-xl text-sm text-sand/60">
              Earn 1 mile per EGP 10 spent. Silver unlocks at 15,000 miles with a 1.25x multiplier, Gold at 40,000 with
              1.5x. Miles, tiers and history live on your account page.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/account" className="btn-gold"><Ticket size={16} /> Join free</Link>
            <Link href="/manage" className="btn-ghost"><Luggage size={16} /> Manage booking</Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { icon: CalendarRange, title: "Flexible dates", copy: "A 7-day fare grid on every search, so you can move a day and save." },
          { icon: CreditCard, title: "Honest payments", copy: "A simulated gateway with real decline handling: cards ending 0000 fail on purpose." },
          { icon: Ticket, title: "Boarding passes", copy: "Check-in inside 24 hours and get a QR boarding pass per passenger." },
        ].map((item) => (
          <div key={item.title} className="card p-5">
            <item.icon size={18} className="text-gold" />
            <p className="mt-3 text-sm font-semibold">{item.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-sand/50">{item.copy}</p>
          </div>
        ))}
      </section>

      <p className="text-center text-[11px] text-sand/25">
        Demonstration platform · {moneyShort(1344)} scheduled flights in the seeded catalogue
      </p>
    </div>
  );
}
