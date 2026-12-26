"use client";

import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { saveAgency, type FormState } from "@/modules/accounts/actions/auth";

export function SettingsForm({ name, license, country, currency, canEdit }: { canEdit: boolean; name: string; license: string | null; country: string; currency: string }) {
  const t = useTranslations("settings");
  const c = useTranslations("countries");
  const [state, form, pending] = useFormAction<NonNullable<FormState>>(saveAgency);
  return (
    <form className="f" {...form}>
      {state?.error && <p className="err full" role="alert">{t(state.error)}</p>}
      <label>
        {t("name")}
        <input name="name" required minLength={2} defaultValue={name} disabled={!canEdit} />
      </label>
      <label>
        {t("license")}
        <input name="license" defaultValue={license ?? ""} disabled={!canEdit} />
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
        {canEdit ? <button className="btn pri" type="submit" disabled={pending}>{t("save")}</button> : <p className="muted">{t("ownerOnly")}</p>}
        {state?.info && !pending && <span className="b ok" role="status">{t("saved")}</span>}
      </div>
    </form>
  );
}
