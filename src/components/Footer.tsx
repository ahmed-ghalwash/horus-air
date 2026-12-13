import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-white/5 bg-ink/60">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="text-sm font-semibold tracking-tight">Horus Air</p>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-sand/50">
            A portfolio airline booking platform: Next.js, Prisma and SQLite, with real seat maps, pricing rules and a
            database-grounded assistant.
          </p>
        </div>
        <div className="text-xs text-sand/50">
          <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-sand/40">Travel</p>
          <ul className="space-y-2">
            <li><Link href="/search" className="hover:text-goldsoft">Search flights</Link></li>
            <li><Link href="/manage" className="hover:text-goldsoft">Manage booking</Link></li>
            <li><Link href="/checkin" className="hover:text-goldsoft">Online check-in</Link></li>
            <li><Link href="/status" className="hover:text-goldsoft">Flight status</Link></li>
          </ul>
        </div>
        <div className="text-xs text-sand/50">
          <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-sand/40">Account</p>
          <ul className="space-y-2">
            <li><Link href="/account" className="hover:text-goldsoft">Loyalty & bookings</Link></li>
            <li><Link href="/admin" className="hover:text-goldsoft">Operations console</Link></li>
            <li><a href="/api/flights/search?from=CAI&to=JED" className="hover:text-goldsoft">Public API</a></li>
          </ul>
        </div>
        <div className="text-xs text-sand/50">
          <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-sand/40">Demo data</p>
          <p>Booking reference <span className="text-goldsoft">HRDEMO</span> with family name <span className="text-goldsoft">Traveller</span> opens a real booking.</p>
          <p className="mt-2">Demo account: demo@horusair.example / Demo123!</p>
        </div>
      </div>
      <div className="border-t border-white/5 py-4 text-center text-[11px] text-sand/30">
        Horus Air is a demonstration project. No real flights, payments or personal data.
      </div>
    </footer>
  );
}
