import "server-only";
import { getTeam, requireAgency } from "@/modules/accounts";
import { searchCustomers, getCustomer, type CustomerFile } from "@/modules/customers";
import { getAllCustomerBookings, getBookingsForCustomers, type BookingRow } from "@/modules/bookings";
import { getPilgrimFiles } from "@/modules/documents";
import { getTrips, listCurrentTrips, type Trip } from "@/modules/trips";
import { paidByBooking, getPaymentsForBookings, type PaymentRow } from "@/modules/finance";
import { blockingIssues, type ReadinessIssue } from "@/modules/umrah";
import { todayISO } from "@/shared/utils/dates";
import { isId } from "@/shared/utils/ids";

export type PilgrimIssue = ReadinessIssue | "balance";
export type PilgrimRow = {
  customer: CustomerFile;
  booking: BookingRow | null;
  trip: Trip | null;
  paid: number;
  balance: number;
  issues: PilgrimIssue[];
  /** True when the trip has already left: readiness no longer applies. */
  past: boolean;
};

function rowFor(customer: CustomerFile, bookings: BookingRow[], trips: Map<string, Trip>, paid: Map<string, number>, today: string): PilgrimRow {
  // The booking that matters is the next trip; otherwise the latest one.
  const sorted = bookings
    .filter((b) => trips.has(b.trip_id))
    .sort((a, b) => (trips.get(a.trip_id)!.departure_date < trips.get(b.trip_id)!.departure_date ? -1 : 1));
  const booking = sorted.find((b) => trips.get(b.trip_id)!.departure_date >= today) ?? sorted.at(-1) ?? null;
  const trip = booking ? trips.get(booking.trip_id)! : null;
  const p = booking ? (paid.get(booking.id) ?? 0) : 0;
  const balance = booking ? Math.max(0, booking.price - p) : 0;
  const past = !!trip && trip.departure_date < today;
  const issues: PilgrimIssue[] =
    trip && !past ? [...(trip.kind === "umrah" || trip.kind === "hajj" ? blockingIssues(customer, trip.departure_date) : [])] : [];
  if (balance > 0 && !past) issues.push("balance");
  return { customer, booking, trip, paid: p, balance, issues, past };
}

export async function listPilgrims(q: string) {
  const { db, agency } = await requireAgency();
  const today = todayISO(agency.time_zone);
  const customers = await searchCustomers(db, agency.id, q);
  const bookings = await getBookingsForCustomers(db, customers.map((c) => c.id));
  const [trips, paid] = await Promise.all([
    getTrips(db, [...new Set(bookings.map((b) => b.trip_id))]),
    paidByBooking(db, bookings.map((b) => b.id)),
  ]);
  const rows = customers.map((c) => rowFor(c, bookings.filter((b) => b.customer_id === c.id), trips, paid, today));
  return { agency, today, rows };
}

export async function getPilgrim(id: string) {
  if (!isId(id)) return null;
  const { db, agency } = await requireAgency();
  const today = todayISO(agency.time_zone);
  const customer = await getCustomer(db, id);
  if (!customer) return null;
  const all = await getAllCustomerBookings(db, id);
  const bookings = all.filter((b) => b.status === "confirmed");
  const [trips, paid, payments, openTrips, team, files] = await Promise.all([
    getTrips(db, all.map((b) => b.trip_id)),
    paidByBooking(db, all.map((b) => b.id)),
    getPaymentsForBookings(db, all.map((b) => b.id)),
    listCurrentTrips(db, agency.id, today),
    getTeam(db, agency.id),
    getPilgrimFiles(db, id),
  ]);
  const row = rowFor(customer, bookings, trips, paid, today);
  const bookedTripIds = new Set(all.map((b) => b.trip_id));
  return {
    agency,
    today,
    row,
    files,
    bookings: all.map((b) => ({ booking: b, cancelled: b.status === "cancelled", trip: trips.get(b.trip_id) ?? null, paid: paid.get(b.id) ?? 0 })),
    payments: payments as PaymentRow[],
    /** Who recorded each payment, once the agency has more than one person. */
    authors: team.length > 1 ? new Map(team.map((m) => [m.user_id, m.full_name ?? (m.role === "owner" ? "owner" : null)])) : null,
    availableTrips: openTrips.filter((t) => t.departure_date >= today && !bookedTripIds.has(t.id)),
  };
}
