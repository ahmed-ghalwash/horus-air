"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck } from "lucide-react";

export default function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@horusair.example");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "Sign-in failed.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="card mx-auto w-full max-w-sm space-y-3 p-6">
      <div className="mb-1 flex items-center gap-2">
        <ShieldCheck size={18} className="text-gold" />
        <p className="text-sm font-semibold">Operations console</p>
      </div>
      <div>
        <label className="label" htmlFor="admin-email">Email</label>
        <input id="admin-email" className="input" value={email} onChange={(event) => setEmail(event.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="admin-password">Password</label>
        <input id="admin-password" className="input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="From .env (ADMIN_PASSWORD)" />
      </div>
      {error && <p className="text-xs text-rose-300">{error}</p>}
      <button type="submit" disabled={busy} className="btn-gold w-full">
        {busy ? <Loader2 size={15} className="animate-spin" /> : null} Sign in
      </button>
      <p className="text-center text-[11px] text-sand/35">Credentials come from ADMIN_EMAIL and ADMIN_PASSWORD in .env</p>
    </form>
  );
}
