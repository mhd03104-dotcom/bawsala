import { addDays } from "@/shared/utils/dates";
import { SEASON_1448 } from "./season";

/**
 * ONPO activity reports. The Office asks agencies for monthly statistics and a detailed annual report,
 * but publishes no public form: the sections below cover what its rules mention (programmes, hotels,
 * guides, subcontracting, pilgrims' departure and return).
 */
export type ReportPeriod = { id: string; kind: "month" | "season"; from: string; to: string };

/** End of Shawwal 1448 in the Umm al-Qura calendar; the moon sighting can move it by a day. */
export const ANNUAL_REPORT_DUE = "2027-04-07";
export const SEASON_ID = "1448";

/** "2026-12" or "1448"; null for anything else. */
export function parsePeriod(id: string): ReportPeriod | null {
  if (id === SEASON_ID) return { id, kind: "season", from: SEASON_1448.visasOpen, to: SEASON_1448.lastExit };
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(id)) return null;
  const from = `${id}-01`;
  return { id, kind: "month", from, to: addDays(`${addDays(from, 32).slice(0, 7)}-01`, -1) };
}

/** Months of the season up to this one, newest first. */
export function seasonMonths(today: string): string[] {
  const last = today < SEASON_1448.lastExit ? today : SEASON_1448.lastExit;
  const out: string[] = [];
  for (let m = SEASON_1448.visasOpen.slice(0, 7); m <= last.slice(0, 7); m = addDays(`${m}-01`, 32).slice(0, 7)) out.unshift(m);
  return out;
}

export type ReportPilgrim = {
  sex: "M" | "F";
  returned: boolean;
  subagent: { id: string; name: string; city: string | null } | null;
};
export type ReportTrip<P extends ReportPilgrim = ReportPilgrim> = {
  id: string;
  departure: string;
  return: string;
  makkah: string | null;
  madinah: string | null;
  guide: string | null;
  pilgrims: P[];
};
export type Counts = { trips: number; pilgrims: number; men: number; women: number; subcontracted: number; returned: number; travelling: number; missing: number };

function count(trips: ReportTrip[], today: string): Counts {
  const c: Counts = { trips: trips.length, pilgrims: 0, men: 0, women: 0, subcontracted: 0, returned: 0, travelling: 0, missing: 0 };
  for (const t of trips)
    for (const p of t.pilgrims) {
      c.pilgrims++;
      if (p.sex === "F") c.women++;
      else c.men++;
      if (p.subagent) c.subcontracted++;
      if (p.returned) c.returned++;
      // The day of return still counts as travelling: the flight may land in the evening.
      else if (t.return >= today) c.travelling++;
      else c.missing++;
    }
  return c;
}

/** Groups that left within the period (planned departures are left out), with their totals. */
export function buildReport<T extends ReportTrip>(all: T[], period: ReportPeriod, today: string) {
  const inside = all.filter((t) => t.departure >= period.from && t.departure <= period.to).sort((a, b) => a.departure.localeCompare(b.departure));
  // A group whose bookings were all cancelled never travelled.
  const trips = inside.filter((t) => t.departure <= today && t.pilgrims.length > 0);

  const months = [...new Set(trips.map((t) => t.departure.slice(0, 7)))].map((month) => ({
    month,
    ...count(trips.filter((t) => t.departure.startsWith(month)), today),
  }));

  const hotels = new Map<string, { city: "makkah" | "madinah"; name: string; trips: number; pilgrims: number }>();
  const partners = new Map<string, { name: string; city: string | null; pilgrims: number }>();
  for (const t of trips) {
    for (const city of ["makkah", "madinah"] as const) {
      const name = t[city]?.trim();
      if (!name) continue;
      const key = `${city}|${name.toLowerCase()}`;
      const h = hotels.get(key) ?? { city, name, trips: 0, pilgrims: 0 };
      hotels.set(key, { ...h, trips: h.trips + 1, pilgrims: h.pilgrims + t.pilgrims.length });
    }
    for (const { subagent: s } of t.pilgrims) {
      if (!s) continue;
      const p = partners.get(s.id) ?? { name: s.name, city: s.city, pilgrims: 0 };
      partners.set(s.id, { ...p, pilgrims: p.pilgrims + 1 });
    }
  }
  return {
    trips: trips.map((t) => ({ ...t, counts: count([t], today) })),
    totals: count(trips, today),
    months,
    hotels: [...hotels.values()],
    partners: [...partners.values()].sort((a, b) => b.pilgrims - a.pilgrims),
    /** Departures still to come: the report isn't final yet. */
    planned: inside.filter((t) => t.departure > today).length,
    provisional: today <= period.to,
  };
}
