"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { saveAgency, type FormState } from "@/modules/accounts/actions/auth";

export function SettingsForm({ name, license, country, currency }: { name: string; license: string | null; country: string; currency: string }) {
  const t = useTranslations("settings");
  const c = useTranslations("countries");
  const [state, action, pending] = useActionState<FormState, FormData>(saveAgency, undefined);
  return (
    <form className="f" action={action}>
      {state?.error && <p className="err full" role="alert">{t(state.error)}</p>}
      <label>
        {t("name")}
        <input name="name" required minLength={2} defaultValue={name} />
      </label>
      <label>
        {t("license")}
        <input name="license" defaultValue={license ?? ""} />
      </label>
      <label>
        {t("country")}
        <input value={c(country)} disabled />
      </label>
      <label>
        {t("currency")}
        <input value={currency} disabled />
      </label>
      <div className="row full" style={{ justifyContent: "flex-start" }}>
        <button className="btn pri" type="submit" disabled={pending}>{t("save")}</button>
        {state?.info && !pending && <span className="b ok" role="status">{t("saved")}</span>}
      </div>
    </form>
  );
}
