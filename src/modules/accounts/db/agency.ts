import type { Db } from "@/shared/supabase/server";

export type Agency = {
  id: string;
  name: string;
  country: string;
  currency: string;
  license_no: string | null;
  time_zone: string;
};

/** The first agency the signed-in user belongs to (one agency per user in v1). */
export async function firstAgencyOf(db: Db, userId: string): Promise<Agency | null> {
  const { data, error } = await db
    .from("agency_members")
    .select("agencies(id, name, country, currency, license_no, time_zone)")
    .eq("user_id", userId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  const a = data?.agencies as unknown as Agency | Agency[] | null | undefined;
  return (Array.isArray(a) ? a[0] : a) ?? null;
}
