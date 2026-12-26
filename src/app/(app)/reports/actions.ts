"use server";

import { revalidatePath } from "next/cache";
import { parsePeriod, saveReportNote } from "@/modules/umrah";
import { todayISO } from "@/shared/utils/dates";
import { requireOnpoAgency } from "./data";

export type ReportState = { error?: string; saved?: boolean } | undefined;

export async function saveRemarks(_: ReportState, f: FormData): Promise<ReportState> {
  const { db, agency } = await requireOnpoAgency();
  const period = parsePeriod(String(f.get("period") ?? ""));
  const remarks = String(f.get("remarks") ?? "").replace(/\r\n/g, "\n").trim();
  if (!period) return { error: "saved" };
  if (remarks.length > 5000) return { error: "long" };
  try {
    await saveReportNote(db, agency.id, period.id, { remarks: remarks || null });
  } catch (err) {
    console.error("[reports] remarks not saved", err);
    return { error: "saved" };
  }
  revalidatePath("/reports", "layout");
  return { saved: true };
}

export async function markSent(f: FormData) {
  const { db, agency } = await requireOnpoAgency();
  const period = parsePeriod(String(f.get("period") ?? ""));
  if (!period) return;
  await saveReportNote(db, agency.id, period.id, { sent_at: f.get("sent") === "true" ? todayISO(agency.time_zone) : null });
  revalidatePath("/reports", "layout");
}
