/**
 * Documents module (core). Owns: customer_files and the private "pilgrim-files" bucket.
 * Passport scans and ID photos of each pilgrim. Later: generated contracts and receipts.
 */
import type { Db } from "@/shared/supabase/server";
import { erase, one, read, save, store, unlist, type PilgrimFile } from "./db/files";
import { checkFile, type FileError, type FileKind } from "./domain/file";

export { forCustomer as getPilgrimFiles, erase as eraseStoredFiles, type PilgrimFile } from "./db/files";
export { FILE_KINDS, isFileKind, type FileError, type FileKind } from "./domain/file";

/** Adds or replaces a pilgrim's passport or photo. */
export async function savePilgrimFile(
  db: Db,
  by: { agencyId: string; userId: string },
  customerId: string,
  kind: FileKind,
  bytes: Uint8Array,
): Promise<{ ok: true } | { ok: false; error: FileError }> {
  const checked = checkFile(kind, bytes);
  if (!checked.ok) return checked;
  // A new name each time: a replaced file never shows up from a cache.
  const path = `${by.agencyId}/${customerId}/${kind}-${crypto.randomUUID()}.${checked.mime === "image/jpeg" ? "jpg" : "pdf"}`;
  let stored = false;
  try {
    const old = await one(db, customerId, kind);
    await store(db, path, bytes, checked.mime);
    stored = true;
    await save(db, { agency_id: by.agencyId, customer_id: customerId, kind, path, mime: checked.mime, size: bytes.length, uploaded_by: by.userId });
    if (old) await erase(db, [old.path]);
    return { ok: true };
  } catch (err) {
    console.error("[documents] save failed", err);
    if (stored) await erase(db, [path]);
    return { ok: false, error: "saved" };
  }
}

/** Removes a file for good (owners only; the database refuses everyone else). */
export async function removePilgrimFile(db: Db, customerId: string, kind: FileKind): Promise<{ ok: true } | { ok: false; error: FileError }> {
  try {
    const file = await one(db, customerId, kind);
    if (!file) return { ok: true };
    if (!(await unlist(db, file.id))) return { ok: false, error: "ownerOnly" };
    await erase(db, [file.path]);
    return { ok: true };
  } catch (err) {
    console.error("[documents] remove failed", err);
    return { ok: false, error: "saved" };
  }
}

/** The file itself, or null when there is none or it belongs to another agency. */
export async function openPilgrimFile(db: Db, customerId: string, kind: FileKind): Promise<{ file: PilgrimFile; body: Blob } | null> {
  const file = await one(db, customerId, kind);
  return file ? { file, body: await read(db, file.path) } : null;
}
