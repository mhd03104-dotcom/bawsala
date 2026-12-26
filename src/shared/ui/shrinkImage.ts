"use client";

/**
 * Turns any picture the browser can open into a JPEG of a sensible size: phone photos are 5 to 12 MB.
 * Re-drawing it also drops hidden data such as where the photo was taken. Null when it can't be opened.
 */
export async function shrinkImage(file: Blob, maxSide: number, maxBytes: number): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    for (const [side, quality] of [[maxSide, 0.88], [maxSide, 0.75], [maxSide * 0.7, 0.75]]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#fff"; // transparent PNGs would turn black
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const out = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
      if (out && out.size <= maxBytes) return out;
    }
    return null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
