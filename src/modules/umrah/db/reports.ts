import type { Db } from "@/shared/supabase/server";
import { selectAll } from "@/shared/supabase/batch";

export type ReportNote = { period: string; remarks: string | null; sent_at: string | null };

export async function notes(db: Db, agencyId: string): Promise<Map<string, ReportNote>> {
  const data = await selectAll((from, to) =>
    db.from("onpo_reports").select("period, remarks, sent_at").eq("agency_id", agencyId).order("period").range(from, to),
  );
  return new Map(data.map((r) => [r.period as string, r as ReportNote]));
}

/** Saves only the given fields; the others keep their value. */
export async function saveNote(db: Db, agencyId: string, period: string, n: Partial<Omit<ReportNote, "period">>) {
  const { error } = await db
    .from("onpo_reports")
    .upsert({ agency_id: agencyId, period, ...n, updated_at: new Date().toISOString() }, { onConflict: "agency_id,period" });
  if (error) throw error;
}
