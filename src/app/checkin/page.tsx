import LookupForm from "@/components/LookupForm";

export const metadata = { title: "Online check-in · Horus Air" };

export default function CheckInPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div>
        <p className="eyebrow">Online check-in</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Skip the queue</h1>
        <p className="mt-2 text-sm text-sand/50">
          Check-in opens 24 hours before departure and closes one hour before. You get a boarding pass with a QR code for
          every passenger.
        </p>
      </div>
      <LookupForm action="checkin" hint="Use the booking reference and the family name on the booking." />
    </div>
  );
}
