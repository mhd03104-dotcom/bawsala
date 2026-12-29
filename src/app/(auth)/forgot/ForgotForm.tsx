"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { requestReset, type FormState } from "@/modules/accounts/actions/auth";

export function ForgotForm() {
  const t = useTranslations("auth");
  const [state, form, pending] = useFormAction<NonNullable<FormState>>(requestReset);
  return (
    <form className="stack" {...form}>
      <h1 style={{ fontSize: 24 }}>{t("forgotTitle")}</h1>
      <p className="sub-t" style={{ margin: 0 }}>{t("forgotSub")}</p>
      {state?.error && <p className="err" role="alert">{t(state.error)}</p>}
      {state?.info && <p className="note" role="status">{t(state.info)}</p>}
      <label>
        {t("email")}
        <input type="email" name="email" autoComplete="email" required dir="ltr" />
      </label>
      <button className="btn pri big-btn" type="submit" disabled={pending}>{t("sendLink")}</button>
      <p className="muted" style={{ textAlign: "center", margin: 0 }}><Link href="/login">{t("backLogin")}</Link></p>
    </form>
  );
}
