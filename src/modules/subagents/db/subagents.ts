import type { Db } from "@/shared/supabase/server";
import type { NewSubagent, Subagent } from "../domain/subagent";

const COLS = "id, name, city, phone, commission";
const num = (r: Record<string, unknown>) => ({ ...r, commission: Number(r.commission) }) as Subagent;

export async function list(db: Db, agencyId: string): Promise<Subagent[]> {
  const { data, error } = await db.from("subagents").select(COLS).eq("agency_id", agencyId).order("name");
  if (error) throw error;
  return (data ?? []).map(num);
}

export async function insert(db: Db, agencyId: string, a: NewSubagent): Promise<Subagent> {
  const { data, error } = await db.from("subagents").insert({ ...a, agency_id: agencyId }).select(COLS).single();
  if (error) throw error;
  return num(data);
}

export async function update(db: Db, id: string, a: NewSubagent) {
  const { error } = await db.from("subagents").update(a).eq("id", id);
  if (error) throw error;
}

export async function remove(db: Db, id: string) {
  const { error } = await db.from("subagents").delete().eq("id", id);
  if (error) throw error;
}
