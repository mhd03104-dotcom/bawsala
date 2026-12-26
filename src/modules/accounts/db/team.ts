import type { Db } from "@/shared/supabase/server";
import type { Role } from "./agency";

export type Member = { user_id: string; role: Role; full_name: string | null; email: string | null; joined_at: string; removed: boolean };
export type Invite = { id: string; full_name: string; expires_at: string };

/** Everyone who works or worked at the agency. Emails are only filled in for the owner. */
export async function team(db: Db, agencyId: string): Promise<Member[]> {
  const { data, error } = await db.rpc("agency_team", { p_agency: agencyId });
  if (error) throw error;
  return (data ?? []) as Member[];
}

export async function pendingInvites(db: Db, agencyId: string): Promise<Invite[]> {
  const { data, error } = await db
    .from("agency_invites")
    .select("id, full_name, expires_at")
    .eq("agency_id", agencyId)
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at");
  if (error) throw error;
  return (data ?? []) as Invite[];
}

export async function inviteInfo(db: Db, token: string): Promise<{ agency_name: string; full_name: string } | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const { data, error } = await db.rpc("invite_info", { p_token: token });
  if (error) throw error;
  return data?.[0] ?? null;
}
