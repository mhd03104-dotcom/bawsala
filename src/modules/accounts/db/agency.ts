import type { Db } from "@/shared/supabase/server";

export type Agency = {
  id: string;
  name: string;
  country: string;
  currency: string;
  license_no: string | null;
  time_zone: string;
  /** The signed-in user's role in this agency. */
  role: Role;
};
export type Role = "owner" | "staff";

/** The first agency the signed-in user belongs to (one agency per user in v1). */
export async function firstAgencyOf(db: Db, userId: string): Promise<Agency | null> {
  const { data, error } = await db
    .from("agency_members")
    .select("role, agencies(id, name, country, currency, license_no, time_zone)")
    .eq("user_id", userId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  const a = data?.agencies as unknown as Omit<Agency, "role"> | Omit<Agency, "role">[] | null | undefined;
  const agency = Array.isArray(a) ? a[0] : a;
  return agency ? { ...agency, role: data!.role as Role } : null;
}

export async function updateAgency(db: Db, id: string, a: { name: string; license_no: string | null }) {
  const { data, error } = await db.from("agencies").update(a).eq("id", id).select("id");
  if (error) throw error;
  // Row-level security silently updates nothing for non-owners.
  return (data ?? []).length > 0;
}
