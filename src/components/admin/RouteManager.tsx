"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";

type Airport = { id: number; iata: string; city: string };

export default function RouteManager({
  routes,
  airports,
}: {
  routes: { id: number; distanceKm: number; durationMin: number; popular: boolean; origin: Airport; destination: Airport }[];
  airports: Airport[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({ originId: airports[0]?.id ?? 0, destinationId: airports[1]?.id ?? 0, distanceKm: 1200, durationMin: 130, popular: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch("/api/admin/routes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Could not create the route.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submit} className="card grid gap-3 p-4 sm:grid-cols-6">
        <div className="sm:col-span-2">
          <label className="label">From</label>
          <select className="input" value={form.originId} onChange={(event) => setForm({ ...form, originId: Number(event.target.value) })}>
            {airports.map((airport) => (
              <option key={airport.id} value={airport.id}>{airport.city} ({airport.iata})</option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label">To</label>
          <select className="input" value={form.destinationId} onChange={(event) => setForm({ ...form, destinationId: Number(event.target.value) })}>
            {airports.map((airport) => (
              <option key={airport.id} value={airport.id}>{airport.city} ({airport.iata})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Distance km</label>
          <input type="number" className="input" value={form.distanceKm} onChange={(event) => setForm({ ...form, distanceKm: Number(event.target.value) })} />
        </div>
        <div>
          <label className="label">Duration min</label>
          <input type="number" className="input" value={form.durationMin} onChange={(event) => setForm({ ...form, durationMin: Number(event.target.value) })} />
        </div>
        <div className="flex items-center gap-3 sm:col-span-6">
          <label className="flex items-center gap-2 text-xs text-sand/60">
            <input type="checkbox" checked={form.popular} onChange={(event) => setForm({ ...form, popular: event.target.checked })} />
            Feature on the home page
          </label>
          <button type="submit" disabled={busy} className="btn-gold !py-2 text-xs">
            {busy ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Create route
          </button>
          {error && <p className="text-xs text-rose-300">{error}</p>}
        </div>
      </form>

      <div className="card overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-white/[0.04] text-[10px] uppercase tracking-widest text-sand/40">
            <tr>
              <th className="px-3 py-2">Route</th>
              <th className="px-3 py-2">Distance</th>
              <th className="px-3 py-2">Duration</th>
              <th className="px-3 py-2">Featured</th>
            </tr>
          </thead>
          <tbody>
            {routes.map((route) => (
              <tr key={route.id} className="table-row">
                <td className="px-3 py-2">{route.origin.city} ({route.origin.iata}) → {route.destination.city} ({route.destination.iata})</td>
                <td className="px-3 py-2 text-sand/60">{route.distanceKm.toLocaleString()} km</td>
                <td className="px-3 py-2 text-sand/60">{route.durationMin} min</td>
                <td className="px-3 py-2">{route.popular ? <span className="text-goldsoft">yes</span> : <span className="text-sand/30">no</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
