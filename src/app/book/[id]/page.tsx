import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Info } from "lucide-react";
import BookingWizard from "@/components/BookingWizard";
import { getFlightWithSeats } from "@/lib/flights";
import { getCurrentUser } from "@/lib/auth";
import { flightDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ passengers?: string; brand?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const data = await getFlightWithSeats(Number(id));
  if (!data) notFound();

  const { flight, seats } = data;
  const passengers = Math.min(9, Math.max(1, Number(query.passengers ?? 1)));
  const brand = flight.fares.some((f) => f.brand === query.brand) ? query.brand! : flight.fares[0].brand;
  const user = await getCurrentUser();
  const departed = new Date(flight.departureAt).getTime() < Date.now();

  return (
    <div className="space-y-5">
      <div>
        <Link href={`/search?from=${flight.route.origin.iata}&to=${flight.route.destination.iata}`} className="inline-flex items-center gap-1 text-xs text-sand/40 hover:text-goldsoft">
          <ArrowLeft size={12} /> Back to results
        </Link>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          {flight.route.origin.city} <span className="text-sand/30">→</span> {flight.route.destination.city}
        </h1>
        <p className="text-sm text-sand/50">
          {flightDate(flight.departureAt)} · {flight.flightNumber} · {passengers} passenger{passengers > 1 ? "s" : ""}
        </p>
      </div>

      {departed || flight.status === "CANCELLED" ? (
        <div className="card flex items-start gap-3 p-6 text-sm text-sand/70">
          <Info size={16} className="mt-0.5 text-gold" />
          <p>
            This flight is no longer open for booking.{" "}
            <Link href="/search" className="text-goldsoft underline">Search other departures</Link>.
          </p>
        </div>
      ) : (
        <BookingWizard
          flight={{
            id: flight.id,
            flightNumber: flight.flightNumber,
            departureAt: flight.departureAt.toISOString(),
            arrivalAt: flight.arrivalAt.toISOString(),
            durationMin: flight.route.durationMin,
            origin: flight.route.origin,
            destination: flight.route.destination,
            aircraft: `${flight.aircraft.manufacturer} ${flight.aircraft.model}`,
            gate: flight.gate,
            terminal: flight.terminal,
            fares: flight.fares.map((f) => ({
              brand: f.brand,
              price: f.price,
              seatsLeft: f.seatsLeft,
              checkedBagKg: f.checkedBagKg,
              cabinBagKg: f.cabinBagKg,
              refundable: f.refundable,
              changeFee: f.changeFee,
            })),
          }}
          seats={seats}
          defaults={{ passengers, brand }}
          signedIn={Boolean(user)}
          contact={{ email: user?.email ?? "", phone: "" }}
        />
      )}
    </div>
  );
}
