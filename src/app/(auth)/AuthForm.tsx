"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { signIn, signUp, type FormState } from "@/modules/accounts/actions/auth";
import { Logo } from "@/shared/ui/Icon";
import { LangSelect } from "@/shared/ui/LangSelect";

export function AuthForm({ mode, invite }: { mode: "login" | "signup"; invite?: { token: string; agency: string; name: string } }) {
  const t = useTranslations("auth");
  const brand = useTranslations("brand");
  const [state, form, pending] = useFormAction<NonNullable<FormState>>(mode === "login" ? signIn : signUp);
  const login = mode === "login";

  return (
    <div className="auth">
      <div className="auth-lang">
        <LangSelect />
      </div>
      <form className="card stack" {...form}>
        <div className="brand">
          <Logo ring="currentColor" hole="none" />
          <span className="brandname">Bawsala</span>
        </div>
        <p className="muted" style={{ textAlign: "center", margin: 0 }}>{brand("tagline")}</p>
        {invite && <input type="hidden" name="invite" value={invite.token} />}
        <h1 style={{ fontSize: 24 }}>{invite ? t("joinTitle", { agency: invite.agency }) : login ? t("loginTitle") : t("signupTitle")}</h1>
        <p className="sub-t" style={{ margin: 0 }}>{invite ? t(login ? "joinLoginSub" : "joinSub", { name: invite.name }) : login ? t("loginSub") : t("signupSub")}</p>
        {state?.error && <p className="err" role="alert">{t(state.error)}</p>}
        {state?.info && <p className="note" role="status">{t(state.info)}</p>}
        <label>
          {t("email")}
          <input type="email" name="email" autoComplete="email" required dir="ltr" />
        </label>
        <label>
          {t("password")}
          <input
            type="password"
            name="password"
            autoComplete={login ? "current-password" : "new-password"}
            minLength={login ? undefined : 8}
            required
            dir="ltr"
          />
          {!login && <small>{t("passwordHint")}</small>}
        </label>
        {login && <p style={{ margin: 0, fontSize: 14 }}><Link href="/forgot">{t("forgot")}</Link></p>}
        <button className="btn pri big-btn" type="submit" disabled={pending}>
          {login ? t("login") : t("signup")}
        </button>
        <p className="muted" style={{ textAlign: "center", margin: 0 }}>
          {login ? t("noAccount") : t("haveAccount")}{" "}
          <Link href={invite ? `/join?t=${invite.token}${login ? "" : "&m=login"}` : login ? "/signup" : "/login"}>{login ? t("signup") : t("login")}</Link>
        </p>
      </form>
    </div>
  );
}
