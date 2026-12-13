export type PassengerType = "ADULT" | "CHILD" | "INFANT";

export const PASSENGER_MULTIPLIER: Record<PassengerType, number> = {
  ADULT: 1,
  CHILD: 0.75,
  INFANT: 0.1,
};

export const TAX_RATE = 0.12;
export const AIRPORT_TAX_PER_PASSENGER = 350;
export const SERVICE_FEE = 75;
export const ADMIN_FEE_NON_REFUNDABLE = 500;

export const BRANDS = {
  ECONOMY_LIGHT: {
    label: "Economy Light",
    tagline: "The lowest fare for travellers with light plans",
    perks: ["15 kg checked bag", "7 kg cabin bag", "Non-refundable", "Change for EGP 900"],
  },
  ECONOMY_FLEX: {
    label: "Economy Flex",
    tagline: "Change your plans without losing the fare",
    perks: ["30 kg checked bag", "10 kg cabin bag", "Refundable", "Change for EGP 250"],
  },
  BUSINESS: {
    label: "Business",
    tagline: "Lie-flat seat, lounge access, priority everything",
    perks: ["40 kg checked bag", "12 kg cabin bag", "Refundable", "Free changes", "Lounge access"],
  },
} as const;

export type BrandKey = keyof typeof BRANDS;

export type PriceBreakdown = {
  fareTotal: number;
  taxes: number;
  seatFees: number;
  serviceFee: number;
  totalAmount: number;
  perPassenger: { type: PassengerType; fare: number; tax: number; seatFee: number }[];
};

/** Pure pricing rules - the single place booking totals are calculated. */
export function priceBooking(input: {
  basePricePerAdult: number;
  passengers: PassengerType[];
  seatFees?: number[];
}): PriceBreakdown {
  const perPassenger = input.passengers.map((type, index) => {
    const fare = Math.round(input.basePricePerAdult * PASSENGER_MULTIPLIER[type]);
    const airportTax = type === "INFANT" ? 0 : AIRPORT_TAX_PER_PASSENGER;
    const tax = Math.round(fare * TAX_RATE) + airportTax;
    return { type, fare, tax, seatFee: input.seatFees?.[index] ?? 0 };
  });

  const fareTotal = perPassenger.reduce((sum, p) => sum + p.fare, 0);
  const taxes = perPassenger.reduce((sum, p) => sum + p.tax, 0);
  const seatFees = perPassenger.reduce((sum, p) => sum + p.seatFee, 0);

  return {
    fareTotal,
    taxes,
    seatFees,
    serviceFee: SERVICE_FEE,
    totalAmount: fareTotal + taxes + seatFees + SERVICE_FEE,
    perPassenger,
  };
}

export type RefundInput = {
  brand: string;
  totalAmount: number;
  taxes: number;
  serviceFee: number;
  hoursToDeparture: number;
};

/**
 * Cancellation rules, in one pure function so the API, the UI and the tests
 * cannot drift apart.
 *  - Business: full refund any time before departure.
 *  - Economy Flex: refund minus the EGP 250 cancellation fee, until 24h before.
 *  - Economy Light: taxes only, minus a EGP 500 admin fee.
 *  - Anything inside 24 hours of departure loses the fare portion.
 */
export function refundFor(input: RefundInput): { refund: number; reason: string } {
  const { brand, totalAmount, taxes, serviceFee, hoursToDeparture } = input;
  const farePortion = Math.max(0, totalAmount - taxes - serviceFee);

  if (hoursToDeparture <= 0) {
    return { refund: 0, reason: "The flight has already departed, so the booking cannot be refunded." };
  }

  if (brand === "BUSINESS") {
    return { refund: totalAmount, reason: "Business fares are fully refundable before departure." };
  }

  if (hoursToDeparture < 24) {
    return {
      refund: 0,
      reason: "Cancellations inside 24 hours of departure are not refundable on this fare.",
    };
  }

  if (brand === "ECONOMY_FLEX") {
    const refund = Math.max(0, farePortion - 250) + taxes;
    return { refund, reason: "Economy Flex is refundable minus the EGP 250 cancellation fee." };
  }

  const refund = Math.max(0, taxes - ADMIN_FEE_NON_REFUNDABLE);
  return {
    refund,
    reason: "Economy Light is non-refundable; airport taxes are returned minus a EGP 500 admin fee.",
  };
}

export const TIERS = [
  { name: "BLUE", minMiles: 0, multiplier: 1, label: "Blue" },
  { name: "SILVER", minMiles: 15_000, multiplier: 1.25, label: "Silver" },
  { name: "GOLD", minMiles: 40_000, multiplier: 1.5, label: "Gold" },
] as const;

export function tierFor(miles: number) {
  return [...TIERS].reverse().find((t) => miles >= t.minMiles) ?? TIERS[0];
}

export function milesFor(totalAmount: number, currentMiles = 0) {
  const multiplier = tierFor(currentMiles).multiplier;
  return Math.round((totalAmount / 10) * multiplier);
}
