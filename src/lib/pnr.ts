/** Booking reference (PNR) helpers. Ambiguous characters (0/O, 1/I) are excluded. */
export const PNR_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makePnr(length = 6, random: () => number = Math.random) {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += PNR_ALPHABET[Math.floor(random() * PNR_ALPHABET.length)];
  }
  return out;
}

export async function uniquePnr(exists: (pnr: string) => Promise<boolean>, length = 6) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const candidate = makePnr(length);
    if (!(await exists(candidate))) return candidate;
  }
  throw new Error("Could not allocate a unique booking reference");
}

export function makeTicketNumber(sequence: number) {
  return `HRT-${String(sequence).padStart(6, "0")}`;
}

export function boardingGroup(row: number, cabin: string) {
  if (cabin === "BUSINESS") return "Group 1";
  if (row <= 6) return "Group 2";
  if (row <= 14) return "Group 3";
  return "Group 4";
}
