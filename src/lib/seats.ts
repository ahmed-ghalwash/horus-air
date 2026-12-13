import { prisma } from "./db";

export type SeatRow = {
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

const BUSINESS_LETTERS = [
  { letter: "A", position: "WINDOW" },
  { letter: "C", position: "AISLE" },
  { letter: "D", position: "AISLE" },
  { letter: "F", position: "WINDOW" },
];

const ECONOMY_LETTERS = [
  { letter: "A", position: "WINDOW" },
  { letter: "B", position: "MIDDLE" },
  { letter: "C", position: "AISLE" },
  { letter: "D", position: "AISLE" },
  { letter: "E", position: "MIDDLE" },
  { letter: "F", position: "WINDOW" },
];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seatLayout(economyRows: number, businessRows: number) {
  const seats: Omit<SeatRow, "id">[] = [];
  for (let row = 1; row <= businessRows; row++) {
    for (const l of BUSINESS_LETTERS) {
      seats.push({
        number: `${row}${l.letter}`,
        row,
        letter: l.letter,
        cabin: "BUSINESS",
        position: l.position,
        isExit: false,
        extraFee: 0,
        status: "AVAILABLE",
      });
    }
  }
  const firstEconomyRow = businessRows + 1;
  for (let i = 0; i < economyRows; i++) {
    const row = firstEconomyRow + i;
    const isExit = i === 0 || i === 1;
    const isFront = i === 2 || i === 3;
    for (const l of ECONOMY_LETTERS) {
      seats.push({
        number: `${row}${l.letter}`,
        row,
        letter: l.letter,
        cabin: "ECONOMY",
        position: l.position,
        isExit,
        extraFee: isExit ? 450 : isFront ? 250 : 0,
        status: "AVAILABLE",
      });
    }
  }
  return seats;
}

/**
 * Seats for a flight are materialised on first use and then persist, so
 * occupancy is real state rather than a fresh random draw on every request.
 */
export async function ensureSeats(flightId: number): Promise<SeatRow[]> {
  const existing = await prisma.seat.findMany({
    where: { flightId },
    orderBy: [{ row: "asc" }, { letter: "asc" }],
  });
  if (existing.length > 0) return existing as SeatRow[];

  const flight = await prisma.flight.findUnique({ where: { id: flightId }, include: { aircraft: true } });
  if (!flight) throw new Error("Flight not found");

  const layout = seatLayout(flight.aircraft.economyRows, flight.aircraft.businessRows);
  const rand = mulberry32(flight.id * 7919 + 13);

  const rows = layout.map((seat) => {
    const roll = rand();
    let status = "AVAILABLE";
    if (seat.cabin === "BUSINESS") {
      if (roll < 0.18) status = "OCCUPIED";
    } else if (roll < 0.24) {
      status = "OCCUPIED";
    } else if (roll > 0.985) {
      status = "BLOCKED";
    }
    return { ...seat, flightId, status };
  });

  for (let i = 0; i < rows.length; i += 200) {
    await prisma.seat.createMany({ data: rows.slice(i, i + 200) });
  }
  return (await prisma.seat.findMany({
    where: { flightId },
    orderBy: [{ row: "asc" }, { letter: "asc" }],
  })) as SeatRow[];
}
