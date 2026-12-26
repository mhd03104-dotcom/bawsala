import type { Db } from "@/shared/supabase/server";
import type { FileKind, FileMime } from "../domain/file";

const BUCKET = "pilgrim-files";
const COLS = "id, customer_id, kind, path, mime, size, uploaded_at";

export type PilgrimFile = {
  id: string;
  customer_id: string;
  kind: FileKind;
  path: string;
  mime: FileMime;
  size: number;
  uploaded_at: string;
};

export async function forCustomer(db: Db, customerId: string): Promise<PilgrimFile[]> {
  const { data, error } = await db.from("customer_files").select(COLS).eq("customer_id", customerId);
  if (error) throw error;
  return (data ?? []) as PilgrimFile[];
}

export async function one(db: Db, customerId: string, kind: FileKind): Promise<PilgrimFile | null> {
  const { data, error } = await db.from("customer_files").select(COLS).eq("customer_id", customerId).eq("kind", kind).maybeSingle();
  if (error) throw error;
  return data as PilgrimFile | null;
}

/** Adds the file to the pilgrim's folder, or replaces the one already there. */
export async function save(
  db: Db,
  f: { agency_id: string; customer_id: string; kind: FileKind; path: string; mime: FileMime; size: number; uploaded_by: string },
) {
  const { error } = await db
    .from("customer_files")
    .upsert({ ...f, uploaded_at: new Date().toISOString() }, { onConflict: "customer_id,kind" });
  if (error) throw error;
}

/** Row-level security silently deletes nothing for non-owners. */
export async function unlist(db: Db, id: string): Promise<boolean> {
  const { data, error } = await db.from("customer_files").delete().eq("id", id).select("id");
  if (error) throw error;
  return (data ?? []).length > 0;
}

export async function store(db: Db, path: string, bytes: Uint8Array, mime: FileMime) {
  const { error } = await db.storage.from(BUCKET).upload(path, bytes, { contentType: mime });
  if (error) throw error;
}

export async function read(db: Db, path: string): Promise<Blob> {
  const { data, error } = await db.storage.from(BUCKET).download(path);
  if (error) throw error;
  return data;
}

/** Erases stored files that no pilgrim uses any more. A failure is logged: nobody can reach the file from the app. */
export async function erase(db: Db, paths: string[]) {
  if (!paths.length) return;
  const { data, error } = await db.storage.from(BUCKET).remove(paths);
  if (error || (data ?? []).length < paths.length) console.error("[documents] stored file not erased", paths, error);
}
