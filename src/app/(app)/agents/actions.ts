"use server";

import { revalidatePath } from "next/cache";
import { requireAgency } from "@/modules/accounts";
import { createSubagent, deleteSubagent, parseSubagentForm, updateSubagent } from "@/modules/subagents";

export type AgentState = { error?: string; ok?: boolean } | undefined;

export async function addAgent(_: AgentState, f: FormData): Promise<AgentState> {
  const { db, agency } = await requireAgency();
  const res = await createSubagent(db, agency, parseSubagentForm(f));
  if (!res.ok) return { error: `agents.errors.${res.error}` };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function editAgent(_: AgentState, f: FormData): Promise<AgentState> {
  const { db } = await requireAgency();
  const res = await updateSubagent(db, String(f.get("id") ?? ""), parseSubagentForm(f));
  if (!res.ok) return { error: `agents.errors.${res.error}` };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeAgent(f: FormData) {
  const { db, agency } = await requireAgency();
  if (agency.role !== "owner") return;
  // Bookings keep their history: the database sets their "sold by" back to direct.
  await deleteSubagent(db, String(f.get("id") ?? ""));
  revalidatePath("/", "layout");
}
