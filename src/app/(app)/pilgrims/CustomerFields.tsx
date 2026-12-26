"use client";

import { useTranslations } from "next-intl";
import type { NewCustomer } from "@/modules/customers";

const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 } as const;

/** Identity and passport fields, shared by the new-pilgrim and edit forms. */
export function CustomerFields({ value, nationalities }: { value?: Partial<NewCustomer>; nationalities: { value: string; label: string }[] }) {
  const t = useTranslations("pilgrims");
  const v = value ?? {};
  return (
    <>
      <fieldset className="card" style={{ margin: 0 }}>
        <legend>{t("identity")}</legend>
        <div style={grid}>
          <label>
            {t("lastName")}
            <input name="last_name" required autoFocus autoComplete="off" defaultValue={v.last_name ?? ""} style={{ textTransform: "uppercase" }} />
          </label>
          <label>
            {t("firstName")}
            <input name="first_name" required autoComplete="off" defaultValue={v.first_name ?? ""} />
          </label>
          <label>
            {t("lastNameAr")}
            <input name="last_name_ar" dir="rtl" autoComplete="off" defaultValue={v.last_name_ar ?? ""} />
          </label>
          <label>
            {t("firstNameAr")}
            <input name="first_name_ar" dir="rtl" autoComplete="off" defaultValue={v.first_name_ar ?? ""} />
          </label>
          <label>
            {t("sex")}
            <select className="in" name="sex" defaultValue={v.sex ?? "M"}>
              <option value="M">{t("man")}</option>
              <option value="F">{t("woman")}</option>
            </select>
          </label>
          <label>
            {t("birthDate")}
            <input type="date" name="birth_date" defaultValue={v.birth_date ?? ""} />
          </label>
          <label>
            {t("phone")}
            <input type="tel" name="phone" dir="ltr" inputMode="tel" placeholder="+213 5…" defaultValue={v.phone ?? ""} />
          </label>
          <label>
            {t("family")}
            <input name="family_key" autoComplete="off" defaultValue={v.family_key ?? ""} />
            <small>{t("familyHint")}</small>
          </label>
        </div>
      </fieldset>
      <fieldset className="card" style={{ margin: 0 }}>
        <legend>{t("passport")}</legend>
        <div style={grid}>
          <label>
            {t("nationality")}
            <select className="in" name="nationality" defaultValue={v.nationality ?? ""}>
              <option value="">—</option>
              {nationalities.map((n) => (
                <option key={n.value} value={n.value}>{n.label}</option>
              ))}
            </select>
          </label>
          <label>
            {t("passportNo")}
            <input name="passport_no" dir="ltr" autoComplete="off" defaultValue={v.passport_no ?? ""} style={{ textTransform: "uppercase" }} />
          </label>
          <label>
            {t("passportExpiry")}
            <input type="date" name="passport_expiry" defaultValue={v.passport_expiry ?? ""} />
          </label>
          <label className="row" style={{ justifyContent: "flex-start", minHeight: 42 }}>
            <input type="checkbox" name="photo_ok" defaultChecked={!!v.photo_ok} style={{ width: 20, minHeight: 20 }} /> {t("photo")}
          </label>
          <label className="row" style={{ justifyContent: "flex-start", minHeight: 42 }}>
            <input type="checkbox" name="vaccine_ok" defaultChecked={!!v.vaccine_ok} style={{ width: 20, minHeight: 20 }} /> {t("vaccine")}
          </label>
        </div>
      </fieldset>
    </>
  );
}
