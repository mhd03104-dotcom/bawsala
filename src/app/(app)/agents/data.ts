import "server-only";
import { requireAgency } from "@/modules/accounts";
import { getSubagents } from "@/modules/subagents";
import { getSubagentBookings } from "@/modules/bookings";
import { getCustomers } from "@/modules/customers";
import { getTrips } from "@/modules/trips";
import { paidByBooking } from "@/modules/finance";

export async function getAgentsOverview() {
  const { db, agency } = await requireAgency();
  const [agents, bookings] = await Promise.all([getSubagents(db, agency.id), getSubagentBookings(db, agency.id)]);
  const [customers, trips, paid] = await Promise.all([
    getCustomers(db, bookings.map((b) => b.customer_id)),
    getTrips(db, [...new Set(bookings.map((b) => b.trip_id))]),
    paidByBooking(db, bookings.map((b) => b.id)),
  ]);
  return {
    agency,
    agents: agents.map((a) => {
      const mine = bookings
        .filter((b) => b.subagent_id === a.id)
        .map((b) => ({
          booking: b,
          customer: customers.get(b.customer_id) ?? null,
          trip: trips.get(b.trip_id) ?? null,
          paid: paid.get(b.id) ?? 0,
        }));
      return {
        agent: a,
        rows: mine,
        owed: a.commission * mine.length,
        unpaid: mine.reduce((s, r) => s + Math.max(0, r.booking.price - r.paid), 0),
      };
    }),
  };
}
