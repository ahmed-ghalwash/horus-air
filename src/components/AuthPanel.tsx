"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogIn, UserPlus } from "lucide-react";

export default function AuthPanel() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await response.json();
    setBusy(false);
    if (!response.ok) {
      setError(data.error ?? "That did not work.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="card mx-auto w-full max-w-md p-6">
      <div className="mb-4 flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1 text-xs">
        {(["login", "register"] as const).map((option) => (
          <button
            key={option}
            onClick={() => setMode(option)}
            className={`flex-1 rounded-lg px-3 py-2 transition ${mode === option ? "bg-gold text-ink" : "text-sand/60"}`}
          >
            {option === "login" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="space-y-3">
        {mode === "register" && (
          <div>
            <label className="label" htmlFor="auth-name">Full name</label>
            <input id="auth-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ahmed Ghalwash" />
          </div>
        )}
        <div>
          <label className="label" htmlFor="auth-email">Email</label>
          <input id="auth-email" className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
        </div>
        <div>
          <label className="label" htmlFor="auth-password">Password</label>
          <input id="auth-password" className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="At least 8 characters" />
        </div>
        {error && <p className="text-xs text-rose-300">{error}</p>}
        <button type="submit" disabled={busy} className="btn-gold w-full">
          {busy ? <Loader2 size={15} className="animate-spin" /> : mode === "login" ? <LogIn size={15} /> : <UserPlus size={15} />}
          {mode === "login" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="mt-4 text-center text-[11px] text-sand/35">
        Demo account: demo@horusair.example / Demo123! · 1 mile per EGP 10 spent
      </p>
    </div>
  );
}
