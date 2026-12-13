import { NextResponse } from "next/server";
import { fareCalendar } from "@/lib/flights";
import { isoDateCairo } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const date = url.searchParams.get("date") || isoDateCairo();
  if (!from || !to) return NextResponse.json({ error: "from and to are required" }, { status: 400 });
  const days = await fareCalendar(from, to, date, 3);
  return NextResponse.json({ from, to, date, days });
}
