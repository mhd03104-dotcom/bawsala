import { NextResponse } from "next/server";
import { nusukCsv } from "@/modules/umrah";
import { getGroup } from "../../data";

/** Downloads the group's pilgrims as a CSV formatted for fast entry in Nusuk Masar. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const g = await getGroup(id);
  if (!g) return new NextResponse("Not found", { status: 404 });
  // Gulf agencies mostly send expatriates: guessing the agency's own nationality would put wrong data in Nusuk.
  const nationality = { DZ: "DZA", MA: "MAR", TN: "TUN" }[g.agency.country] ?? "";
  const csv = nusukCsv(
    g.pilgrims.map((p) => ({
      last: p.customer.last_name,
      first: p.customer.first_name,
      sex: p.customer.sex,
      birth: p.customer.birth_date,
      nationality,
      passport: p.customer.passport_no,
      expiry: p.customer.passport_expiry,
    })),
    { makkah: g.umrah?.brn_makkah ?? null, madinah: g.umrah?.brn_madinah ?? null },
  );
  const file = `nusuk-${g.trip.name.replace(/[^\w-]+/g, "-").replace(/-+/g, "-").toLowerCase() || "group"}.csv`;
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${file}"` },
  });
}
