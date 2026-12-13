const STYLES: Record<string, string> = {
  SCHEDULED: "border-teal/30 bg-teal/10 text-teal",
  BOARDING: "border-gold/40 bg-gold/15 text-goldsoft",
  DELAYED: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  DEPARTED: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  ARRIVED: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  CANCELLED: "border-rose-400/30 bg-rose-400/10 text-rose-300",
  CONFIRMED: "border-teal/30 bg-teal/10 text-teal",
};

export default function StatusPill({ status, delayMin }: { status: string; delayMin?: number }) {
  const style = STYLES[status] ?? "border-white/15 bg-white/5 text-sand/70";
  const label = status.charAt(0) + status.slice(1).toLowerCase();
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${style}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
      {delayMin ? ` +${delayMin}m` : ""}
    </span>
  );
}
