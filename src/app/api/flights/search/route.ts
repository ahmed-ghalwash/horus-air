import { NextResponse } from "next/server";
import { searchFlights } from "@/lib/flights";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rows = await searchFlights({
    from: url.searchParams.get("from") ?? undefined,
    to: url.searchParams.get("to") ?? undefined,
    date: url.searchParams.get("date") ?? undefined,
    passengers: Number(url.searchParams.get("passengers") ?? 1),
    brand: url.searchParams.get("brand") ?? undefined,
    sort: (url.searchParams.get("sort") as "price" | "departure" | "duration") ?? "price",
  });
  return NextResponse.json({ count: rows.length, flights: rows });
}
