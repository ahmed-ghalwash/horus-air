"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button onClick={() => window.print()} className="btn-soft !py-2 text-xs">
      <Printer size={13} /> Print
    </button>
  );
}
