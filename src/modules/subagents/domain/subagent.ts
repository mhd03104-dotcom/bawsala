/** ONPO (Algeria) allows an agency at most 5 subcontracting partners per season. */
export const ONPO_SUBCONTRACT_LIMIT = 5;

export type Subagent = { id: string; name: string; city: string | null; phone: string | null; commission: number };
export type NewSubagent = Omit<Subagent, "id">;
export type SubagentError = "name" | "commission" | "limit" | "saved";

export function parseSubagentForm(f: FormData): NewSubagent {
  const s = (k: string) => String(f.get(k) ?? "").trim();
  return { name: s("name"), city: s("city") || null, phone: s("phone") || null, commission: Number(s("commission").replace(/[\s,]/g, "") || 0) };
}

export function validateSubagent(a: NewSubagent): SubagentError | null {
  if (a.name.length < 2) return "name";
  if (!Number.isFinite(a.commission) || a.commission < 0) return "commission";
  return null;
}
