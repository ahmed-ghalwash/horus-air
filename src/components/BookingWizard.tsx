"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, CreditCard, Info, Loader2, Plane, ShieldCheck, Wallet } from "lucide-react";
import SeatMap, { type Seat } from "./SeatMap";
import { BRANDS, priceBooking, type PassengerType } from "@/lib/pricing";
import { money, duration, flightDate, flightTime } from "@/lib/format";

type Fare = {
  brand: string;
  price: number;
  seatsLeft: number;
  checkedBagKg: number;
  cabinBagKg: number;
  refundable: boolean;
  changeFee: number;
};

type FlightData = {
  id: number;
  flightNumber: string;
  departureAt: string;
  arrivalAt: string;
  durationMin: number;
  origin: { iata: string; city: string; name: string };
  destination: { iata: string; city: string; name: string };
  aircraft: string;
  gate: string | null;
  terminal: string | null;
  fares: Fare[];
};

type PassengerState = {
  type: PassengerType;
  firstName: string;
  lastName: string;
  dob: string;
  nationality: string;
  passport: string;
  seatId: number | null;
};

const STEPS = ["Fare", "Passengers", "Seats", "Payment"];

function blankPassenger(type: PassengerType = "ADULT"): PassengerState {
  return { type, firstName: "", lastName: "", dob: "", nationality: "Egyptian", passport: "", seatId: null };
}

