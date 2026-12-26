"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { createAgency, type FormState } from "@/modules/accounts/actions/auth";
import { Logo } from "@/shared/ui/Icon";
import { LangSelect } from "@/shared/ui/LangSelect";

export function OnboardingForm({ countries, currencies }: { countries: Record<string, string>; currencies: string[] }) {
  const t = useTranslations("onboarding");
  const c = useTranslations("countries");
  const [state, form, pending] = useFormAction<NonNullable<FormState>>(createAgency);
  const [country, setCountry] = useState("DZ");
  const [currency, setCurrency] = useState(countries.DZ);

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
        <h1 style={{ fontSize: 24 }}>{t("title")}</h1>
        <p className="sub-t" style={{ margin: 0 }}>{t("sub")}</p>
        {state?.error && <p className="err" role="alert">{t(state.error)}</p>}
        <label>
          {t("name")}
          <input name="name" required minLength={2} autoFocus />
        </label>
        <label>
          {t("country")}
          <select
            className="in"
            name="country"
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setCurrency(countries[e.target.value]);
            }}
          >
            {Object.keys(countries).map((k) => (
              <option key={k} value={k}>
                {c(k)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("currency")}
          <select className="in" name="currency" value={currency} onChange={(e) => setCurrency(e.target.value)}>
            {currencies.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          {t("license")}
          <input name="license" />
          <small>{t("licenseHint")}</small>
        </label>
        <button className="btn pri big-btn" type="submit" disabled={pending}>
          {t("create")}
        </button>
      </form>
    </div>
  );
}
