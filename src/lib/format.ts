export const CABIN_LABELS: Record<string, string> = {
  ECONOMY_LIGHT: "Economy Light",
  ECONOMY_FLEX: "Economy Flex",
  BUSINESS: "Business",
};

export const CABIN_SHORT: Record<string, string> = {
  ECONOMY_LIGHT: "Light",
  ECONOMY_FLEX: "Flex",
  BUSINESS: "Business",
};

export function money(amount: number, currency = "EGP") {
  return `${currency} ${new Intl.NumberFormat("en-US").format(Math.round(amount))}`;
}

export function moneyShort(amount: number) {
  return new Intl.NumberFormat("en-US").format(Math.round(amount));
}

/** All times are stored in UTC and shown in the airline's home timezone. */
export function flightTime(date: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Cairo",
  }).format(new Date(date));
}

export function flightDate(date: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    timeZone: "Africa/Cairo",
  }).format(new Date(date));
}

export function flightDateTime(date: Date | string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Cairo",
  }).format(new Date(date));
}

export function duration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

/** yyyy-mm-dd for a date in Cairo time, for <input type="date"> defaults. */
export function isoDateCairo(date: Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Africa/Cairo",
  }).format(date);
}

export function addDaysIso(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00+02:00`);
  d.setUTCDate(d.getUTCDate() + days);
  return isoDateCairo(d);
}

export function hoursUntil(date: Date | string) {
  return (new Date(date).getTime() - Date.now()) / 3600_000;
}

export function bookingStatusLabel(status: string) {
  return status === "CONFIRMED" ? "Confirmed" : status === "CANCELLED" ? "Cancelled" : status;
}
