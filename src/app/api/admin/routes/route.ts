import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const routes = await prisma.route.findMany({ include: { origin: true, destination: true }, orderBy: { id: "asc" } });
  return NextResponse.json({ routes });
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const originId = Number(body?.originId);
  const destinationId = Number(body?.destinationId);
  const distanceKm = Number(body?.distanceKm);
  const durationMin = Number(body?.durationMin);

  if (!originId || !destinationId || originId === destinationId) {
    return NextResponse.json({ error: "Pick two different airports." }, { status: 400 });
  }
  if (!distanceKm || !durationMin) {
    return NextResponse.json({ error: "Distance and duration are required." }, { status: 400 });
  }
  const existing = await prisma.route.findFirst({ where: { originId, destinationId } });
  if (existing) return NextResponse.json({ error: "That route already exists." }, { status: 409 });

  const route = await prisma.route.create({
    data: { originId, destinationId, distanceKm, durationMin, popular: Boolean(body?.popular) },
    include: { origin: true, destination: true },
  });
  return NextResponse.json({ route });
}
