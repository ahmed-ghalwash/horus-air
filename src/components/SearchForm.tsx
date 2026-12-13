"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeftRight, CalendarDays, Search, Users } from "lucide-react";

type Airport = { id: number; iata: string; city: string; name: string; country: string };

export default function SearchForm({
  airports,
  defaults,
  compact = false,
}: {
  airports: Airport[];
  defaults?: { from?: string; to?: string; date?: string; passengers?: number; brand?: string };
  compact?: boolean;
}) {
  const router = useRouter();
  const [from, setFrom] = useState(defaults?.from ?? "CAI");
  const [to, setTo] = useState(defaults?.to ?? "JED");
  const [date, setDate] = useState(defaults?.date ?? "");
  const [passengers, setPassengers] = useState(defaults?.passengers ?? 1);
  const [brand, setBrand] = useState(defaults?.brand ?? "");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams({ from, to, passengers: String(passengers) });
    if (date) params.set("date", date);
    if (brand) params.set("brand", brand);
    router.push(`/search?${params.toString()}`);
  }

  function swap() {
    setFrom(to);
    setTo(from);
  }

  return (
    <form onSubmit={submit} className={`card p-3 sm:p-4 ${compact ? "" : "shadow-glow"}`}>
      <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_1fr_auto_auto]">
        <div>
          <label className="label" htmlFor="from">From</label>
          <select id="from" className="input" value={from} onChange={(e) => setFrom(e.target.value)}>
            {airports.map((a) => (
              <option key={a.id} value={a.iata}>{a.city} ({a.iata})</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={swap}
          className="mt-6 hidden h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/5 text-sand/60 transition hover:text-gold md:grid"
          title="Swap airports"
        >
          <ArrowLeftRight size={16} />
        </button>

        <div>
          <label className="label" htmlFor="to">To</label>
          <select id="to" className="input" value={to} onChange={(e) => setTo(e.target.value)}>
            {airports.map((a) => (
              <option key={a.id} value={a.iata}>{a.city} ({a.iata})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="label" htmlFor="date">
            <span className="inline-flex items-center gap-1"><CalendarDays size={12} /> Departure</span>
          </label>
          <input id="date" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div className="w-full md:w-28">
          <label className="label" htmlFor="passengers">
            <span className="inline-flex items-center gap-1"><Users size={12} /> Seats</span>
          </label>
          <select id="passengers" className="input" value={passengers} onChange={(e) => setPassengers(Number(e.target.value))}>
            {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button type="submit" className="btn-gold h-[46px] w-full md:w-auto">
            <Search size={16} /> Search
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-sand/40">
        <span>Cabin:</span>
        {[
          { value: "", label: "Any" },
          { value: "ECONOMY_LIGHT", label: "Economy" },
          { value: "ECONOMY_FLEX", label: "Flex" },
          { value: "BUSINESS", label: "Business" },
        ].map((option) => (
          <button
            type="button"
            key={option.value}
            onClick={() => setBrand(option.value)}
            className={`rounded-full border px-3 py-1 transition ${
              brand === option.value ? "border-gold/60 bg-gold/15 text-goldsoft" : "border-white/10 hover:border-white/25"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </form>
  );
}
