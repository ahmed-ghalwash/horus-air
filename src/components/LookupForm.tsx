"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

export default function LookupForm({
  action,
  title = "Find your booking",
  hint,
  defaultPnr = "",
}: {
  action: "manage" | "checkin";
  title?: string;
  hint?: string;
  defaultPnr?: string;
}) {
  const router = useRouter();
  const [pnr, setPnr] = useState(defaultPnr);
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pnr.trim().length < 4) {
      setError("Enter the six-character booking reference.");
      return;
    }
    if (lastName.trim().length < 2) {
      setError("Enter the family name on the booking.");
      return;
    }
    router.push(`/${action}/${pnr.trim().toUpperCase()}?name=${encodeURIComponent(lastName.trim())}`);
  }

  return (
    <form onSubmit={submit} className="card space-y-3 p-5">
      <div>
        <p className="text-sm font-semibold">{title}</p>
        {hint && <p className="mt-1 text-xs text-sand/50">{hint}</p>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="lookup-pnr">Booking reference</label>
          <input id="lookup-pnr" className="input font-mono uppercase tracking-[0.2em]" value={pnr} onChange={(e) => setPnr(e.target.value.toUpperCase())} placeholder="HRDEMO" maxLength={8} />
        </div>
        <div>
          <label className="label" htmlFor="lookup-name">Family name</label>
          <input id="lookup-name" className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Traveller" />
        </div>
      </div>
      {error && <p className="text-xs text-rose-300">{error}</p>}
      <button type="submit" className="btn-gold w-full sm:w-auto"><Search size={14} /> Find booking</button>
      <p className="text-[11px] text-sand/35">Demo: reference HRDEMO with family name Traveller.</p>
    </form>
  );
}
