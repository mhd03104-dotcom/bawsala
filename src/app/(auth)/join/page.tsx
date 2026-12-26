import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { agencyOf, getInviteInfo } from "@/modules/accounts";
import { joinAgency } from "@/modules/accounts/actions/team";
import { signOut } from "@/modules/accounts/actions/auth";
import { createClient } from "@/shared/supabase/server";
import { AuthForm } from "../AuthForm";

// The address holds a secret: never pass it on to other sites or search engines.
export const metadata: Metadata = { referrer: "no-referrer", robots: { index: false } };

/** An employee opens the owner's invitation link here. */
export default async function JoinPage({ searchParams }: { searchParams: Promise<{ t?: string; m?: string }> }) {
  const { t: token = "", m } = await searchParams;
  const t = await getTranslations("auth");
  const db = await createClient();
  const info = await getInviteInfo(db, token);
  const { data } = await db.auth.getClaims();
  const user = data?.claims;

  if (info && !user) return <AuthForm mode={m === "login" ? "login" : "signup"} invite={{ token, agency: info.agency_name, name: info.full_name }} />;
  const current = user ? (await agencyOf({ db, user: { id: user.sub, email: "" } }))?.name : null;
  return (
    <div className="auth">
      <div className="card stack">
        <h1 style={{ fontSize: 24 }}>{info ? t("joinTitle", { agency: info.agency_name }) : t("joinInvalidTitle")}</h1>
        {!info ? (
          <>
            <p>{t("joinInvalid")}</p>
            <Link className="btn pri big-btn" href={user ? "/dashboard" : "/login"}>{user ? t("continue") : t("login")}</Link>
          </>
        ) : current ? (
          <>
            <p>{t("joinTaken", { agency: current, email: String(user?.email ?? "") })}</p>
            <form action={signOut}>
              <input type="hidden" name="next" value={`/join?t=${token}`} />
              <button className="btn pri big-btn" type="submit">{t("joinOther")}</button>
            </form>
          </>
        ) : (
          <form action={joinAgency}>
            <input type="hidden" name="invite" value={token} />
            <p className="muted" dir="ltr">{String(user?.email ?? "")}</p>
            <button className="btn pri big-btn" type="submit">{t("join")}</button>
          </form>
        )}
      </div>
    </div>
  );
}
