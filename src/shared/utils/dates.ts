const DAY = 86_400_000;

/** Today's date as YYYY-MM-DD in the agency's time zone (default Algiers). */
export function todayISO(timeZone = "Africa/Algiers"): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());
}

/** The calendar day of a moment, as seen in the agency's time zone. */
export function dayIn(timestamp: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(timestamp));
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  return new Date(d.getTime() + n * DAY).toISOString().slice(0, 10);
}

export function daysBetween(fromISO: string, toISO: string): number {
  return Math.round((Date.parse(toISO + "T00:00:00Z") - Date.parse(fromISO + "T00:00:00Z")) / DAY);
}

export function formatDate(iso: string, tag: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString(tag, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "2026-12" → "décembre 2026". */
export function formatMonth(month: string, tag: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString(tag, { month: "long", year: "numeric", timeZone: "UTC" });
}

export function formatMoney(amount: number, currency: string, tag: string): string {
  try {
    return new Intl.NumberFormat(tag, { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${Math.round(amount)} ${currency}`;
  }
}
