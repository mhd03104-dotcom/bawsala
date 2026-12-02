/**
 * Finance module (core). Owns: payments.
 * Payments are a ledger: added, never edited. Each one gets a receipt number.
 */
import { emit } from "@/shared/events";
import type { Db } from "@/shared/supabase/server";
import { getBooking } from "@/modules/bookings";
import { insert, paidByBooking, type PaymentRow } from "./db/payments";

export {
  paidByBooking,
  latest as latestPayments,
  forBookings as getPaymentsForBookings,
  byId as getPayment,
  type PaymentRow,
} from "./db/payments";

export const METHODS = ["cash", "ccp", "transfer", "card", "other"] as const;
export type PaymentError = "amount" | "tooMuch" | "method" | "saved";

/** Records a payment. It can't be more than what is still owed on the booking. */
export async function recordPayment(
  db: Db,
  agencyId: string,
  p: { booking_id: string; amount: number; method: string },
): Promise<{ ok: true; payment: PaymentRow } | { ok: false; error: PaymentError }> {
  if (!Number.isFinite(p.amount) || p.amount <= 0) return { ok: false, error: "amount" };
  if (!(METHODS as readonly string[]).includes(p.method)) return { ok: false, error: "method" };
  try {
    const booking = await getBooking(db, p.booking_id);
    if (!booking) return { ok: false, error: "saved" };
    const paid = (await paidByBooking(db, [booking.id])).get(booking.id) ?? 0;
    if (p.amount > booking.price - paid + 0.001) return { ok: false, error: "tooMuch" };
    const payment = await insert(db, agencyId, p);
    await emit("payment.recorded", { agencyId, bookingId: p.booking_id, amount: p.amount });
    return { ok: true, payment };
  } catch (err) {
    console.error("[finance] payment failed", err);
    return { ok: false, error: "saved" };
  }
}
