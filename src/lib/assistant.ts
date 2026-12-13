import { prisma } from "./db";
import { searchFlights, getBookingByPnr, flightStatusByNumber } from "./flights";
import { isoDateCairo, addDaysIso, money, flightTime, duration, flightDate } from "./format";
import { refundFor, BRANDS } from "./pricing";
import { hoursUntil } from "./format";

/**
 * Horus Air assistant.
 *
 * A deterministic, database-grounded intent engine: no API key, no network
 * call, and every answer comes from the same tables the booking flow uses.
 * It understands English and Egyptian Arabic and returns the flights it found
 * as structured cards, so the UI can render real results instead of prose.
 */

export type Lang = "en" | "ar";

export type AssistantFlight = {
  id: number;
  flightNumber: string;
  from: string;
  to: string;
  fromCity: string;
  toCity: string;
  departure: string;
  arrival: string;
  duration: string;
  price: string;
  brand: string;
};

export type AssistantAction = { label: string; href: string };

export type AssistantReply = {
  text: string;
  lang: Lang;
  flights?: AssistantFlight[];
  actions?: AssistantAction[];
  intent: string;
};

const AR_CITIES: Record<string, string> = {
  القاهرة: "CAI",
  قاهرة: "CAI",
  مصر: "CAI",
  الاسكندرية: "HBE",
  الإسكندرية: "HBE",
  اسكندرية: "HBE",
  الغردقة: "HRG",
  غردقة: "HRG",
  شرم: "SSH",
  "شرم الشيخ": "SSH",
  الاقصر: "LXR",
  الأقصر: "LXR",
  اسوان: "ASW",
  أسوان: "ASW",
  جدة: "JED",
  جده: "JED",
  الرياض: "RUH",
  دبي: "DXB",
  ابوظبي: "AUH",
  "أبو ظبي": "AUH",
  الدوحة: "DOH",
  قطر: "DOH",
  الكويت: "KWI",
  اسطنبول: "IST",
  إسطنبول: "IST",
  تركيا: "IST",
  اثينا: "ATH",
  أثينا: "ATH",
  لندن: "LHR",
};

const WEEKDAYS: Record<string, number> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6,
};

const AR_WEEKDAYS: Record<string, number> = {
  الأحد: 0, الاحد: 0, الاثنين: 1, الإثنين: 1, الثلاثاء: 2, الأربعاء: 3, الاربعاء: 3, الخميس: 4, الجمعة: 5, السبت: 6,
};

const MONTHS: Record<string, number> = {
  january: 1, february: 2, march: 3, april: 4, may: 5, june: 6,
  july: 7, august: 8, september: 9, october: 10, november: 11, december: 12,
};

export function detectLang(input: string): Lang {
  return /[\u0600-\u06FF]/.test(input) ? "ar" : "en";
}

