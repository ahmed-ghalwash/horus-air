import { describe, expect, it } from "vitest";
import { PNR_ALPHABET, boardingGroup, makePnr, makeTicketNumber } from "@/lib/pnr";
import { luhnValid, simulateCharge } from "@/lib/payments";
import { seatLayout } from "@/lib/seats";
import { addDaysIso } from "@/lib/format";

describe("booking references", () => {
  it("generates a six character reference without ambiguous characters", () => {
    const pnr = makePnr();
    expect(pnr).toHaveLength(6);
    for (const character of pnr) expect(PNR_ALPHABET).toContain(character);
    expect(pnr).not.toMatch(/[01OI]/);
  });

  it("is deterministic when a seeded random source is supplied", () => {
    const seeded = () => 0.42;
    expect(makePnr(6, seeded)).toBe(makePnr(6, seeded));
  });

  it("formats ticket numbers with six digits", () => {
    expect(makeTicketNumber(7)).toBe("HRT-000007");
  });

  it("assigns boarding groups by cabin and row", () => {
    expect(boardingGroup(2, "BUSINESS")).toBe("Group 1");
    expect(boardingGroup(4, "ECONOMY")).toBe("Group 2");
    expect(boardingGroup(10, "ECONOMY")).toBe("Group 3");
    expect(boardingGroup(22, "ECONOMY")).toBe("Group 4");
  });
});

describe("payment gateway", () => {
  it("accepts a valid test card", () => {
    expect(luhnValid("4242424242424242")).toBe(true);
    expect(simulateCharge("4242 4242 4242 4242").ok).toBe(true);
  });

  it("rejects a card that fails the Luhn check", () => {
    expect(luhnValid("4242424242424241")).toBe(false);
    expect(simulateCharge("4242424242424241").ok).toBe(false);
  });

  it("declines cards ending in 0000 on purpose", () => {
    const result = simulateCharge("4242424242420000");
    expect(result.ok).toBe(false);
  });
});

describe("seat layout", () => {
  const seats = seatLayout(3, 1);

  it("puts the business cabin in front with four abreast", () => {
    const business = seats.filter((seat) => seat.cabin === "BUSINESS");
    expect(business).toHaveLength(4);
    expect(business.every((seat) => seat.row === 1)).toBe(true);
  });

  it("creates six seats per economy row and prices exit rows higher", () => {
    expect(seats.filter((seat) => seat.cabin === "ECONOMY")).toHaveLength(18);
    expect(seats.find((seat) => seat.number === "2A")?.extraFee).toBe(450);
    expect(seats.find((seat) => seat.number === "3A")?.extraFee).toBe(450);
    expect(seats.find((seat) => seat.number === "4A")?.extraFee).toBe(250);
  });

  it("marks window, middle and aisle positions", () => {
    expect(seats.find((seat) => seat.number === "3A")?.position).toBe("WINDOW");
    expect(seats.find((seat) => seat.number === "3B")?.position).toBe("MIDDLE");
    expect(seats.find((seat) => seat.number === "3C")?.position).toBe("AISLE");
  });
});

describe("date helpers", () => {
  it("moves forward by whole days", () => {
    expect(addDaysIso("2026-12-30", 3)).toBe("2027-01-02");
  });
});
