"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";

export default function StatusSearch() {
  const router = useRouter();
  const [value, setValue] = useState("");

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) router.push(`/status/${value.trim().toUpperCase()}`);
      }}
      className="card flex flex-col gap-2 p-4 sm:flex-row"
    >
      <input
        className="input font-mono uppercase tracking-[0.2em]"
        placeholder="Flight number, e.g. HR1002"
        value={value}
        onChange={(event) => setValue(event.target.value.toUpperCase())}
      />
      <button type="submit" className="btn-gold shrink-0"><Search size={14} /> Track flight</button>
    </form>
  );
}
