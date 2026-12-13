import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { priceBooking, milesFor, type PassengerType } from "@/lib/pricing";
import { uniquePnr, makeTicketNumber } from "@/lib/pnr";
import { simulateCharge } from "@/lib/payments";

export const dynamic = "force-dynamic";

const passengerSchema = z.object({
  type: z.enum(["ADULT", "CHILD", "INFANT"]),
  firstName: z.string().min(1).max(40),
  lastName: z.string().min(1).max(40),
  dob: z.string().min(4).max(20),
  nationality: z.string().min(2).max(40),
  passport: z.string().max(20).optional().nullable(),
  seatId: z.number().int().positive().optional().nullable(),
});

const bookingSchema = z.object({
  flightId: z.number().int().positive(),
  brand: z.enum(["ECONOMY_LIGHT", "ECONOMY_FLEX", "BUSINESS"]),
  contactEmail: z.string().min(5).max(120),
  contactPhone: z.string().min(6).max(30),
  passengers: z.array(passengerSchema).min(1).max(9),
  payment: z.object({
    method: z.enum(["CARD", "WALLET", "PAY_AT_AIRPORT"]),
    cardNumber: z.string().optional(),
    cardName: z.string().optional(),
    expiry: z.string().optional(),
    cvv: z.string().optional(),
  }),
});

class BookingError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the passenger details and try again.", issues: parsed.error.issues }, { status: 400 });
  }
  const input = parsed.data;

  const flight = await prisma.flight.findUnique({
    where: { id: input.flightId },
    include: { fares: true, route: { include: { origin: true, destination: true } } },
  });
  if (!flight) return NextResponse.json({ error: "Flight not found." }, { status: 404 });
  if (flight.status === "CANCELLED") return NextResponse.json({ error: "This flight has been cancelled." }, { status: 409 });
  if (new Date(flight.departureAt).getTime() < Date.now()) {
    return NextResponse.json({ error: "This flight has already departed." }, { status: 409 });
  }

  const fare = flight.fares.find((f) => f.brand === input.brand);
  if (!fare) return NextResponse.json({ error: "That fare is not available on this flight." }, { status: 409 });

  const seatIds = input.passengers.map((p) => p.seatId).filter((id): id is number => typeof id === "number");
  if (new Set(seatIds).size !== seatIds.length) {
    return NextResponse.json({ error: "The same seat was selected twice." }, { status: 400 });
  }
  const infantsWithSeat = input.passengers.some((p) => p.type === "INFANT" && p.seatId);
  if (infantsWithSeat) return NextResponse.json({ error: "Infants travel on an adult's lap and cannot take a seat." }, { status: 400 });

  const seatRows = seatIds.length
    ? await prisma.seat.findMany({ where: { id: { in: seatIds } } })
    : [];
  if (seatRows.length !== seatIds.length) return NextResponse.json({ error: "One of those seats no longer exists." }, { status: 409 });
  for (const seat of seatRows) {
    if (seat.flightId !== flight.id) return NextResponse.json({ error: "That seat belongs to another flight." }, { status: 400 });
    if (seat.status !== "AVAILABLE") return NextResponse.json({ error: `Seat ${seat.number} was just taken. Please pick another.` }, { status: 409 });
    const expectedCabin = input.brand === "BUSINESS" ? "BUSINESS" : "ECONOMY";
    if (seat.cabin !== expectedCabin) {
      return NextResponse.json({ error: `Seat ${seat.number} is not in the ${expectedCabin.toLowerCase()} cabin.` }, { status: 400 });
    }
  }

  // Simulated payment gateway: card numbers must pass Luhn, and any card ending
  // in 0000 is declined so the failure path can be demonstrated end to end.
  let paymentReference = `PAY-${Date.now().toString(36).toUpperCase()}`;
  if (input.payment.method === "CARD") {
    const charge = simulateCharge(input.payment.cardNumber ?? "");
    if (!charge.ok) return NextResponse.json({ error: charge.error }, { status: 402 });
    if (!/^\d{3,4}$/.test(input.payment.cvv ?? "")) return NextResponse.json({ error: "Enter the 3-digit security code." }, { status: 402 });
    paymentReference = charge.reference;
  }

  const types = input.passengers.map((p) => p.type as PassengerType);
  const breakdown = priceBooking({
    basePricePerAdult: fare.price,
    passengers: types,
    seatFees: input.passengers.map((p) => (p.seatId ? seatRows.find((s) => s.id === p.seatId)?.extraFee ?? 0 : 0)),
  });

  const session = await getSession();
  const user = session ? await prisma.user.findUnique({ where: { id: session.id } }) : null;
  const milesEarned = user ? milesFor(breakdown.totalAmount, user.miles) : 0;

  try {
    const booking = await prisma.$transaction(async (tx) => {
      for (const seatId of seatIds) {
        const claimed = await tx.seat.updateMany({
          where: { id: seatId, flightId: flight.id, status: "AVAILABLE" },
          data: { status: "OCCUPIED" },
        });
        if (claimed.count !== 1) throw new BookingError("A seat you picked was taken while you were paying. Please choose again.", 409);
      }

      const pnr = await uniquePnr(async (candidate) => {
        const clash = await tx.booking.findUnique({ where: { pnr: candidate } });
        return Boolean(clash);
      });

      const created = await tx.booking.create({
        data: {
          pnr,
          brand: input.brand,
          flightId: flight.id,
          userId: user?.id,
          contactEmail: input.contactEmail.trim().toLowerCase(),
          contactPhone: input.contactPhone.trim(),
          passengerCount: input.passengers.length,
          fareTotal: breakdown.fareTotal,
          taxes: breakdown.taxes,
          seatFees: breakdown.seatFees,
          serviceFee: breakdown.serviceFee,
          totalAmount: breakdown.totalAmount,
          paymentMethod: input.payment.method,
          paymentRef: paymentReference,
          milesEarned,
        },
      });

      await tx.passenger.createMany({
        data: input.passengers.map((p, index) => ({
          bookingId: created.id,
          type: p.type,
          firstName: p.firstName.trim(),
          lastName: p.lastName.trim(),
          dob: p.dob,
          nationality: p.nationality.trim(),
          passport: p.passport?.trim() || null,
          seatId: p.seatId ?? null,
          ticketNumber: makeTicketNumber(created.id * 10 + index),
        })),
      });

      await tx.fare.update({
        where: { id: fare.id },
        data: { seatsLeft: Math.max(0, fare.seatsLeft - input.passengers.length) },
      });

      if (user && milesEarned > 0) {
        const nextMiles = user.miles + milesEarned;
        const tier = nextMiles >= 40_000 ? "GOLD" : nextMiles >= 15_000 ? "SILVER" : "BLUE";
        await tx.user.update({ where: { id: user.id }, data: { miles: nextMiles, tier } });
        await tx.milesTransaction.create({
          data: {
            userId: user.id,
            bookingId: created.id,
            miles: milesEarned,
            kind: "EARN",
            description: `${flight.route.origin.city} → ${flight.route.destination.city}`,
          },
        });
      }

      return created;
    });

    return NextResponse.json({
      pnr: booking.pnr,
      totalAmount: booking.totalAmount,
      breakdown,
      milesEarned,
    });
  } catch (error) {
    if (error instanceof BookingError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("booking failed", error);
    return NextResponse.json({ error: "Something went wrong while creating the booking. Nothing was charged." }, { status: 500 });
  }
}
