import "server-only";
import { cache } from "react";
import { requireAgency } from "@/modules/accounts";
import { getTrips, listCurrentTrips, type Trip } from "@/modules/trips";
import { getTripDetails, missingReferences, blockingIssues, visaWindow, type ReadinessIssue, type UmrahDetails, type VisaWindow } from "@/modules/umrah";
import { getBookingsById, getConfirmedBookings } from "@/modules/bookings";
import { getCustomers } from "@/modules/customers";
import { latestPayments, paidByBooking } from "@/modules/finance";
import { todayISO } from "@/shared/utils/dates";

export type TripView = Trip & {
  umrah?: UmrahDetails;
  visa: VisaWindow | null;
  booked: number;
  ready: number;
  missingRefs: ("makkah" | "madinah")[];
};
export type Alert =
  | { kind: "ref"; tripId: string; tripName: string; which: "makkah" | "madinah"; departure: string }
  | { kind: "pilgrim"; tripId: string; tripName: string; name: string; issue: ReadinessIssue; departure: string };

/**
 * Read model for the dashboard and the shell: composes modules through their public functions only.
 * Cached per request, so the layout and the page share one set of queries.
 */
export const getSeasonOverview = cache(async () => {
  const session = await requireAgency();
  const { db, agency } = session;
  const today = todayISO(agency.time_zone);

  const trips = await listCurrentTrips(db, agency.id, today);
  const ids = trips.map((t) => t.id);
  const [details, bookings] = await Promise.all([getTripDetails(db, ids), getConfirmedBookings(db, ids)]);
  const [customers, paid, recent] = await Promise.all([
    getCustomers(db, [...new Set(bookings.map((b) => b.customer_id))]),
    paidByBooking(db, bookings.map((b) => b.id)),
    latestPayments(db, agency.id, 6),
  ]);
  // Payments can belong to cancelled bookings or finished trips, which the lists above leave out.
  const known = new Set(bookings.map((b) => b.id));
  const older = await getBookingsById(db, recent.map((p) => p.booking_id).filter((x) => !known.has(x)));
  const [olderCustomers, olderTrips] = await Promise.all([
    getCustomers(db, older.map((b) => b.customer_id)),
    getTrips(db, older.map((b) => b.trip_id)),
  ]);
  const payments = recent.map((p) => {
    const b = bookings.find((x) => x.id === p.booking_id) ?? older.find((x) => x.id === p.booking_id);
    const c = b && (customers.get(b.customer_id) ?? olderCustomers.get(b.customer_id));
    const trip = b && (trips.find((x) => x.id === b.trip_id) ?? olderTrips.get(b.trip_id));
    return { ...p, who: c ? `${c.last_name} ${c.first_name}` : "—", trip: trip?.name ?? "—" };
  });

  const alerts: Alert[] = [];
  let travellers = 0, readyCount = 0, notReady = 0, balance = 0;
  const views: TripView[] = trips.map((t) => {
    const umrah = details.get(t.id);
    const upcoming = t.departure_date >= today;
    const isUmrah = t.kind === "umrah";
    const holy = isUmrah || t.kind === "hajj";
    const refs = isUmrah && upcoming ? missingReferences(umrah) : [];
    for (const which of refs) alerts.push({ kind: "ref", tripId: t.id, tripName: t.name, which, departure: t.departure_date });
    const mine = bookings.filter((b) => b.trip_id === t.id);
    let ready = 0;
    for (const b of mine) {
      balance += Math.max(0, b.price - (paid.get(b.id) ?? 0));
      const c = customers.get(b.customer_id);
      if (!c || !upcoming) continue;
      travellers++;
      const issues = holy ? blockingIssues(c, t.departure_date) : [];
      if (issues.length) {
        notReady++;
        for (const issue of issues)
          alerts.push({ kind: "pilgrim", tripId: t.id, tripName: t.name, name: `${c.last_name} ${c.first_name}`, issue, departure: t.departure_date });
      } else {
        ready++;
        readyCount++;
      }
    }
    return { ...t, umrah, visa: isUmrah ? visaWindow(t.departure_date, today) : null, booked: mine.length, ready, missingRefs: refs };
  });

  alerts.sort((a, b) => (a.departure < b.departure ? -1 : 1));
  const nextVisa = views
    .filter((v) => v.visa && (v.visa.state === "future" || v.visa.state === "open"))
    .sort((a, b) => (a.visa!.opens < b.visa!.opens ? -1 : 1))[0];

  return { session, today, trips: views, alerts, travellers, readyCount, notReady, balance, nextVisa, payments };
});
