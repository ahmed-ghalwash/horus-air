"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export default function AdminLogout() {
  const router = useRouter();
  return (
    <button
      onClick={async () => {
        await fetch("/api/admin/logout", { method: "POST" });
        router.push("/admin/login");
        router.refresh();
      }}
      className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-sand/60 hover:text-sand"
    >
      <LogOut size={13} /> Sign out
    </button>
  );
}
