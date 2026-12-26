"use server";

import { redirect } from "next/navigation";
import { createClient, type Db } from "@/shared/supabase/server";
import { supabaseEnv } from "@/shared/supabase/env";
import { emit } from "@/shared/events";
import { COUNTRIES, TIME_ZONES, type CountryCode } from "../domain/countries";
import { revalidatePath } from "next/cache";
import { requireAgency, requireUser } from "../index";
import { updateAgency } from "../db/agency";

export type FormState = { error?: string; info?: string } | undefined;

const read = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Someone who came through an invitation link joins that agency right after logging in. */
async function joinWith(db: Db, f: FormData) {
  const token = read(f, "invite");
  if (!token) return;
  const { error } = await db.rpc("accept_invite", { p_token: token });
  if (error) redirect(`/join?t=${encodeURIComponent(token)}`); // the page explains what is wrong
}

export async function signIn(_: FormState, f: FormData): Promise<FormState> {
  if (!supabaseEnv()) return { error: "notConfigured" };
  const db = await createClient();
  const { error } = await db.auth.signInWithPassword({ email: read(f, "email"), password: String(f.get("password") ?? "") });
  if (error) return { error: "badLogin" };
  await joinWith(db, f);
  redirect("/dashboard");
}

export async function signUp(_: FormState, f: FormData): Promise<FormState> {
  if (!supabaseEnv()) return { error: "notConfigured" };
  const password = String(f.get("password") ?? "");
  if (password.length < 8) return { error: "signupFailed" };
  const db = await createClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const invite = read(f, "invite");
  const { data, error } = await db.auth.signUp({
    email: read(f, "email"),
    password,
    options: { emailRedirectTo: `${site}/auth/callback?next=${encodeURIComponent(invite ? `/join?t=${invite}` : "/onboarding")}` },
  });
  if (error) return { error: "signupFailed" };
  // With email confirmation on, there is no session yet: ask them to check their inbox.
  if (!data.session) return { info: "checkEmail" };
  if (invite) {
    await joinWith(db, f);
    redirect("/dashboard");
  }
  redirect("/onboarding");
}

export async function signOut(f?: FormData) {
  const db = await createClient();
  // This device only: signing out must not log the owner out on their phone too.
  await db.auth.signOut({ scope: "local" });
  const next = f instanceof FormData ? read(f, "next") : "";
  redirect(next.startsWith("/join?") ? next : "/login");
}

export async function createAgency(_: FormState, f: FormData): Promise<FormState> {
  const { db, user } = await requireUser();
  const country = read(f, "country") as CountryCode;
  if (!(country in COUNTRIES)) return { error: "failed" };
  const currency = read(f, "currency") || COUNTRIES[country];
  const name = read(f, "name");
  if (name.length < 2) return { error: "failed" };
  const { data, error } = await db.rpc("create_agency", {
    p_name: name,
    p_country: country,
    p_currency: currency,
    p_license: read(f, "license"),
  });
  if (error || !data) {
    console.error("[accounts] create_agency failed", error);
    return { error: "failed" };
  }
  await db.from("agencies").update({ time_zone: TIME_ZONES[country] }).eq("id", data);
  await emit("agency.created", { agencyId: data as string, userId: user.id });
  redirect("/dashboard");
}

export async function saveAgency(_: FormState, f: FormData): Promise<FormState> {
  const { db, agency } = await requireAgency();
  const name = read(f, "name");
  if (name.length < 2) return { error: "failed" };
  try {
    const ok = await updateAgency(db, agency.id, { name, license_no: read(f, "license") || null });
    if (!ok) return { error: "ownerOnly" };
  } catch (err) {
    console.error("[accounts] update agency failed", err);
    return { error: "failed" };
  }
  revalidatePath("/", "layout");
  return { info: "saved" };
}
