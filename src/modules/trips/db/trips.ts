import type { Db } from "@/shared/supabase/server";
import { selectAll, selectIn } from "@/shared/supabase/batch";
import type { NewTrip, Trip } from "../domain/trip";

const COLS = "id, agency_id, kind, name, departure_date, return_date, capacity, price, currency, flight";

export async function insertTrip(db: Db, agencyId: string, currency: string, t: NewTrip): Promise<Trip> {
  const { data, error } = await db
    .from("trips")
    .insert({ ...t, agency_id: agencyId, currency })
    .select(COLS)
    .single();
  if (error) throw error;
  return data as Trip;
}

/** Trips that have not come back yet, soonest first. */
export async function listCurrent(db: Db, agencyId: string, today: string): Promise<Trip[]> {
  const { data, error } = await db
    .from("trips")
    .select(COLS)
    .eq("agency_id", agencyId)
    .gte("return_date", today)
    .order("departure_date");
  if (error) throw error;
  return (data ?? []).map((r) => ({ ...r, price: Number(r.price) }) as Trip);
}

export async function byIds(db: Db, ids: string[]): Promise<Map<string, Trip>> {
  if (!ids.length) return new Map();
  const data = await selectIn(ids, (c, from, to) => db.from("trips").select(COLS).in("id", c).order("id").range(from, to));
  return new Map(data.map((r) => [r.id as string, { ...r, price: Number(r.price) } as Trip]));
}

/** Trips leaving between two dates, both included (activity reports). */
export async function departingBetween(db: Db, agencyId: string, from: string, to: string): Promise<Trip[]> {
  const data = await selectAll((a, b) =>
    db.from("trips").select(COLS).eq("agency_id", agencyId).gte("departure_date", from).lte("departure_date", to).order("departure_date").order("id").range(a, b),
  );
  return data.map((r) => ({ ...r, price: Number(r.price) }) as Trip);
}

/** Trips that have left, newest first, back to `since` (return check-in). */
export async function listDeparted(db: Db, agencyId: string, today: string, since: string): Promise<Trip[]> {
  const { data, error } = await db
    .from("trips")
    .select(COLS)
    .eq("agency_id", agencyId)
    .lte("departure_date", today)
    .gte("return_date", since)
    .order("departure_date", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => ({ ...r, price: Number(r.price) }) as Trip);
}

export async function update(db: Db, id: string, t: NewTrip) {
  const { error } = await db.from("trips").update(t).eq("id", id);
  if (error) throw error;
}

export async function remove(db: Db, id: string) {
  const { error } = await db.from("trips").delete().eq("id", id);
  if (error) throw error;
}
