"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { flightDateTime } from "@/lib/format";

type Flight = {
  id: number;
  flightNumber: string;
  departureAt: string;
  status: string;
  delayMin: number;
  gate: string | null;
  route: { origin: { iata: string; city: string }; destination: { iata: string; city: string } };
  aircraft: { model: string };
  fares: { brand: string; price: number }[];
  _count: { bookings: number };
};

const STATUSES = ["SCHEDULED", "BOARDING", "DELAYED", "DEPARTED", "ARRIVED", "CANCELLED"];

export default function FlightManager({
  flights,
  routes,
  aircraft,
}: {
  flights: Flight[];
  routes: { id: number; label: string }[];
  aircraft: { id: number; label: string }[];
}) {
  const router = useRouter();
  const [form, setForm] = useState({ routeId: routes[0]?.id ?? 0, aircraftId: aircraft[0]?.id ?? 0, departureAt: "", economyBase: 2400, gate: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function createFlight(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const response = await fetch("/api/admin/flights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Could not create the flight.");
      return;
    }
    setMessage(`Flight ${data.flight.flightNumber} created.`);
    router.refresh();
  }

  async function updateFlight(id: number, patch: Record<string, unknown>) {
    await fetch(`/api/admin/flights/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    router.refresh();
  }

  async function deleteFlight(id: number) {
    const response = await fetch(`/api/admin/flights/${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Could not delete the flight.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <form onSubmit={createFlight} className="card grid gap-3 p-4 sm:grid-cols-5">
        <div className="sm:col-span-2">
          <label className="label">Route</label>
          <select className="input" value={form.routeId} onChange={(event) => setForm({ ...form, routeId: Number(event.target.value) })}>
            {routes.map((route) => (
              <option key={route.id} value={route.id}>{route.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Aircraft</label>
          <select className="input" value={form.aircraftId} onChange={(event) => setForm({ ...form, aircraftId: Number(event.target.value) })}>
            {aircraft.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Departure (local)</label>
          <input type="datetime-local" className="input" value={form.departureAt} onChange={(event) => setForm({ ...form, departureAt: event.target.value })} />
        </div>
        <div>
          <label className="label">Base fare (EGP)</label>
          <input type="number" className="input" value={form.economyBase} onChange={(event) => setForm({ ...form, economyBase: Number(event.target.value) })} />
        </div>
        <div className="flex items-center gap-3 sm:col-span-5">
          <button type="submit" disabled={busy} className="btn-gold !py-2 text-xs">
            {busy ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} Create flight
          </button>
          {error && <p className="text-xs text-rose-300">{error}</p>}
          {message && <p className="text-xs text-teal">{message}</p>}
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="bg-white/[0.04] text-[10px] uppercase tracking-widest text-sand/40">
            <tr>
              <th className="px-3 py-2">Flight</th>
              <th className="px-3 py-2">Route</th>
              <th className="px-3 py-2">Departure</th>
              <th className="px-3 py-2">Fare</th>
              <th className="px-3 py-2">Bookings</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {flights.map((flight) => (
              <tr key={flight.id} className="table-row">
                <td className="px-3 py-2 font-mono text-[11px] text-goldsoft">{flight.flightNumber}</td>
                <td className="px-3 py-2">{flight.route.origin.iata} → {flight.route.destination.iata}</td>
                <td className="px-3 py-2 text-sand/60">{flightDateTime(flight.departureAt)}</td>
                <td className="px-3 py-2 text-sand/60">{flight.fares[0]?.price ?? "—"}</td>
                <td className="px-3 py-2 text-sand/60">{flight._count.bookings}</td>
                <td className="px-3 py-2">
                  <select
                    className="rounded-md border border-white/10 bg-night px-2 py-1 text-[11px]"
                    value={flight.status}
                    onChange={(event) => updateFlight(flight.id, { status: event.target.value })}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2 text-right">
                  <button onClick={() => deleteFlight(flight.id)} className="text-sand/30 transition hover:text-rose-300" title="Delete flight">
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
