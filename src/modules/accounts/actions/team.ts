"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAgency, requireUser } from "../index";

export type InviteState = { error?: string; token?: string; name?: string } | undefined;

/** Creates a secret link. It is shown once: the database only keeps a hash of it. */
export async function inviteStaff(_: InviteState, f: FormData): Promise<InviteState> {
  const { db, agency } = await requireAgency();
  const name = String(f.get("full_name") ?? "").trim();
  if (name.length < 2 || name.length > 80) return { error: "name" };
  const { data, error } = await db.rpc("create_invite", { p_agency: agency.id, p_name: name });
  if (error || !data) {
    console.error("[accounts] invite failed", error);
    return { error: "failed" };
  }
  revalidatePath("/settings");
  return { token: data as string, name };
}

export async function cancelInvite(f: FormData) {
  const { db } = await requireAgency();
  const { error } = await db.from("agency_invites").delete().eq("id", String(f.get("id") ?? ""));
  if (error) throw error;
  revalidatePath("/settings");
}

export async function removeStaff(f: FormData) {
  const { db, agency } = await requireAgency();
  const { error } = await db.rpc("remove_staff", { p_agency: agency.id, p_user: String(f.get("user_id") ?? "") });
  if (error) throw error;
  revalidatePath("/settings");
}

export async function joinAgency(f: FormData) {
  const token = String(f.get("invite") ?? "");
  const { db } = await requireUser();
  const { error } = await db.rpc("accept_invite", { p_token: token });
  if (error) redirect(`/join?t=${encodeURIComponent(token)}`); // the page explains what is wrong
  redirect("/dashboard");
}
