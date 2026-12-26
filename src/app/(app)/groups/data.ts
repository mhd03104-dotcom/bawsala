import "server-only";
import { cache } from "react";
import { requireAgency } from "@/modules/accounts";
import { getTrips, type Trip } from "@/modules/trips";
import { getConfirmedBookings, type BookingRow } from "@/modules/bookings";
import { getCustomers, type CustomerFile } from "@/modules/customers";
import { paidByBooking } from "@/modules/finance";
import { getSubagents, type Subagent } from "@/modules/subagents";
import { blockingIssues, getTripDetails, missingReferences, visaWindow, type ReadinessIssue, type RoomGuest, type UmrahDetails, type VisaWindow } from "@/modules/umrah";
import { todayISO } from "@/shared/utils/dates";
import { isId } from "@/shared/utils/ids";

export type GroupPilgrim = {
  booking: BookingRow;
  customer: CustomerFile;
  paid: number;
  balance: number;
  issues: ReadinessIssue[];
  subagent: Subagent | null;
};

/** Everything a group page needs, composed from modules' public functions. */
export const getGroup = cache(async (id: string) => {
  if (!isId(id)) return null;
  const { db, agency } = await requireAgency();
  const today = todayISO(agency.time_zone);
  const trip = (await getTrips(db, [id])).get(id) as Trip | undefined;
  if (!trip) return null;
  const [detailsMap, bookings, subagents] = await Promise.all([getTripDetails(db, [id]), getConfirmedBookings(db, [id]), getSubagents(db, agency.id)]);
  const [customers, paid] = await Promise.all([
    getCustomers(db, bookings.map((b) => b.customer_id)),
    paidByBooking(db, bookings.map((b) => b.id)),
  ]);
  const umrah: UmrahDetails | undefined = detailsMap.get(id);
  const holy = trip.kind === "umrah" || trip.kind === "hajj";
  const upcoming = trip.departure_date >= today;
  const pilgrims: GroupPilgrim[] = bookings
    .map((b) => {
      const customer = customers.get(b.customer_id)!;
      const p = paid.get(b.id) ?? 0;
      return {
        booking: b,
        customer,
        paid: p,
        balance: Math.max(0, b.price - p),
        issues: holy && upcoming ? blockingIssues(customer, trip.departure_date) : [],
        subagent: subagents.find((s) => s.id === b.subagent_id) ?? null,
      };
    })
    .filter((p) => p.customer)
    .sort((a, b) => (a.customer.family_key ?? "~" + a.customer.last_name).localeCompare(b.customer.family_key ?? "~" + b.customer.last_name));

  const guests: RoomGuest[] = pilgrims.map((p) => ({
    id: p.booking.id,
    name: `${p.customer.last_name} ${p.customer.first_name}`,
    sex: p.customer.sex,
    family: p.customer.family_key,
    roomSize: p.booking.room_size,
  }));

  const visa: VisaWindow | null = trip.kind === "umrah" ? visaWindow(trip.departure_date, today) : null;
  return {
    agency,
    today,
    trip,
    umrah,
    holy,
    upcoming,
    returned: trip.return_date < today || trip.departure_date < today,
    visa,
    missingRefs: trip.kind === "umrah" && upcoming ? missingReferences(umrah) : [],
    pilgrims,
    guests,
    subagents,
  };
});
