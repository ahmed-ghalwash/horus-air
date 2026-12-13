import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, setSession, makeLoyaltyNumber } from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");

  if (name.length < 2) return NextResponse.json({ error: "Enter your full name." }, { status: 400 });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      loyaltyNumber: makeLoyaltyNumber(Date.now() + Math.floor(Math.random() * 999)),
    },
  });
  await setSession({ id: user.id, email: user.email, name: user.name });
  return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, loyaltyNumber: user.loyaltyNumber } });
}
