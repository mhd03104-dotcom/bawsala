import { NextResponse } from "next/server";
import { requireAgency } from "@/modules/accounts";
import { getCustomer } from "@/modules/customers";
import { isFileKind, openPilgrimFile } from "@/modules/documents";
import { isId } from "@/shared/utils/ids";

/** Shows a pilgrim's passport or photo to the agency's team. ?download=1 saves it instead. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const { id, kind } = await params;
  const notFound = () => new NextResponse("Not found", { status: 404 });
  if (!isId(id) || !isFileKind(kind)) return notFound();
  const { db } = await requireAgency();
  const [customer, found] = await Promise.all([getCustomer(db, id), openPilgrimFile(db, id, kind)]);
  if (!customer || !found) return notFound();
  const name = `${customer.last_name}-${customer.first_name}`.normalize("NFD").replace(/[^\w-]+/g, "") || "pilgrim";
  const ext = found.file.mime === "image/jpeg" ? "jpg" : "pdf";
  const how = new URL(req.url).searchParams.has("download") ? "attachment" : "inline";
  return new NextResponse(found.body, {
    headers: {
      "Content-Type": found.file.mime,
      "Content-Disposition": `${how}; filename="${kind}-${name}.${ext}"`,
      "X-Content-Type-Options": "nosniff",
      // Identity documents: never kept by the browser or anything in between.
      "Cache-Control": "private, no-store",
    },
  });
}
