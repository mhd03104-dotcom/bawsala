"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { resetPassword, type ResetState } from "@/modules/accounts/actions/auth";

export function ResetForm({ token }: { token: string }) {
  const t = useTranslations("auth");
  const [state, form, pending] = useFormAction<NonNullable<ResetState>>(resetPassword);

  if (!token || state?.error === "resetInvalid") {
    return (
      <>
        <h1 style={{ fontSize: 24 }}>{t("resetInvalidTitle")}</h1>
        <p role="alert" style={{ margin: 0 }}>{t("resetInvalid")}</p>
        <Link className="btn pri big-btn" href="/forgot">{t("newLink")}</Link>
      </>
    );
  }
  return (
    <form className="stack" {...form}>
      <input type="hidden" name="token" value={token} />
      <h1 style={{ fontSize: 24 }}>{t("resetTitle")}</h1>
      <p className="sub-t" style={{ margin: 0 }}>{t("resetSub")}</p>
      {state?.error && <p className="err" role="alert">{t(state.error)}</p>}
      <label>
        {t("newPassword")}
        <input type="password" name="password" autoComplete="new-password" minLength={8} required dir="ltr" />
        <small>{t("passwordHint")}</small>
      </label>
      <button className="btn pri big-btn" type="submit" disabled={pending}>{t("savePassword")}</button>
    </form>
  );
}
