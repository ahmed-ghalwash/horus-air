import LookupForm from "@/components/LookupForm";
import { ShieldCheck } from "lucide-react";

export const metadata = { title: "Manage booking · Horus Air" };

export default function ManagePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <p className="eyebrow">Manage booking</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Your trip, in your hands</h1>
        <p className="mt-2 text-sm text-sand/50">
          Look up a booking with its reference and family name to review passengers, change seats, cancel, or check in.
        </p>
      </div>
      <LookupForm action="manage" hint="The reference is six characters and appears on your confirmation." />
      <p className="flex items-start gap-2 text-[11px] text-sand/35">
        <ShieldCheck size={13} className="mt-0.5 text-teal" />
        For privacy the family name must match the booking. Nothing is shown before both values match.
      </p>
    </div>
  );
}
