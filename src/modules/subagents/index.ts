/**
 * Sub-agents module (core). Owns: subagents.
 * Partner agencies that sell your trips, their commissions and statements.
 */
import type { Db } from "@/shared/supabase/server";
import { insert, list, update } from "./db/subagents";
import { ONPO_SUBCONTRACT_LIMIT, validateSubagent, type NewSubagent, type Subagent, type SubagentError } from "./domain/subagent";

export { list as getSubagents, remove as deleteSubagent } from "./db/subagents";
export { ONPO_SUBCONTRACT_LIMIT, parseSubagentForm, type Subagent, type NewSubagent, type SubagentError } from "./domain/subagent";

export async function createSubagent(
  db: Db,
  agency: { id: string; country: string },
  a: NewSubagent,
): Promise<{ ok: true; subagent: Subagent } | { ok: false; error: SubagentError }> {
  const problem = validateSubagent(a);
  if (problem) return { ok: false, error: problem };
  try {
    if (agency.country === "DZ" && (await list(db, agency.id)).length >= ONPO_SUBCONTRACT_LIMIT) return { ok: false, error: "limit" };
    return { ok: true, subagent: await insert(db, agency.id, a) };
  } catch (err) {
    console.error("[subagents] insert failed", err);
    return { ok: false, error: "saved" };
  }
}

export async function updateSubagent(db: Db, id: string, a: NewSubagent): Promise<{ ok: true } | { ok: false; error: SubagentError }> {
  const problem = validateSubagent(a);
  if (problem) return { ok: false, error: problem };
  try {
    await update(db, id, a);
    return { ok: true };
  } catch (err) {
    console.error("[subagents] update failed", err);
    return { ok: false, error: "saved" };
  }
}
