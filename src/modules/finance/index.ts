/**
 * Finance module (core). Owns: payments.
 * Payments are a ledger: added, never edited. Each one gets a receipt number.
 */
export { paidByBooking, latest as latestPayments, type PaymentRow } from "./db/payments";