export default function BookingWizard({
  flight,
  seats,
  defaults,
  signedIn,
  contact,
}: {
  flight: FlightData;
  seats: Seat[];
  defaults: { passengers: number; brand: string };
  signedIn: boolean;
  contact: { email: string; phone: string };
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [brand, setBrand] = useState(defaults.brand);
  const [passengers, setPassengers] = useState<PassengerState[]>(
    Array.from({ length: defaults.passengers }, () => blankPassenger()),
  );
  const [activePassenger, setActivePassenger] = useState(0);
  const [email, setEmail] = useState(contact.email);
  const [phone, setPhone] = useState(contact.phone);
  const [method, setMethod] = useState<"CARD" | "WALLET" | "PAY_AT_AIRPORT">("CARD");
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fare = flight.fares.find((f) => f.brand === brand) ?? flight.fares[0];
  const cabin = brand === "BUSINESS" ? "BUSINESS" : "ECONOMY";

  const breakdown = useMemo(
    () =>
      priceBooking({
        basePricePerAdult: fare.price,
        passengers: passengers.map((p) => p.type),
        seatFees: passengers.map((p) => seats.find((s) => s.id === p.seatId)?.extraFee ?? 0),
      }),
    [fare.price, passengers, seats],
  );

  function updatePassenger(index: number, patch: Partial<PassengerState>) {
    setPassengers((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function toggleSeat(seat: Seat) {
    const existingIndex = passengers.findIndex((p) => p.seatId === seat.id);
    if (existingIndex >= 0) {
      updatePassenger(existingIndex, { seatId: null });
      return;
    }
    const target = passengers[activePassenger]?.seatId ? passengers.findIndex((p) => !p.seatId) : activePassenger;
    if (target < 0) return;
    if (passengers[target]?.type === "INFANT") {
      setError("Infants travel on an adult's lap and cannot take a seat.");
      return;
    }
    setError(null);
    updatePassenger(target, { seatId: seat.id });
    const nextEmpty = passengers.findIndex((p, i) => i !== target && !p.seatId && p.type !== "INFANT");
    if (nextEmpty >= 0) setActivePassenger(nextEmpty);
  }

  function validateStep(current: number): string | null {
    if (current === 1) {
      for (const [index, passenger] of passengers.entries()) {
        if (passenger.firstName.trim().length < 2) return `Passenger ${index + 1}: enter a first name.`;
        if (passenger.lastName.trim().length < 2) return `Passenger ${index + 1}: enter a family name.`;
        if (!passenger.dob) return `Passenger ${index + 1}: enter a date of birth.`;
        if (passenger.nationality.trim().length < 2) return `Passenger ${index + 1}: enter a nationality.`;
      }
      const adults = passengers.filter((p) => p.type === "ADULT").length;
      if (adults === 0) return "At least one adult is required on every booking.";
      const infants = passengers.filter((p) => p.type === "INFANT").length;
      if (infants > adults) return "Each infant must travel with an adult.";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return "Enter a valid contact email for the booking.";
      if (phone.replace(/\D/g, "").length < 8) return "Enter a contact phone number.";
    }
    if (current === 3 && method === "CARD") {
      const digits = card.number.replace(/\D/g, "");
      if (digits.length < 13) return "Enter the card number (try 4242 4242 4242 4242).";
      if (!/^\d{2}\s*\/\s*\d{2}$/.test(card.expiry)) return "Enter the expiry as MM/YY.";
      if (!/^\d{3,4}$/.test(card.cvv)) return "Enter the security code.";
      if (card.name.trim().length < 3) return "Enter the name printed on the card.";
    }
    return null;
  }

  function next() {
    const problem = validateStep(step);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setStep((value) => Math.min(STEPS.length - 1, value + 1));
  }

  async function submit() {
    const problem = validateStep(3);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flightId: flight.id,
          brand,
          contactEmail: email,
          contactPhone: phone,
          passengers: passengers.map((p) => ({
            type: p.type,
            firstName: p.firstName,
            lastName: p.lastName,
            dob: p.dob,
            nationality: p.nationality,
            passport: p.passport || null,
            seatId: p.seatId,
          })),
          payment: {
            method,
            cardNumber: method === "CARD" ? card.number : undefined,
            cardName: method === "CARD" ? card.name : undefined,
            expiry: method === "CARD" ? card.expiry : undefined,
            cvv: method === "CARD" ? card.cvv : undefined,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "The booking could not be completed.");
        return;
      }
      router.push(`/confirmation/${data.pnr}`);
    } catch {
      setError("Network problem. Nothing was charged; please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <ol className="flex items-center gap-2 text-[11px] uppercase tracking-widest">
          {STEPS.map((label, index) => (
            <li key={label} className="flex items-center gap-2">
              <span
                className={`grid h-6 w-6 place-items-center rounded-full border text-[10px] ${
                  index < step
                    ? "border-teal/50 bg-teal/15 text-teal"
                    : index === step
                      ? "border-gold bg-gold text-ink"
                      : "border-white/15 text-sand/40"
                }`}
              >
                {index < step ? <Check size={12} /> : index + 1}
              </span>
              <span className={index === step ? "text-sand" : "text-sand/40"}>{label}</span>
              {index < STEPS.length - 1 && <span className="mx-1 h-px w-6 bg-white/10" />}
            </li>
          ))}
        </ol>

        {error && (
          <div className="rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">{error}</div>
        )}

        {step === 0 && (
          <div className="space-y-3">
            {flight.fares.map((option) => {
              const meta = BRANDS[option.brand as keyof typeof BRANDS];
              const active = option.brand === brand;
              return (
                <button
                  key={option.brand}
                  onClick={() => setBrand(option.brand)}
                  className={`card w-full p-4 text-left transition ${active ? "border-gold/60 bg-gold/[0.07]" : "hover:border-white/20"}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold">{meta?.label ?? option.brand}</p>
                      <p className="text-xs text-sand/50">{meta?.tagline}</p>
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {meta?.perks.map((perk) => (
                          <li key={perk} className="chip !text-[10px]">{perk}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-goldsoft">{money(option.price)}</p>
                      <p className="text-[10px] text-sand/40">{option.seatsLeft} seats left</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-3">
            {passengers.map((passenger, index) => (
              <div key={index} className="card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-semibold">Passenger {index + 1}</p>
                  <select
                    value={passenger.type}
                    onChange={(event) => updatePassenger(index, { type: event.target.value as PassengerType, seatId: event.target.value === "INFANT" ? null : passenger.seatId })}
                    className="rounded-lg border border-white/10 bg-night px-2 py-1 text-xs"
                  >
                    <option value="ADULT">Adult</option>
                    <option value="CHILD">Child (2-11)</option>
                    <option value="INFANT">Infant (under 2)</option>
                  </select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor={`p${index}-firstName`}>First name</label>
                    <input id={`p${index}-firstName`} className="input" value={passenger.firstName} onChange={(e) => updatePassenger(index, { firstName: e.target.value })} placeholder="Ahmed" />
                  </div>
                  <div>
                    <label className="label" htmlFor={`p${index}-lastName`}>Family name</label>
                    <input id={`p${index}-lastName`} className="input" value={passenger.lastName} onChange={(e) => updatePassenger(index, { lastName: e.target.value })} placeholder="Ghalwash" />
                  </div>
                  <div>
                    <label className="label" htmlFor={`p${index}-dob`}>Date of birth</label>
                    <input id={`p${index}-dob`} type="date" className="input" value={passenger.dob} onChange={(e) => updatePassenger(index, { dob: e.target.value })} />
                  </div>
                  <div>
                    <label className="label" htmlFor={`p${index}-nationality`}>Nationality</label>
                    <input id={`p${index}-nationality`} className="input" value={passenger.nationality} onChange={(e) => updatePassenger(index, { nationality: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor={`p${index}-passport`}>Passport number (optional)</label>
                    <input id={`p${index}-passport`} className="input" value={passenger.passport} onChange={(e) => updatePassenger(index, { passport: e.target.value })} placeholder="A12345678" />
                  </div>
                </div>
              </div>
            ))}

            <div className="card p-4">
              <p className="mb-3 text-sm font-semibold">Contact details</p>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="contact-email">Email</label>
                  <input id="contact-email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </div>
                <div>
                  <label className="label" htmlFor="contact-phone">Phone</label>
                  <input id="contact-phone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+20 100 000 0000" />
                </div>
              </div>
              {!signedIn && (
                <p className="mt-3 flex items-start gap-2 text-[11px] text-sand/40">
                  <Info size={13} className="mt-0.5 shrink-0" />
                  Booking as a guest. Sign in before booking to earn Horus Miles on this flight.
                </p>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {passengers.map((passenger, index) => (
                <button
                  key={index}
                  onClick={() => setActivePassenger(index)}
                  className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                    activePassenger === index ? "border-gold/60 bg-gold/10" : "border-white/10 hover:border-white/25"
                  }`}
                >
                  <span className="block font-semibold text-sand">Passenger {index + 1}</span>
                  <span className="text-sand/50">
                    {passenger.seatId ? seats.find((s) => s.id === passenger.seatId)?.number : "no seat"}
                  </span>
                </button>
              ))}
            </div>
            <SeatMap
              seats={seats}
              cabin={cabin}
              selectedIds={passengers.map((p) => p.seatId).filter((id): id is number => typeof id === "number")}
              onToggle={toggleSeat}
              activePassenger={activePassenger}
              passengerCount={passengers.length}
            />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div className="card p-4">
              <p className="mb-3 text-sm font-semibold">How would you like to pay?</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { key: "CARD", label: "Card", icon: CreditCard },
                  { key: "WALLET", label: "Horus Wallet", icon: Wallet },
                  { key: "PAY_AT_AIRPORT", label: "At the airport", icon: Plane },
                ].map((option) => (
                  <button
                    key={option.key}
                    onClick={() => setMethod(option.key as typeof method)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-3 text-xs transition ${
                      method === option.key ? "border-gold/60 bg-gold/10 text-goldsoft" : "border-white/10 text-sand/60 hover:border-white/25"
                    }`}
                  >
                    <option.icon size={15} /> {option.label}
                  </button>
                ))}
              </div>

              {method === "CARD" && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="card-number">Card number</label>
                    <input id="card-number" className="input" inputMode="numeric" value={card.number} onChange={(e) => setCard({ ...card, number: e.target.value })} placeholder="4242 4242 4242 4242" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label" htmlFor="card-name">Name on card</label>
                    <input id="card-name" className="input" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} placeholder="AHMED GHALWASH" />
                  </div>
                  <div>
                    <label className="label" htmlFor="card-expiry">Expiry</label>
                    <input id="card-expiry" className="input" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value })} placeholder="12/28" />
                  </div>
                  <div>
                    <label className="label" htmlFor="card-cvv">CVV</label>
                    <input id="card-cvv" className="input" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value })} placeholder="123" />
                  </div>
                </div>
              )}

              <p className="mt-3 flex items-start gap-2 text-[11px] text-sand/40">
                <ShieldCheck size={13} className="mt-0.5 shrink-0 text-teal" />
                Simulated gateway. Test card 4242 4242 4242 4242 succeeds; any card ending 0000 is declined so you can see the
                failure path. No real money moves.
              </p>
            </div>

            <div className="card p-4 text-sm">
              <p className="mb-2 font-semibold">Review</p>
              <ul className="space-y-1 text-xs text-sand/60">
                {passengers.map((passenger, index) => (
                  <li key={index} className="flex justify-between">
                    <span>
                      {passenger.firstName} {passenger.lastName} · {passenger.type.toLowerCase()} ·{" "}
                      {passenger.seatId ? seats.find((s) => s.id === passenger.seatId)?.number : "seat at check-in"}
                    </span>
                    <span>{money(breakdown.perPassenger[index]?.fare ?? 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => setStep((value) => Math.max(0, value - 1))}
            disabled={step === 0 || busy}
            className="btn-ghost !px-4 !py-2.5 text-xs"
          >
            Back
          </button>
          {step < STEPS.length - 1 ? (
            <button onClick={next} className="btn-gold !px-5 !py-2.5 text-xs">
              Continue <ArrowRight size={14} />
            </button>
          ) : (
            <button onClick={submit} disabled={busy} className="btn-gold !px-5 !py-2.5 text-xs">
              {busy ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
              {busy ? "Confirming…" : `Pay ${money(breakdown.totalAmount)}`}
            </button>
          )}
        </div>
      </div>

      <aside className="card h-fit p-4 lg:sticky lg:top-24">
        <div className="flex items-center gap-2 text-xs text-sand/50">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gold/10 text-gold"><Plane size={15} /></span>
          <div>
            <p className="font-semibold text-sand">{flight.flightNumber}</p>
            <p className="text-[11px] text-sand/40">{flight.aircraft}</p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-lg font-semibold">{flightTime(flight.departureAt)}</p>
              <p className="text-[11px] text-sand/40">{flight.origin.city} ({flight.origin.iata})</p>
            </div>
            <div className="pt-1 text-[11px] text-sand/30">{duration(flight.durationMin)}</div>
            <div className="text-right">
              <p className="text-lg font-semibold">{flightTime(flight.arrivalAt)}</p>
              <p className="text-[11px] text-sand/40">{flight.destination.city} ({flight.destination.iata})</p>
            </div>
          </div>
          <p className="text-[11px] text-sand/40">
            {flightDate(flight.departureAt)} · Terminal {flight.terminal ?? "TBA"} · Gate {flight.gate ?? "TBA"}
          </p>
        </div>

        <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs">
          <div className="flex justify-between text-sand/60"><span>Fare ({passengers.length} pax)</span><span>{money(breakdown.fareTotal)}</span></div>
          <div className="flex justify-between text-sand/60"><span>Taxes & airport fees</span><span>{money(breakdown.taxes)}</span></div>
          <div className="flex justify-between text-sand/60"><span>Seat selection</span><span>{money(breakdown.seatFees)}</span></div>
          <div className="flex justify-between text-sand/60"><span>Service fee</span><span>{money(breakdown.serviceFee)}</span></div>
          <div className="mt-2 flex justify-between border-t border-white/10 pt-2 text-sm font-semibold">
            <span>Total</span>
            <span className="text-goldsoft">{money(breakdown.totalAmount)}</span>
          </div>
        </div>

        <p className="mt-3 text-[10px] leading-relaxed text-sand/30">
          {BRANDS[brand as keyof typeof BRANDS]?.label} fare · {fare.checkedBagKg} kg checked bag · {fare.refundable ? "refundable" : "non-refundable"}
        </p>
      </aside>
    </div>
  );
}
