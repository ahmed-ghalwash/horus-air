import { redirect } from "next/navigation";
import AdminNav from "@/components/admin/AdminNav";
import FlightManager from "@/components/admin/FlightManager";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminFlightsPage() {
  if (!(await isAdmin())) redirect("/admin/login");

  const [flights, routes, aircraft] = await Promise.all([
    prisma.flight.findMany({
      orderBy: { departureAt: "asc" },
      take: 60,
      include: {
        route: { include: { origin: true, destination: true } },
        aircraft: true,
        fares: { orderBy: { price: "asc" } },
        _count: { select: { bookings: true } },
      },
    }),
    prisma.route.findMany({ include: { origin: true, destination: true }, orderBy: { id: "asc" } }),
    prisma.aircraft.findMany({ orderBy: { id: "asc" } }),
  ]);

  return (
    <div className="space-y-4">
      <AdminNav />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Flights</h1>
        <p className="text-xs text-sand/45">Create departures, change status, or remove flights that have no bookings.</p>
      </div>
      <FlightManager
        flights={flights.map((flight) => ({
          id: flight.id,
          flightNumber: flight.flightNumber,
          departureAt: flight.departureAt.toISOString(),
          status: flight.status,
          delayMin: flight.delayMin,
          gate: flight.gate,
          route: flight.route,
          aircraft: flight.aircraft,
          fares: flight.fares.map((fare) => ({ brand: fare.brand, price: fare.price })),
          _count: flight._count,
        }))}
        routes={routes.map((route) => ({ id: route.id, label: `${route.origin.city} → ${route.destination.city}` }))}
        aircraft={aircraft.map((item) => ({ id: item.id, label: `${item.manufacturer} ${item.model} (${item.registration})` }))}
      />
    </div>
  );
}
