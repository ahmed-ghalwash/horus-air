import Link from "next/link";
import AdminLogout from "./AdminLogout";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/flights", label: "Flights" },
  { href: "/admin/routes", label: "Routes" },
  { href: "/admin/bookings", label: "Bookings" },
];

export default function AdminNav() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
      <nav className="flex flex-wrap gap-1 text-xs">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="rounded-lg px-3 py-1.5 text-sand/60 transition hover:bg-white/5 hover:text-sand">
            {link.label}
          </Link>
        ))}
      </nav>
      <AdminLogout />
    </div>
  );
}