function normalise(text: string) {
  return text
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/** Pull a route out of free text: "from Cairo to Jeddah", "CAI-JED", "من القاهرة إلى جدة". */
export function parseRoute(input: string, airports: { iata: string; city: string }[]) {
  const text = normalise(input);
  const lookup = new Map<string, string>();
  for (const a of airports) {
    lookup.set(a.iata.toLowerCase(), a.iata);
    lookup.set(normalise(a.city), a.iata);
  }
  for (const [ar, iata] of Object.entries(AR_CITIES)) {
    lookup.set(normalise(ar), iata);
  }

  const found: { iata: string; index: number }[] = [];
  for (const [key, iata] of lookup) {
    const idx = text.indexOf(key);
    if (idx >= 0) found.push({ iata, index: idx });
  }
  found.sort((a, b) => a.index - b.index);

  const unique: string[] = [];
  for (const hit of found) {
    if (!unique.includes(hit.iata)) unique.push(hit.iata);
  }

  const pairMatch = text.match(/\b([a-z]{3})\s*(?:-|to|→|الى|إلى)\s*([a-z]{3})\b/);
  if (pairMatch) {
    const from = lookup.get(pairMatch[1]);
    const to = lookup.get(pairMatch[2]);
    if (from && to) return { from, to };
  }

  if (unique.length >= 2) return { from: unique[0], to: unique[1] };
  return { from: unique[0], to: undefined as string | undefined };
}

export function parseDate(input: string, today = isoDateCairo()) {
  const text = normalise(input);
  if (/(day after tomorrow|بعد بكره|بعد غد)/.test(text)) return addDaysIso(today, 2);
  if (/(today|النهارده|اليوم)/.test(text)) return today;
  if (/(tomorrow|بكره|غدا|غداً)/.test(text)) return addDaysIso(today, 1);

  const nextWeekday = text.match(/next\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)/);
  if (nextWeekday) {
    const target = WEEKDAYS[nextWeekday[1]];
    const base = new Date(`${today}T12:00:00+02:00`);
    let delta = (target - base.getUTCDay() + 7) % 7;
    if (delta === 0) delta = 7;
    return addDaysIso(today, delta);
  }

  for (const [arName, target] of Object.entries(AR_WEEKDAYS)) {
    if (text.includes(normalise(arName))) {
      const base = new Date(`${today}T12:00:00+02:00`);
      let delta = (target - base.getUTCDay() + 7) % 7;
      if (delta === 0) delta = 7;
      return addDaysIso(today, delta);
    }
  }

  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];

  const dmy = text.match(/\b(\d{1,2})[/-](\d{1,2})\b/);
  if (dmy) {
    const year = new Date().getUTCFullYear();
    const month = String(Number(dmy[2])).padStart(2, "0");
    const day = String(Number(dmy[1])).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const monthDay = text.match(/\b(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\b/);
  if (monthDay) {
    const year = new Date().getUTCFullYear();
    return `${year}-${String(MONTHS[monthDay[2]]).padStart(2, "0")}-${String(Number(monthDay[1])).padStart(2, "0")}`;
  }

  return today;
}

export function parsePassengers(input: string) {
  const text = normalise(input);
  const explicit = text.match(/(\d+)\s*(passenger|passengers|people|person|adult|adults|افراد|أفراد|اشخاص|أشخاص|تذكره|تذاكر)/);
  if (explicit) return Math.min(9, Math.max(1, Number(explicit[1])));
  const forN = text.match(/\bfor\s+(\d+)\b/);
  if (forN) return Math.min(9, Math.max(1, Number(forN[1])));
  return 1;
}

export function parseBrand(input: string) {
  const text = normalise(input);
  if (/(business|بيزنس|درجه رجال الاعمال)/.test(text)) return "BUSINESS";
  if (/(flex|مرن)/.test(text)) return "ECONOMY_FLEX";
  if (/(light|ارخص|رخيص|cheap)/.test(text)) return "ECONOMY_LIGHT";
  return undefined;
}

function toCards(rows: Awaited<ReturnType<typeof searchFlights>>, lang: Lang) {
  return rows.slice(0, 3).map<AssistantFlight>((row) => {
    const fare = row.fares[0];
    return {
      id: row.id,
      flightNumber: row.flightNumber,
      from: row.origin.iata,
      to: row.destination.iata,
      fromCity: row.origin.city,
      toCity: row.destination.city,
      departure: flightTime(row.departureAt),
      arrival: flightTime(row.arrivalAt),
      duration: duration(row.durationMin),
      price: money(fare?.price ?? row.cheapestPrice),
      brand: fare ? BRANDS[fare.brand as keyof typeof BRANDS].label : "",
    };
  });
}

const HELP_EN =
  "I can search flights, check a booking, explain baggage and refund rules, and track a flight. Try: \"flights from Cairo to Jeddah tomorrow for 2\" or \"status of HRDEMO\".";
const HELP_AR =
  "أقدر أدور على رحلات، وأشوف حالة حجز، وأشرح الشنط وسياسة الاسترجاع، وأتابع رحلة. جرب: \"رحلات من القاهرة لجدة بكرة لشخصين\" أو \"حالة الحجز HRDEMO\".";

export async function answer(rawMessage: string): Promise<AssistantReply> {
  const message = rawMessage.trim();
  const lang = detectLang(message);
  const text = normalise(message);

  if (!message) {
    return { intent: "empty", lang, text: lang === "ar" ? HELP_AR : HELP_EN };
  }

  // 1. Booking lookup: every six-character token is checked against the
  //    bookings table, so ordinary words like "status" never masquerade as a PNR.
  const candidates = [...new Set(message.toUpperCase().match(/\b[A-Z0-9]{6}\b/g) ?? [])].filter((token) =>
    /[A-Z]/.test(token),
  );
  const mentionsBooking = /(booking|pnr|reference|status|حجز|مرجع|حاله|حالة)/.test(text);
  for (const candidate of candidates) {
    const booking = await getBookingByPnr(candidate);
    if (!booking) continue;
    const route = `${booking.flight.route.origin.city} → ${booking.flight.route.destination.city}`;
    const seats = booking.passengers.map((p) => p.seat?.number).filter(Boolean).join(", ");
    const parts =
      lang === "ar"
        ? [
            `الحجز ${booking.pnr} حالته ${booking.status === "CONFIRMED" ? "مؤكد" : "ملغي"}.`,
            `${route}، رحلة ${booking.flight.flightNumber}، ${flightDate(booking.flight.departureAt)} الساعة ${flightTime(booking.flight.departureAt)}.`,
            `${booking.passengerCount} مسافر، الإجمالي ${money(booking.totalAmount)}.`,
            seats ? `المقاعد: ${seats}.` : "",
          ]
        : [
            `Booking ${booking.pnr} is ${booking.status.toLowerCase()}.`,
            `${route}, flight ${booking.flight.flightNumber} on ${flightDate(booking.flight.departureAt)} at ${flightTime(booking.flight.departureAt)}.`,
            `${booking.passengerCount} passenger(s), total ${money(booking.totalAmount)}.`,
            seats ? `Seats: ${seats}.` : "",
          ];
    return {
      intent: "booking_lookup",
      lang,
      text: parts.filter(Boolean).join(" "),
      actions: [
        { label: lang === "ar" ? "إدارة الحجز" : "Manage booking", href: `/manage/${booking.pnr}` },
        { label: lang === "ar" ? "تسجيل الوصول" : "Check in", href: `/checkin/${booking.pnr}` },
      ],
    };
  }
  if (mentionsBooking && candidates.length > 0) {
    return {
      intent: "booking_not_found",
      lang,
      text:
        lang === "ar"
          ? `مفيش حجز بالرقم ${candidates[0]}. راجع الرقم من إيميل التأكيد، أو افتح صفحة إدارة الحجز.`
          : `I could not find a booking with reference ${candidates[0]}. Check the reference in your confirmation email, or open the manage booking page.`,
      actions: [{ label: lang === "ar" ? "إدارة الحجز" : "Manage booking", href: "/manage" }],
    };
  }

  // 2. Flight status by flight number
  const flightNo = message.toUpperCase().match(/\bHR\d{3,5}\b/);
  if (flightNo) {
    const flight = await flightStatusByNumber(flightNo[0]);
    if (flight) {
      const status = flight.delayMin > 0 ? `${flight.status} (${flight.delayMin} min)` : flight.status;
      return {
        intent: "flight_status",
        lang,
        text:
          lang === "ar"
            ? `رحلة ${flight.flightNumber} من ${flight.route.origin.city} إلى ${flight.route.destination.city}: ${status}. الإقلاع ${flightDate(flight.departureAt)} الساعة ${flightTime(flight.departureAt)} من بوابة ${flight.gate ?? "TBA"}.`
            : `Flight ${flight.flightNumber} from ${flight.route.origin.city} to ${flight.route.destination.city} is ${status}. Departure ${flightDate(flight.departureAt)} at ${flightTime(flight.departureAt)} from gate ${flight.gate ?? "TBA"}.`,
        actions: [{ label: lang === "ar" ? "حالة الرحلة" : "Flight status", href: `/status/${flight.flightNumber}` }],
      };
    }
  }

  // 3. Refund / cancellation rules
  if (/(refund|cancel|استرجاع|الغاء|إلغاء)/.test(text)) {
    return {
      intent: "refund_policy",
      lang,
      text:
        lang === "ar"
          ? "سياسة الإلغاء: بيزنس استرجاع كامل. إيكونومي فليكس استرجاع بعد خصم ٢٥٠ جنيه لو فاضل أكتر من ٢٤ ساعة. إيكونومي لايت غير قابل للاسترجاع، وبيرجع بس الضرائب بعد خصم ٥٠٠ جنيه. خلال آخر ٢٤ ساعة قبل الإقلاع مفيش استرجاع إلا بيزنس."
          : "Cancellation rules: Business is fully refundable. Economy Flex refunds minus EGP 250 until 24 hours before departure. Economy Light is non-refundable, though airport taxes come back minus a EGP 500 admin fee. Inside 24 hours of departure only Business refunds.",
      actions: [{ label: lang === "ar" ? "إدارة الحجز" : "Manage booking", href: "/manage" }],
    };
  }

  // 4. Baggage
  if (/(bag|baggage|luggage|شنط|شنطه|حقيبه)/.test(text)) {
    return {
      intent: "baggage",
      lang,
      text:
        lang === "ar"
          ? "الشنط: إيكونومي لايت ١٥ كجم مسجل و٧ كجم معاك. فليكس ٣٠ كجم و١٠ كجم. بيزنس ٤٠ كجم و١٢ كجم. زيادة الوزن ٣٠٠ جنيه لكل ٥ كجم."
          : "Baggage: Economy Light includes 15 kg checked and 7 kg cabin. Flex gives 30 kg and 10 kg. Business gives 40 kg and 12 kg. Extra weight is EGP 300 per 5 kg.",
    };
  }

  // 5. Check-in
  if (/(check ?-?in|تسجيل الوصول|تشيك)/.test(text)) {
    return {
      intent: "check_in",
      lang,
      text:
        lang === "ar"
          ? "تسجيل الوصول بيفتح ٢٤ ساعة قبل الإقلاع ويقفل ساعة قبله. محتاج رقم الحجز (PNR) واسم العائلة، وبعدها بيطلعلك بطاقة صعود بالـQR."
          : "Online check-in opens 24 hours before departure and closes one hour before. You need your booking reference and family name; you get a boarding pass with a QR code.",
      actions: [{ label: lang === "ar" ? "تسجيل الوصول" : "Check in", href: "/checkin" }],
    };
  }

  // 6. Miles / loyalty
  if (/(mile|miles|loyalty|نقاط|اميال|أميال)/.test(text)) {
    return {
      intent: "loyalty",
      lang,
      text:
        lang === "ar"
          ? "بتكسب ١ ميل لكل ١٠ جنيه على كل حجز. سيلفر من ١٥ ألف ميل (×١.٢٥) وذهبي من ٤٠ ألف (×١.٥)."
          : "You earn 1 mile for every EGP 10 spent. Silver from 15,000 miles (1.25x) and Gold from 40,000 miles (1.5x).",
      actions: [{ label: lang === "ar" ? "حسابي" : "My account", href: "/account" }],
    };
  }

  // 7. Flight search (route, date, passengers)
  const airports = await prisma.airport.findMany({ select: { iata: true, city: true } });
  const route = parseRoute(message, airports);
  const looksLikeSearch = /(flight|fly|flying|ticket|book|search|رحله|رحلة|رحلات|طيران|تذكره|تذكرة)/.test(text) || route.to;
  if (looksLikeSearch && route.from) {
    const date = parseDate(message);
    const passengers = parsePassengers(message);
    if (!route.to) {
      return {
        intent: "search_incomplete",
        lang,
        text:
          lang === "ar"
            ? `تمام، من ${route.from}. رايح فين ومعاك كام مسافر؟`
            : `Got it, departing ${route.from}. Where to, and how many passengers?`,
        actions: [{ label: lang === "ar" ? "بحث الرحلات" : "Search flights", href: `/search?from=${route.from}` }],
      };
    }
    const brand = parseBrand(message);
    const rows = await searchFlights({ from: route.from, to: route.to, date, passengers, brand });
    if (rows.length === 0) {
      return {
        intent: "search_no_results",
        lang,
        text:
          lang === "ar"
            ? `مفيش رحلات ${route.from} → ${route.to} يوم ${date}. جرب يوم تاني أو شوف تقويم الأسعار.`
            : `No flights ${route.from} → ${route.to} on ${date}. Try another date or the fare calendar.`,
        actions: [{ label: lang === "ar" ? "بحث" : "Search", href: `/search?from=${route.from}&to=${route.to}&date=${date}` }],
      };
    }
    const cards = toCards(rows, lang);
    return {
      intent: "search",
      lang,
      text:
        lang === "ar"
          ? `لقيت ${rows.length} رحلة ${route.from} → ${route.to} يوم ${date}. الأرخص ${cards[0].price} على ${cards[0].flightNumber}.`
          : `Found ${rows.length} flight(s) ${route.from} → ${route.to} on ${date}. Cheapest is ${cards[0].price} on ${cards[0].flightNumber}.`,
      flights: cards,
      actions: [
        {
          label: lang === "ar" ? "كل النتائج" : "See all results",
          href: `/search?from=${route.from}&to=${route.to}&date=${date}&passengers=${passengers}`,
        },
      ],
    };
  }

  // 8. Small talk
  if (/(hi|hello|hey|salam|سلام|اهلا|أهلا|مرحبا|صباح|مساء)/.test(text)) {
    return { intent: "greeting", lang, text: lang === "ar" ? `أهلاً بيك في هورس إير. ${HELP_AR}` : `Welcome to Horus Air. ${HELP_EN}` };
  }

  return { intent: "fallback", lang, text: lang === "ar" ? HELP_AR : HELP_EN };
}

export { HELP_EN, HELP_AR };
