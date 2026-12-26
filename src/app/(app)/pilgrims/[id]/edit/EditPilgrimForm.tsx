"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import type { NewCustomer } from "@/modules/customers";
import { updatePilgrim } from "../../actions";
import { CustomerFields } from "../../CustomerFields";

export function EditPilgrimForm({ id, value, nationalities }: { id: string; value: NewCustomer; nationalities: { value: string; label: string }[] }) {
  const tr = useTranslations();
  const t = useTranslations("pilgrims");
  const [state, form, pending] = useFormAction(updatePilgrim);
  return (
    <form {...form} style={{ display: "grid", gap: 16 }}>
      <input type="hidden" name="id" value={id} />
      {state?.error && <p className="err" role="alert">{tr(state.error)}</p>}
      <CustomerFields value={value} nationalities={nationalities} />
      <div className="row" style={{ justifyContent: "flex-start" }}>
        <button className="btn pri" type="submit" disabled={pending}>{t("saveChanges")}</button>
        <Link className="btn" href={`/pilgrims/${id}`}>{t("cancel")}</Link>
      </div>
    </form>
  );
}
