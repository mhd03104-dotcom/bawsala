import type { Db } from "@/shared/supabase/server";
import { selectAll, selectIn } from "@/shared/supabase/batch";
import type { DocumentFlag, NewCustomer } from "../domain/customer";

const COLS =
  "id, first_name, last_name, first_name_ar, last_name_ar, sex, birth_date, phone, nationality, passport_no, passport_expiry, photo_ok, vaccine_ok, family_key";

export type CustomerFile = NewCustomer & { id: string };

export async function byIds(db: Db, ids: string[]): Promise<Map<string, CustomerFile>> {
  if (!ids.length) return new Map();
  const data = await selectIn(ids, (c, from, to) => db.from("customers").select(COLS).in("id", c).order("id").range(from, to));
  return new Map(data.map((c) => [c.id as string, c as CustomerFile]));
}

export async function byId(db: Db, id: string): Promise<CustomerFile | null> {
  const { data, error } = await db.from("customers").select(COLS).eq("id", id).maybeSingle();
  if (error) throw error;
  return (data as CustomerFile) ?? null;
}

/** All customers of the agency, optionally matching names, passport or phone. Every word must match somewhere, so "saadi karim" works. */
export async function search(db: Db, agencyId: string, q: string): Promise<CustomerFile[]> {
  const words = q.replace(/[%,()"\\*]/g, " ").split(/\s+/).filter(Boolean).slice(0, 5);
  const data = await selectAll((from, to) => {
    let query = db.from("customers").select(COLS).eq("agency_id", agencyId);
    for (const w of words) {
      const like = `%${w}%`;
      query = query.or(
        ["last_name", "first_name", "passport_no", "last_name_ar", "first_name_ar", "phone"].map((c) => `${c}.ilike.${like}`).join(","),
      );
    }
    return query.order("last_name").order("id").range(from, to);
  });
  return data as CustomerFile[];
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
