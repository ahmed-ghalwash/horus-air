import Link from "next/link";
import { ArrowLeft, CalendarRange, SlidersHorizontal } from "lucide-react";
import SearchForm from "@/components/SearchForm";
import FlightCard from "@/components/FlightCard";
import { fareCalendar, listAirports, searchFlights } from "@/lib/flights";
import { addDaysIso, flightDate, isoDateCairo, money } from "@/lib/format";

export const dynamic = "force-dynamic";

type SearchParams = { from?: string; to?: string; date?: string; passengers?: string; brand?: string; sort?: string };

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const from = (params.from ?? "CAI").toUpperCase();
  const to = (params.to ?? "JED").toUpperCase();
  const date = params.date || isoDateCairo();
  const passengers = Math.min(9, Math.max(1, Number(params.passengers ?? 1)));
  const sort = (params.sort as "price" | "departure" | "duration") ?? "price";

  const [airports, rows, calendar] = await Promise.all([
    listAirports(),
    searchFlights({ from, to, date, passengers, brand: params.brand, sort }),
    fareCalendar(from, to, date, 3),
  ]);

  const origin = airports.find((a) => a.iata === from);
  const destination = airports.find((a) => a.iata === to);
  const cheapest = rows.length ? Math.min(...rows.map((r) => r.cheapestPrice)) : null;

  const sortLinks = [
    { key: "price", label: "Cheapest" },
    { key: "departure", label: "Earliest" },
    { key: "duration", label: "Fastest" },
  ];

  function href(next: Record<string, string | number | undefined>) {
    const search = new URLSearchParams({ from, to, date, passengers: String(passengers) });
    if (params.brand) search.set("brand", params.brand);
    search.set("sort", sort);
    for (const [key, value] of Object.entries(next)) {
      if (value === undefined) search.delete(key);
      else search.set(key, String(value));
    }
    return `/search?${search.toString()}`;
  }

  return (
    <div className="space-y-6">
      <SearchForm airports={airports} defaults={{ from, to, date, passengers, brand: params.brand }} compact />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/" className="inline-flex items-center gap-1 text-xs text-sand/40 hover:text-goldsoft">
            <ArrowLeft size={12} /> Home
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {origin?.city ?? from} <span className="text-sand/30">→</span> {destination?.city ?? to}
          </h1>
          <p className="text-sm text-sand/50">
            {flightDate(`${date}T09:00:00+02:00`)} · {passengers} passenger{passengers > 1 ? "s" : ""} · {rows.length} flight
            {rows.length === 1 ? "" : "s"}
            {cheapest !== null && <> · from <span className="text-goldsoft">{money(cheapest)}</span></>}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <SlidersHorizontal size={13} className="text-sand/40" />
          {sortLinks.map((option) => (
            <Link
              key={option.key}
              href={href({ sort: option.key })}
              className={`rounded-full border px-3 py-1 transition ${
                sort === option.key ? "border-gold/60 bg-gold/15 text-goldsoft" : "border-white/10 text-sand/60 hover:border-white/25"
              }`}
            >
              {option.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="card p-4">
        <div className="mb-3 flex items-center gap-2 text-xs text-sand/50">
          <CalendarRange size={13} className="text-gold" />
          Flexible dates: cheapest fare per day
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {calendar.map((day) => {
            const active = day.date === date;
            return (
              <Link
                key={day.date}
                href={href({ date: day.date })}
                className={`rounded-xl border px-2 py-2 text-center transition ${
                  active ? "border-gold/60 bg-gold/15" : "border-white/10 bg-white/[0.02] hover:border-white/25"
                }`}
              >
                <p className="text-[10px] uppercase tracking-widest text-sand/40">
                  {new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Africa/Cairo" }).format(new Date(`${day.date}T12:00:00+02:00`))}
                </p>
                <p className="text-sm font-semibold">{day.date.slice(8)}</p>
                <p className={`text-[11px] ${day.price ? "text-goldsoft" : "text-sand/25"}`}>
                  {day.price ? money(day.price).replace("EGP ", "") : "—"}
                </p>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        {rows.length === 0 && (
          <div className="card p-10 text-center">
            <p className="text-sm font-semibold">No flights on this date</p>
            <p className="mt-1 text-xs text-sand/50">
              Try one of the neighbouring days above, or{" "}
              <Link href={href({ date: addDaysIso(date, 1) })} className="text-goldsoft underline">
                search tomorrow
              </Link>
              .
            </p>
          </div>
        )}
        {rows.map((row) => (
          <FlightCard key={row.id} row={row} passengers={passengers} />
        ))}
      </div>
    </div>
  );
}
