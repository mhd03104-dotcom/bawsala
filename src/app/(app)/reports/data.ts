import "server-only";
import { notFound } from "next/navigation";
import { requireAgency } from "@/modules/accounts";
import { getConfirmedBookings } from "@/modules/bookings";
import { getCustomers, type CustomerFile } from "@/modules/customers";
import { getSubagents } from "@/modules/subagents";
import { listDeparturesBetween } from "@/modules/trips";
import { buildReport, getReportNotes, getTripDetails, parsePeriod, seasonMonths, SEASON_ID, type ReportPilgrim, type ReportTrip } from "@/modules/umrah";
import { todayISO } from "@/shared/utils/dates";

type Pilgrim = ReportPilgrim & { customer: CustomerFile };
export type GroupInReport = ReportTrip<Pilgrim> & { name: string; flight: string | null; price: number; currency: string };

/** ONPO reports only concern agencies in Algeria. */
export async function requireOnpoAgency() {
  const session = await requireAgency();
  if (session.agency.country !== "DZ") notFound();
  return session;
}

/** Umrah groups leaving between two dates, with everything a report counts. */
async function groupsBetween(from: string, to: string): Promise<GroupInReport[]> {
  const { db, agency } = await requireOnpoAgency();
  const trips = (await listDeparturesBetween(db, agency.id, from, to)).filter((t) => t.kind === "umrah");
  const ids = trips.map((t) => t.id);
  const [details, bookings, subagents] = await Promise.all([getTripDetails(db, ids), getConfirmedBookings(db, ids), getSubagents(db, agency.id)]);
  const customers = await getCustomers(db, bookings.map((b) => b.customer_id));
  const partner = new Map(subagents.map((s) => [s.id, s]));
  const byTrip = Map.groupBy(bookings, (b) => b.trip_id);
  return trips.map((t) => {
    const d = details.get(t.id);
    return {
      id: t.id,
      name: t.name,
      flight: t.flight,
      price: t.price,
      currency: t.currency,
      departure: t.departure_date,
      return: t.return_date,
      makkah: d?.makkah_hotel ?? null,
      madinah: d?.madinah_hotel ?? null,
      guide: d?.guide ?? null,
      pilgrims: (byTrip.get(t.id) ?? []).flatMap((b) => {
        const customer = customers.get(b.customer_id);
        return customer ? [{ customer, sex: customer.sex, returned: !!b.returned_at, subagent: (b.subagent_id && partner.get(b.subagent_id)) || null }] : [];
      }),
    };
  });
}

export async function getReport(periodId: string) {
  const { db, agency } = await requireOnpoAgency();
  const period = parsePeriod(periodId);
  if (!period) return null;
  const today = todayISO(agency.time_zone);
  const [groups, notes] = await Promise.all([groupsBetween(period.from, period.to), getReportNotes(db, agency.id)]);
  return { agency, today, period, note: notes.get(period.id) ?? null, ...buildReport(groups, period, today) };
}

export async function listReports() {
  const { db, agency } = await requireOnpoAgency();
  const today = todayISO(agency.time_zone);
  const season = parsePeriod(SEASON_ID)!;
  // Whole months: the season opens on the last day of May.
  const [groups, notes] = await Promise.all([groupsBetween(`${season.from.slice(0, 7)}-01`, season.to), getReportNotes(db, agency.id)]);
  const months = seasonMonths(today).map((id) => {
    const r = buildReport(groups, parsePeriod(id)!, today);
    return { id, totals: r.totals, over: !r.provisional, sent: notes.get(id)?.sent_at ?? null };
  });
  return {
    today,
    season: { id: season.id, totals: buildReport(groups, season, today).totals, sent: notes.get(season.id)?.sent_at ?? null },
    // The opening month has a single day: only shown when a group left then.
    months: months.filter((m) => m.id !== season.from.slice(0, 7) || m.totals.trips > 0),
  };
}
