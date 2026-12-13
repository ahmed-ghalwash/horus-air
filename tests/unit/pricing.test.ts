import { describe, expect, it } from "vitest";
import {
  AIRPORT_TAX_PER_PASSENGER,
  PASSENGER_MULTIPLIER,
  SERVICE_FEE,
  TAX_RATE,
  milesFor,
  priceBooking,
  refundFor,
  tierFor,
} from "@/lib/pricing";

describe("priceBooking", () => {
  it("charges adults the full fare plus tax and airport fee", () => {
    const result = priceBooking({ basePricePerAdult: 2000, passengers: ["ADULT"] });
    const expectedTax = Math.round(2000 * TAX_RATE) + AIRPORT_TAX_PER_PASSENGER;
    expect(result.fareTotal).toBe(2000);
    expect(result.taxes).toBe(expectedTax);
    expect(result.serviceFee).toBe(SERVICE_FEE);
    expect(result.totalAmount).toBe(2000 + expectedTax + SERVICE_FEE);
  });

  it("discounts children to 75% and infants to 10% with no airport fee", () => {
    const result = priceBooking({ basePricePerAdult: 1000, passengers: ["ADULT", "CHILD", "INFANT"] });
    expect(result.perPassenger[0].fare).toBe(1000);
    expect(result.perPassenger[1].fare).toBe(750);
    expect(result.perPassenger[2].fare).toBe(100);
    expect(result.perPassenger[2].tax).toBe(Math.round(100 * TAX_RATE));
    expect(PASSENGER_MULTIPLIER.INFANT).toBe(0.1);
  });

  it("adds seat fees on top of the fare and taxes", () => {
    const result = priceBooking({ basePricePerAdult: 1000, passengers: ["ADULT", "ADULT"], seatFees: [450, 0] });
    expect(result.seatFees).toBe(450);
    expect(result.totalAmount).toBe(result.fareTotal + result.taxes + 450 + SERVICE_FEE);
  });

  it("is deterministic for the same input", () => {
    const input = { basePricePerAdult: 3450, passengers: ["ADULT", "CHILD"] as const };
    expect(priceBooking({ ...input, passengers: [...input.passengers] })).toEqual(
      priceBooking({ ...input, passengers: [...input.passengers] }),
    );
  });
});

describe("refundFor", () => {
  const base = { totalAmount: 5000, taxes: 900, serviceFee: 75, hoursToDeparture: 72 };

  it("refunds business in full before departure", () => {
    expect(refundFor({ ...base, brand: "BUSINESS" }).refund).toBe(5000);
  });

  it("refunds economy flex minus the 250 fee", () => {
    const { refund } = refundFor({ ...base, brand: "ECONOMY_FLEX" });
    expect(refund).toBe(5000 - 900 - 75 - 250 + 900);
  });

  it("returns only taxes minus the admin fee on economy light", () => {
    expect(refundFor({ ...base, brand: "ECONOMY_LIGHT" }).refund).toBe(400);
  });

  it("refuses everything inside 24 hours except business", () => {
    expect(refundFor({ ...base, brand: "ECONOMY_LIGHT", hoursToDeparture: 10 }).refund).toBe(0);
    expect(refundFor({ ...base, brand: "ECONOMY_FLEX", hoursToDeparture: 10 }).refund).toBe(0);
    expect(refundFor({ ...base, brand: "BUSINESS", hoursToDeparture: 10 }).refund).toBe(5000);
  });

  it("refuses everything after departure", () => {
    expect(refundFor({ ...base, brand: "BUSINESS", hoursToDeparture: 0 }).refund).toBe(0);
  });

  it("never returns a negative refund", () => {
    const { refund } = refundFor({ brand: "ECONOMY_LIGHT", totalAmount: 300, taxes: 100, serviceFee: 75, hoursToDeparture: 48 });
    expect(refund).toBe(0);
  });
});

describe("loyalty", () => {
  it("maps miles to the right tier", () => {
    expect(tierFor(0).name).toBe("BLUE");
    expect(tierFor(14_999).name).toBe("BLUE");
    expect(tierFor(15_000).name).toBe("SILVER");
    expect(tierFor(40_000).name).toBe("GOLD");
  });

  it("applies the tier multiplier to earned miles", () => {
    expect(milesFor(10_000, 0)).toBe(1000);
    expect(milesFor(10_000, 15_000)).toBe(1250);
    expect(milesFor(10_000, 40_000)).toBe(1500);
  });
});
