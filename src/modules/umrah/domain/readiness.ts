import { addDays } from "@/shared/utils/dates";

export type ReadinessIssue = "passport" | "vaccine" | "photo";

/** What stops a pilgrim from travelling: passport valid 6 months after departure, vaccine, photo. */
export function blockingIssues(
  c: { passport_no: string | null; passport_expiry: string | null; photo_ok: boolean; vaccine_ok: boolean },
  departure: string,
): ReadinessIssue[] {
  const out: ReadinessIssue[] = [];
  if (!c.passport_no || !c.passport_expiry || c.passport_expiry < addDays(departure, 182)) out.push("passport");
  if (!c.vaccine_ok) out.push("vaccine");
  if (!c.photo_ok) out.push("photo");
  return out;
}
