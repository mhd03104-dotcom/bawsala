import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { excelCsv } from "@/shared/utils/csv";
import { getReport } from "../../data";

/** The pilgrims behind the report's figures, one per line, for Excel. */
export async function GET(req: Request, { params }: { params: Promise<{ period: string }> }) {
  const r = await getReport((await params).period);
  if (!r) return new NextResponse("Not found", { status: 404 });
  const lang = new URL(req.url).searchParams.get("lang") === "fr" ? "fr" : "ar";
  const d = await getTranslations({ locale: lang, namespace: "reports.doc" });
  const head = ["group", "departure", "returnDate", "flight", "name", "nameAr", "sex", "birth", "passport", "partner", "status"].map((k) => d(k));
  const rows = r.trips.flatMap((g) =>
    g.pilgrims.map(({ customer: c, returned, subagent }) => [
      g.name, g.departure, g.return, g.flight,
      `${c.last_name} ${c.first_name}`, [c.last_name_ar, c.first_name_ar].filter(Boolean).join(" "),
      c.sex === "F" ? d("woman") : d("man"), c.birth_date, c.passport_no, subagent?.name ?? "",
      returned ? d("isBack") : g.return >= r.today ? d("isTravelling") : d("isMissing"),
    ]),
  );
  return new NextResponse(excelCsv([head, ...rows]), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="onpo-${r.period.id}.csv"`, "Cache-Control": "private, no-store" },
  });
}
