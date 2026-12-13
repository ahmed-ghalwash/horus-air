import { NextResponse } from "next/server";
import { getFlightWithSeats } from "@/lib/flights";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getFlightWithSeats(Number(id));
  if (!data) return NextResponse.json({ error: "Flight not found" }, { status: 404 });
  return NextResponse.json(data);
}
