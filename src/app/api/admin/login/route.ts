import { NextResponse } from "next/server";
import { checkAdminCredentials, setAdminSession } from "@/lib/auth";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "");
  const password = String(body?.password ?? "");
  if (!checkAdminCredentials(email, password)) {
    return NextResponse.json({ error: "Invalid administrator credentials." }, { status: 401 });
  }
  await setAdminSession(email);
  return NextResponse.json({ ok: true });
}
