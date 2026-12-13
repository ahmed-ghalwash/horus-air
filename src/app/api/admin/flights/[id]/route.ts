import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const status = body?.status ? String(body.status) : undefined;
  const delayMin = body?.delayMin !== undefined ? Number(body.delayMin) : undefined;
  const gate = body?.gate !== undefined ? String(body.gate) : undefined;

  const flight = await prisma.flight.update({
    where: { id: Number(id) },
    data: {
      ...(status ? { status } : {}),
      ...(delayMin !== undefined ? { delayMin } : {}),
      ...(gate !== undefined ? { gate } : {}),
    },
  });

  if (status) {
    await prisma.flightStatusEvent.create({
      data: { flightId: flight.id, status, note: delayMin ? `Delayed ${delayMin} minutes` : null },
    });
  }
  return NextResponse.json({ flight });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Not authorised." }, { status: 401 });
  const { id } = await params;
  const bookings = await prisma.booking.count({ where: { flightId: Number(id) } });
  if (bookings > 0) {
    return NextResponse.json(
      { error: `This flight has ${bookings} booking(s). Cancel the flight instead of deleting it.` },
      { status: 409 },
    );
  }
  await prisma.flight.delete({ where: { id: Number(id) } });
  return NextResponse.json({ ok: true });
}
