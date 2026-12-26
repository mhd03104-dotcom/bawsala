"use client";

import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { saveRemarks } from "../actions";

export function RemarksForm({ period, remarks, dir }: { period: string; remarks: string; dir: "rtl" | "ltr" }) {
  const t = useTranslations("reports");
  const [state, form, pending] = useFormAction(saveRemarks);
  return (
    <form {...form}>
      <input type="hidden" name="period" value={period} />
      <label>
        {t("remarks")}
        <textarea name="remarks" rows={4} maxLength={5000} defaultValue={remarks} dir={dir} placeholder={t("remarksHint")} />
      </label>
      <div className="row" style={{ justifyContent: "flex-start", marginTop: 8 }}>
        <button className="btn" type="submit" disabled={pending}>{t("saveRemarks")}</button>
        {!pending && state?.saved && <span className="b ok" role="status">{t("savedOk")}</span>}
        {state?.error && <p className="err" role="alert">{t(`errors.${state.error}`)}</p>}
      </div>
    </form>
  );
}
