/**
 * Accounts module (core). Owns: agencies, agency_members.
 * Who is signed in, which agency they work for, creating an agency.
 */
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient, type Db } from "@/shared/supabase/server";
import { firstAgencyOf, type Agency } from "./db/agency";

export { COUNTRIES, CURRENCIES, type CountryCode } from "./domain/countries";
export type { Agency, Role } from "./db/agency";
export { team as getTeam, pendingInvites as getPendingInvites, inviteInfo as getInviteInfo, type Member, type Invite } from "./db/team";

export type Session = { db: Db; user: { id: string; email: string } };

/** Signed-in user, or a redirect to /login. Cached for one request. */
export const requireUser = cache(async (): Promise<Session> => {
  const db = await createClient();
  // Verified locally from the signed login token: no network call per request.
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  return { db, user: { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" } };
});

/** Signed-in user and their agency, or a redirect to onboarding. */
export const requireAgency = cache(async (): Promise<Session & { agency: Agency }> => {
  const session = await requireUser();
  const agency = await firstAgencyOf(session.db, session.user.id);
  if (!agency) redirect("/onboarding");
  return { ...session, agency };
});

export async function agencyOf(session: Session) {
  return firstAgencyOf(session.db, session.user.id);
}
