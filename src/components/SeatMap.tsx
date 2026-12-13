"use client";

import { useMemo } from "react";
import { money } from "@/lib/format";

export type Seat = {
  id: number;
  number: string;
  row: number;
  letter: string;
  cabin: string;
  position: string;
  isExit: boolean;
  extraFee: number;
  status: string;
};

export default function SeatMap({
  seats,
  cabin,
  selectedIds,
  onToggle,
  activePassenger,
  passengerCount,
}: {
  seats: Seat[];
  cabin: string;
  selectedIds: number[];
  onToggle: (seat: Seat) => void;
  activePassenger: number;
  passengerCount: number;
}) {
  const cabinSeats = useMemo(() => seats.filter((seat) => seat.cabin === cabin), [seats, cabin]);
  const rows = useMemo(() => {
    const map = new Map<number, Seat[]>();
    for (const seat of cabinSeats) {
      const list = map.get(seat.row) ?? [];
      list.push(seat);
      map.set(seat.row, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [cabinSeats]);

  const letters = cabin === "BUSINESS" ? ["A", "C", "D", "F"] : ["A", "B", "C", "D", "E", "F"];
  const aisleAfter = cabin === "BUSINESS" ? "C" : "C";

  return (
    <div className="thin-scroll max-h-[430px] overflow-y-auto rounded-2xl border border-white/10 bg-ink/50 p-3">
      <div className="mb-2 flex items-center justify-between px-1 text-[10px] uppercase tracking-[0.2em] text-sand/35">
        <span>{cabin === "BUSINESS" ? "Business cabin" : "Economy cabin"}</span>
        <span>{selectedIds.length}/{passengerCount} seats chosen</span>
      </div>

      <div className="mb-2 flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest text-sand/30">
        <span>Front</span>
        <span className="h-px w-10 bg-white/10" />
        <span>Nose</span>
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-1 pl-8 text-[10px] text-sand/25">
          {letters.map((letter) => (
            <span key={letter} className={`w-7 text-center ${letter === aisleAfter ? "mr-4" : ""}`}>{letter}</span>
          ))}
        </div>

        {rows.map(([rowNumber, rowSeats]) => (
          <div key={rowNumber} className="flex items-center gap-1">
            <span className="w-7 text-right text-[10px] text-sand/25">{rowNumber}</span>
            {letters.map((letter) => {
              const seat = rowSeats.find((item) => item.letter === letter);
              if (!seat) return <span key={letter} className="w-7" />;
              const selected = selectedIds.includes(seat.id);
              const unavailable = seat.status !== "AVAILABLE";
              const extra = seat.extraFee > 0;
              return (
                <button
                  key={seat.id}
                  type="button"
                  disabled={unavailable}
                  onClick={() => onToggle(seat)}
                  title={
                    unavailable
                      ? `${seat.number} is taken`
                      : `${seat.number} · ${seat.position.toLowerCase()}${seat.isExit ? " · exit row" : ""}${extra ? ` · ${money(seat.extraFee)}` : " · free"}`
                  }
                  className={[
                    "h-7 w-7 rounded-md border text-[9px] font-medium transition",
                    letter === aisleAfter ? "mr-4" : "",
                    selected
                      ? "border-gold bg-gold text-ink"
                      : unavailable
                        ? "cursor-not-allowed border-white/5 bg-white/[0.03] text-sand/15"
                        : extra
                          ? "border-teal/40 bg-teal/10 text-teal hover:border-teal"
                          : "border-white/15 bg-white/[0.06] text-sand/60 hover:border-gold/60 hover:text-goldsoft",
                  ].join(" ")}
                >
                  {seat.number}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-white/5 pt-2 text-[10px] text-sand/40">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-white/20 bg-white/10" /> available</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-teal/40 bg-teal/20" /> extra leg room</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-gold" /> your pick</span>
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-white/[0.04]" /> taken</span>
      </div>

      <p className="mt-2 px-1 text-[10px] text-sand/30">
        Selecting for passenger {activePassenger + 1}. Exit rows cost {money(450)}, front rows {money(250)}.
      </p>
    </div>
  );
}
