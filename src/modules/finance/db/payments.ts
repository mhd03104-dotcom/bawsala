import type { Db } from "@/shared/supabase/server";

export type PaymentRow = { id: string; booking_id: string; amount: number; method: string; paid_at: string; receipt_no: number };

export async function paidByBooking(db: Db, bookingIds: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!bookingIds.length) return out;
  const { data, error } = await db.from("payments").select("booking_id, amount").in("booking_id", bookingIds);
  if (error) throw error;
  for (const p of data ?? []) out.set(p.booking_id, (out.get(p.booking_id) ?? 0) + Number(p.amount));
  return out;
}

export async function latest(db: Db, agencyId: string, limit = 6): Promise<PaymentRow[]> {
  const { data, error } = await db
    .from("payments")
    .select("id, booking_id, amount, method, paid_at, receipt_no")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map((p) => ({ ...p, amount: Number(p.amount) }) as PaymentRow);
}
