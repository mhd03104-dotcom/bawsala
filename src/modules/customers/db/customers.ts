import type { Db } from "@/shared/supabase/server";
import type { DocumentFlag, NewCustomer } from "../domain/customer";

const COLS =
  "id, first_name, last_name, first_name_ar, last_name_ar, sex, birth_date, phone, passport_no, passport_expiry, photo_ok, vaccine_ok, family_key";

export type CustomerFile = NewCustomer & { id: string };

export async function byIds(db: Db, ids: string[]): Promise<Map<string, CustomerFile>> {
  if (!ids.length) return new Map();
  const { data, error } = await db.from("customers").select(COLS).in("id", ids);
  if (error) throw error;
  return new Map((data ?? []).map((c) => [c.id as string, c as CustomerFile]));
}

export async function byId(db: Db, id: string): Promise<CustomerFile | null> {
  const { data, error } = await db.from("customers").select(COLS).eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as CustomerFile) ?? null;
}

/** All customers of the agency, optionally matching a name or passport number. */
export async function search(db: Db, agencyId: string, q: string): Promise<CustomerFile[]> {
  let query = db.from("customers").select(COLS).eq("agency_id", agencyId).order("last_name").limit(500);
  const term = q.trim().replace(/[%,()]/g, " ").trim();
  if (term) {
    const like = `%${term}%`;
    query = query.or(
      `last_name.ilike.${like},first_name.ilike.${like},passport_no.ilike.${like},last_name_ar.ilike.${like},first_name_ar.ilike.${like},phone.ilike.${like}`,
    );
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as CustomerFile[];
}

export async function insert(db: Db, agencyId: string, c: NewCustomer): Promise<CustomerFile> {
  const { data, error } = await db.from("customers").insert({ ...c, agency_id: agencyId }).select(COLS).single();
  if (error) throw error;
  return data as CustomerFile;
}

export async function setFlag(db: Db, id: string, flag: DocumentFlag, value: boolean) {
  const { error } = await db.from("customers").update({ [flag]: value }).eq("id", id);
  if (error) throw error;
}

export async function update(db: Db, id: string, c: NewCustomer) {
  const { error } = await db.from("customers").update(c).eq("id", id);
  if (error) throw error;
}

export async function remove(db: Db, id: string) {
  const { error } = await db.from("customers").delete().eq("id", id);
  if (error) throw error;
}
