import type { Db } from "@/shared/supabase/server";

export type BookingRow = { id: string; trip_id: string; customer_id: string; price: number; returned_at: string | null };

export async function confirmedForTrips(db: Db, tripIds: string[]): Promise<BookingRow[]> {
  if (!tripIds.length) return [];
  const { data, error } = await db
    .from("bookings")
    .select("id, trip_id, customer_id, price, returned_at")
    .in("trip_id", tripIds)
    .eq("status", "confirmed");
  if (error) throw error;
  return (data ?? []).map((b) => ({ ...b, price: Number(b.price) }) as BookingRow);
}
