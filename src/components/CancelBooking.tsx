"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, XCircle } from "lucide-react";
import { money } from "@/lib/format";

export default function CancelBooking({
  pnr,
  lastName,
  refundPreview,
  reason,
}: {
  pnr: string;
  lastName: string;
  refundPreview: number;
  reason: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/bookings/${pnr}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lastName }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "The booking could not be cancelled.");
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      {!open ? (
        <button onClick={() => setOpen(true)} className="btn-ghost !py-2 text-xs text-rose-200 hover:border-rose-400/40">
          <XCircle size={13} /> Cancel booking
        </button>
      ) : (
        <div className="rounded-xl border border-rose-400/30 bg-rose-400/5 p-3 text-xs">
          <p className="text-rose-100">
            Cancelling refunds <span className="font-semibold">{money(refundPreview)}</span>. {reason}
          </p>
          {error && <p className="mt-2 text-rose-300">{error}</p>}
          <div className="mt-2 flex gap-2">
            <button onClick={cancel} disabled={busy} className="btn !bg-rose-500/80 !px-3 !py-1.5 text-xs text-white">
              {busy ? <Loader2 size={12} className="animate-spin" /> : null} Confirm cancellation
            </button>
            <button onClick={() => setOpen(false)} className="btn-soft !px-3 !py-1.5 text-xs">Keep booking</button>
          </div>
        </div>
      )}
    </div>
  );
}
