import "server-only";
import { requireAgency } from "@/modules/accounts";
import { getAllConfirmedBookings } from "@/modules/bookings";
import { getCustomers } from "@/modules/customers";
import { paidByBooking } from "@/modules/finance";
import { getTrips } from "@/modules/trips";

/** One row per booking, not per pilgrim: someone who travels twice can owe money on both trips. */
export async function getBalances() {
  const { db, agency } = await requireAgency();
  const bookings = await getAllConfirmedBookings(db, agency.id);
  const [customers, trips, paid] = await Promise.all([
    getCustomers(db, bookings.map((b) => b.customer_id)),
    getTrips(db, bookings.map((b) => b.trip_id)),
    paidByBooking(db, bookings.map((b) => b.id)),
  ]);
  const rows = bookings
    .map((booking) => {
      const got = paid.get(booking.id) ?? 0;
      return {
        booking,
        customer: customers.get(booking.customer_id)!,
        trip: trips.get(booking.trip_id) ?? null,
        paid: got,
        balance: Math.max(0, booking.price - got),
      };
    })
    .filter((r) => r.customer)
    .sort((a, b) => b.balance - a.balance || a.customer.last_name.localeCompare(b.customer.last_name));
  return { agency, rows };
}
