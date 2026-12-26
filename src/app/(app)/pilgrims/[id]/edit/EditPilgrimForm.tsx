"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import type { NewCustomer } from "@/modules/customers";
import { updatePilgrim } from "../../actions";
import { CustomerFields } from "../../CustomerFields";

export function EditPilgrimForm({ id, value }: { id: string; value: NewCustomer }) {
  const tr = useTranslations();
  const t = useTranslations("pilgrims");
  const [state, action, pending] = useActionState(updatePilgrim, undefined);
  return (
    <form action={action} style={{ display: "grid", gap: 16 }}>
      <input type="hidden" name="id" value={id} />
      {state?.error && <p className="err" role="alert">{tr(state.error)}</p>}
      <CustomerFields value={value} />
      <div className="row" style={{ justifyContent: "flex-start" }}>
        <button className="btn pri" type="submit" disabled={pending}>{t("saveChanges")}</button>
        <Link className="btn" href={`/pilgrims/${id}`}>{t("cancel")}</Link>
      </div>
    </form>
  );
}
