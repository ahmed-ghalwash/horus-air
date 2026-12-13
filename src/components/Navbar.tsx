import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Plane, UserRound, LogOut } from "lucide-react";

const links = [
  { href: "/search", label: "Book a flight" },
  { href: "/manage", label: "Manage booking" },
  { href: "/checkin", label: "Check-in" },
  { href: "/status", label: "Flight status" },
];

export default async function Navbar() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/80 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-b from-goldsoft to-gold text-ink shadow-glow">
            <Plane size={20} strokeWidth={2.4} />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-semibold tracking-tight">Horus Air</span>
            <span className="block text-[10px] uppercase tracking-[0.24em] text-sand/40">Egypt · since 2026</span>
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm text-sand/70 transition hover:bg-white/5 hover:text-sand"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Link href="/admin" className="hidden rounded-lg px-3 py-2 text-xs uppercase tracking-widest text-sand/40 transition hover:text-gold sm:block">
            Admin
          </Link>
          {user ? (
            <>
              <Link href="/account" className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm hover:border-gold/40">
                <UserRound size={16} className="text-gold" />
                <span className="max-w-[9rem] truncate">{user.name.split(" ")[0]}</span>
                <span className="chip hidden sm:inline-flex">{user.miles.toLocaleString()} mi</span>
              </Link>
              <form action="/api/auth/logout" method="post">
                <button formAction="/api/auth/logout" className="rounded-xl border border-white/10 p-2 text-sand/60 hover:text-sand" title="Sign out">
                  <LogOut size={16} />
                </button>
              </form>
            </>
          ) : (
            <Link href="/account" className="btn-ghost !px-4 !py-2 text-sm">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
