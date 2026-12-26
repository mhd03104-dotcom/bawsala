/** No server code here: the upload button in the browser uses the same rules. */
export const FILE_KINDS = ["passport", "photo"] as const;
export type FileKind = (typeof FILE_KINDS)[number];
export type FileMime = "image/jpeg" | "application/pdf";
export type FileError = "type" | "size" | "saved" | "ownerOnly";

/** Vercel refuses requests above 4.5 MB, so files stay below that. Photos are reduced in the browser first. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024;

export const isFileKind = (v: string): v is FileKind => (FILE_KINDS as readonly string[]).includes(v);

/** Reads the type from the file's first bytes: names and declared types can lie. */
export function sniffMime(bytes: Uint8Array): FileMime | null {
  const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (starts(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf"; // %PDF-
  return null;
}

/** A passport may be a PDF scan; the ID photo must be a picture. */
export function checkFile(kind: FileKind, bytes: Uint8Array): { ok: true; mime: FileMime } | { ok: false; error: FileError } {
  if (bytes.length > MAX_FILE_BYTES) return { ok: false, error: "size" };
  const mime = sniffMime(bytes);
  if (!mime || (kind === "photo" && mime !== "image/jpeg")) return { ok: false, error: "type" };
  return { ok: true, mime };
}
