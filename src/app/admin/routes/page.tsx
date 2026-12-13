import { redirect } from "next/navigation";
import AdminNav from "@/components/admin/AdminNav";
import RouteManager from "@/components/admin/RouteManager";
import { isAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminRoutesPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const [routes, airports] = await Promise.all([
    prisma.route.findMany({ include: { origin: true, destination: true }, orderBy: { id: "asc" } }),
    prisma.airport.findMany({ orderBy: { city: "asc" } }),
  ]);

  return (
    <div className="space-y-4">
      <AdminNav />
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Routes</h1>
        <p className="text-xs text-sand/45">Add city pairs to the network. Flights can only be scheduled on existing routes.</p>
      </div>
      <RouteManager
        routes={routes.map((route) => ({
          id: route.id,
          distanceKm: route.distanceKm,
          durationMin: route.durationMin,
          popular: route.popular,
          origin: { id: route.origin.id, iata: route.origin.iata, city: route.origin.city },
          destination: { id: route.destination.id, iata: route.destination.iata, city: route.destination.city },
        }))}
        airports={airports.map((airport) => ({ id: airport.id, iata: airport.iata, city: airport.city }))}
      />
    </div>
  );
}
