/**
 * Bookings module (core). Owns: bookings.
 * Links a customer to a trip: room type, price, who sold it, return check-in.
 */
import type { Db } from "@/shared/supabase/server";
import { emit } from "@/shared/events";
import { insert, setReturned, type BookingRow } from "./db/bookings";

export {
  confirmedForTrips as getConfirmedBookings,
  forCustomer as getCustomerBookings,
  forCustomers as getBookingsForCustomers,
  setSubagent as setBookingSubagent,
  forSubagents as getSubagentBookings,
  byId as getBooking,
  type BookingRow,
} from "./db/bookings";

export const ROOM_SIZES = [4, 3, 2, 1] as const;
export type BookingError = "room" | "price" | "duplicate" | "saved";

export async function bookCustomer(
  db: Db,
  agencyId: string,
  b: { trip_id: string; customer_id: string; room_size: number; price: number; subagent_id?: string | null },
): Promise<{ ok: true; booking: BookingRow } | { ok: false; error: BookingError }> {
  if (!(ROOM_SIZES as readonly number[]).includes(b.room_size)) return { ok: false, error: "room" };
  if (!Number.isFinite(b.price) || b.price < 0) return { ok: false, error: "price" };
  try {
    return { ok: true, booking: await insert(db, agencyId, { ...b, subagent_id: b.subagent_id ?? null }) };
  } catch (err) {
    if ((err as { code?: string }).code === "23505") return { ok: false, error: "duplicate" };
    console.error("[bookings] insert failed", err);
    return { ok: false, error: "saved" };
  }
}

/** Return check-in: marks a pilgrim as back home (or undoes it). */
export async function markReturned(db: Db, agencyId: string, bookingId: string, returned: boolean) {
  await setReturned(db, bookingId, returned);
  if (returned) await emit("booking.returned", { agencyId, bookingId });
}
