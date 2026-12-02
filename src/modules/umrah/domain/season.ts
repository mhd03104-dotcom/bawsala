import { addDays, daysBetween } from "@/shared/utils/dates";

/** Saudi Umrah season 1448 cut-offs (Ministry of Hajj and Umrah calendar). */
export const SEASON_1448 = {
  visasOpen: "2026-05-31",
  lastVisa: "2027-03-09",
  lastEntry: "2027-03-23",
  lastExit: "2027-04-07",
} as const;

/** A visa must be used within 30 days of issue, so it is requested 25–7 days before departure. */
export const VISA_OPENS_BEFORE = 25;
export const VISA_CLOSES_BEFORE = 7;

export type VisaWindow =
  | { state: "future"; opens: string; closes: string; days: number }
  | { state: "open"; opens: string; closes: string; days: number }
  | { state: "late"; opens: string; closes: string }
  | { state: "done"; opens: string; closes: string }
  | { state: "impossible"; opens: string; closes: string };

export function visaWindow(departure: string, today: string, season = SEASON_1448): VisaWindow {
  const opens = addDays(departure, -VISA_OPENS_BEFORE);
  const closes = addDays(departure, -VISA_CLOSES_BEFORE);
  if (departure < today) return { state: "done", opens, closes };
  if (departure > season.lastEntry || opens > season.lastVisa) return { state: "impossible", opens, closes };
  if (today < opens) return { state: "future", opens, closes, days: daysBetween(today, opens) };
  if (today <= closes) return { state: "open", opens, closes, days: daysBetween(today, closes) };
  return { state: "late", opens, closes };
}

export const visaTone: Record<VisaWindow["state"], "neu" | "warn" | "bad" | "ok"> = {
  future: "neu",
  open: "warn",
  late: "bad",
  done: "neu",
  impossible: "bad",
};
