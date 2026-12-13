import { NextResponse } from "next/server";
import { answer } from "@/lib/assistant";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const message = String(body?.message ?? "").slice(0, 500);
  const sessionId = String(body?.sessionId ?? "anon").slice(0, 64);
  if (!message.trim()) return NextResponse.json({ error: "Say something and I will help." }, { status: 400 });

  const reply = await answer(message);
  // Kept so the admin console can review what travellers actually ask.
  await prisma.chatMessage.createMany({
    data: [
      { sessionId, role: "user", content: message },
      { sessionId, role: "assistant", content: reply.text },
    ],
  });
  return NextResponse.json(reply);
}
