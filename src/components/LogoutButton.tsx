"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useTransition } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <button
      onClick={() =>
        start(async () => {
          await fetch("/api/auth/logout", { method: "POST" });
          router.refresh();
          router.push("/");
        })
      }
      disabled={pending}
      className="rounded-xl border border-white/10 p-2 text-sand/60 transition hover:text-sand disabled:opacity-40"
      title="Sign out"
    >
      <LogOut size={16} />
    </button>
  );
}
