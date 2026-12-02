import type { Db } from "@/shared/supabase/server";

export type CustomerFile = {
  id: string;
  first_name: string;
  last_name: string;
  sex: "M" | "F";
  passport_no: string | null;
  passport_expiry: string | null;
  photo_ok: boolean;
  vaccine_ok: boolean;
};

export async function byIds(db: Db, ids: string[]): Promise<Map<string, CustomerFile>> {
  if (!ids.length) return new Map();
  const { data, error } = await db
    .from("customers")
    .select("id, first_name, last_name, sex, passport_no, passport_expiry, photo_ok, vaccine_ok")
    .in("id", ids);
  if (error) throw error;
  return new Map((data ?? []).map((c) => [c.id as string, c as CustomerFile]));
}
