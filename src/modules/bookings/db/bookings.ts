import type { Db } from "@/shared/supabase/server";

export type BookingRow = {
  id: string;
  trip_id: string;
  customer_id: string;
  subagent_id: string | null;
  room_size: number;
  price: number;
  returned_at: string | null;
};
const COLS = "id, trip_id, customer_id, subagent_id, room_size, price, returned_at";
const num = (b: Record<string, unknown>) => ({ ...b, price: Number(b.price) }) as BookingRow;

export async function confirmedForTrips(db: Db, tripIds: string[]): Promise<BookingRow[]> {
  if (!tripIds.length) return [];
  const { data, error } = await db.from("bookings").select(COLS).in("trip_id", tripIds).eq("status", "confirmed");
  if (error) throw error;
  return (data ?? []).map(num);
}

export async function forCustomer(db: Db, customerId: string): Promise<BookingRow[]> {
  const { data, error } = await db
    .from("bookings")
    .select(COLS)
    .eq("customer_id", customerId)
    .eq("status", "confirmed")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(num);
}

export async function byId(db: Db, id: string): Promise<BookingRow | null> {
  const { data, error } = await db.from("bookings").select(COLS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? num(data) : null;
}

export async function insert(
  db: Db,
  agencyId: string,
  b: { trip_id: string; customer_id: string; room_size: number; price: number; subagent_id: string | null },
): Promise<BookingRow> {
  const { data, error } = await db.from("bookings").insert({ ...b, agency_id: agencyId }).select(COLS).single();
  if (error) throw error;
  return num(data);
}

export async function forCustomers(db: Db, customerIds: string[]): Promise<BookingRow[]> {
  if (!customerIds.length) return [];
  const { data, error } = await db
    .from("bookings")
    .select(COLS)
    .in("customer_id", customerIds)
    .eq("status", "confirmed")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(num);
}

export async function setReturned(db: Db, id: string, returned: boolean) {
  const { error } = await db.from("bookings").update({ returned_at: returned ? new Date().toISOString() : null }).eq("id", id);
  if (error) throw error;
}

export async function setSubagent(db: Db, id: string, subagentId: string | null) {
  const { error } = await db.from("bookings").update({ subagent_id: subagentId }).eq("id", id);
  if (error) throw error;
}

export async function forSubagents(db: Db, agencyId: string): Promise<BookingRow[]> {
  const { data, error } = await db
    .from("bookings")
    .select(COLS)
    .eq("agency_id", agencyId)
    .eq("status", "confirmed")
    .not("subagent_id", "is", null);
  if (error) throw error;
  return (data ?? []).map(num);
}

/** Every booking of a customer, cancelled ones included (for the pilgrim file). */
export async function allForCustomer(db: Db, customerId: string): Promise<(BookingRow & { status: string })[]> {
  const { data, error } = await db
    .from("bookings")
    .select(COLS + ", status")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((b) => ({ ...num(b as unknown as Record<string, unknown>), status: (b as unknown as { status: string }).status }));
}

export async function countForTrip(db: Db, tripId: string): Promise<number> {
  const { count, error } = await db.from("bookings").select("id", { count: "exact", head: true }).eq("trip_id", tripId);
  if (error) throw error;
  return count ?? 0;
}

export async function patch(db: Db, id: string, p: { room_size?: number; price?: number; status?: "confirmed" | "cancelled" }) {
  const { error } = await db.from("bookings").update(p).eq("id", id);
  if (error) throw error;
}
