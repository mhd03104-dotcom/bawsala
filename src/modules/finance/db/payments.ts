import type { Db } from "@/shared/supabase/server";
import { selectIn } from "@/shared/supabase/batch";

export type PaymentRow = { id: string; booking_id: string; amount: number; method: string; paid_at: string; receipt_no: number; created_by: string | null };
const COLS = "id, booking_id, amount, method, paid_at, receipt_no, created_by";
const num = (p: Record<string, unknown>) => ({ ...p, amount: Number(p.amount) }) as PaymentRow;

export async function paidByBooking(db: Db, bookingIds: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!bookingIds.length) return out;
  const data = await selectIn(bookingIds, (ids, from, to) =>
    db.from("payments").select("booking_id, amount").in("booking_id", ids).order("id").range(from, to),
  );
  for (const p of data) out.set(p.booking_id, (out.get(p.booking_id) ?? 0) + Number(p.amount));
  return out;
}

export async function latest(db: Db, agencyId: string, limit = 6): Promise<PaymentRow[]> {
  const { data, error } = await db
    .from("payments")
    .select(COLS)
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []).map(num);
}

export async function forBookings(db: Db, bookingIds: string[]): Promise<PaymentRow[]> {
  if (!bookingIds.length) return [];
  const data = await selectIn(bookingIds, (ids, from, to) =>
    db.from("payments").select(COLS).in("booking_id", ids).order("created_at").order("id").range(from, to),
  );
  return data.map(num);
}

export async function byId(db: Db, id: string): Promise<PaymentRow | null> {
  const { data, error } = await db.from("payments").select(COLS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? num(data) : null;
}

export async function insert(db: Db, agencyId: string, p: { booking_id: string; amount: number; method: string }) {
  const { data, error } = await db.from("payments").insert({ ...p, agency_id: agencyId }).select(COLS).single();
  if (error) throw error;
  return num(data);
}
