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
export type PaymentError = "amount" | "tooMuch" | "method" | "saved" | "notEnabled";

/** Records a payment. It can't be more than what is still owed on the booking. */
export async function recordPayment(
  db: Db,
  agencyId: string,
  p: { booking_id: string; amount: number; method: string },
): Promise<{ ok: true; payment: PaymentRow } | { ok: false; error: PaymentError }> {
  if (!Number.isFinite(p.amount) || p.amount <= 0) return { ok: false, error: "amount" };
  if (!(METHODS as readonly string[]).includes(p.method)) return { ok: false, error: "method" };
  try {
    const [booking, paidMap] = await Promise.all([getBooking(db, p.booking_id), paidByBooking(db, [p.booking_id])]);
    if (!booking) return { ok: false, error: "saved" };
    const paid = paidMap.get(booking.id) ?? 0;
    if (p.amount > booking.price - paid + 0.001) return { ok: false, error: "tooMuch" };
    const payment = await insert(db, agencyId, p);
    await emit("payment.recorded", { agencyId, bookingId: p.booking_id, amount: p.amount });
    return { ok: true, payment };
  } catch (err) {
    console.error("[finance] payment failed", err);
    return { ok: false, error: "saved" };
  }
}

/**
 * Records a refund: a negative ledger entry, never an edit or deletion of a payment.
 * It can't be more than what has been paid on the booking.
 */
export async function recordRefund(
  db: Db,
  agencyId: string,
  p: { booking_id: string; amount: number; method: string },
): Promise<{ ok: true; payment: PaymentRow } | { ok: false; error: PaymentError }> {
  if (!Number.isFinite(p.amount) || p.amount <= 0) return { ok: false, error: "amount" };
  if (!(METHODS as readonly string[]).includes(p.method)) return { ok: false, error: "method" };
  try {
    const paid = (await paidByBooking(db, [p.booking_id])).get(p.booking_id) ?? 0;
    if (p.amount > paid + 0.001) return { ok: false, error: "tooMuch" };
    const payment = await insert(db, agencyId, { ...p, amount: -p.amount });
    return { ok: true, payment };
  } catch (err) {
    // 23514 = check violation: the refunds migration (0004) hasn't been run on this database yet.
    if ((err as { code?: string }).code === "23514") return { ok: false, error: "notEnabled" };
    console.error("[finance] refund failed", err);
    return { ok: false, error: "saved" };
  }
}
