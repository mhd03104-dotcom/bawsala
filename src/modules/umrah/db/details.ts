import type { Db } from "@/shared/supabase/server";
import { selectIn } from "@/shared/supabase/batch";

export type UmrahDetails = {
  trip_id: string;
  makkah_hotel: string | null;
  madinah_hotel: string | null;
  brn_makkah: string | null;
  brn_madinah: string | null;
  guide: string | null;
};

export async function upsertDetails(db: Db, agencyId: string, d: UmrahDetails) {
  const { error } = await db.from("umrah_trip_details").upsert({ ...d, agency_id: agencyId });
  if (error) throw error;
}

export async function detailsFor(db: Db, tripIds: string[]): Promise<Map<string, UmrahDetails>> {
  if (!tripIds.length) return new Map();
  const data = await selectIn(tripIds, (ids, from, to) =>
    db
      .from("umrah_trip_details")
      .select("trip_id, makkah_hotel, madinah_hotel, brn_makkah, brn_madinah, guide")
      .in("trip_id", ids)
      .order("trip_id")
      .range(from, to),
  );
  return new Map(data.map((r) => [r.trip_id as string, r as UmrahDetails]));
}
