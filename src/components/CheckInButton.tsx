"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, TicketCheck } from "lucide-react";

export default function CheckInButton({ pnr, lastName }: { pnr: string; lastName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkIn() {
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/checkin/${pnr}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lastName }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Check-in failed.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <button onClick={checkIn} disabled={busy} className="btn-gold !py-2 text-xs">
        {busy ? <Loader2 size={13} className="animate-spin" /> : <TicketCheck size={13} />}
        {busy ? "Checking in…" : "Check in now"}
      </button>
      {error && <p className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}
