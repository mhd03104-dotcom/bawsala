"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { createGroup } from "./actions";

export function NewGroupForm({ currency }: { currency: string }) {
  const t = useTranslations("groups");
  const [state, action, pending] = useActionState(createGroup, undefined);
  const [kind, setKind] = useState("umrah");
  const [dep, setDep] = useState("");
  const holy = kind === "umrah" || kind === "hajj";

  return (
    <form className="card f" action={action} noValidate={false}>
      {state?.error && (
        <p className="err full" role="alert">
          {t(`errors.${state.error}`)}
        </p>
      )}
      <label className="full">
        {t("name")}
        <input name="name" required minLength={2} placeholder={t("namePh")} autoFocus />
      </label>
      <label>
        {t("kind")}
        <select className="in" name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>
          {(["umrah", "hajj", "tour", "other"] as const).map((k) => (
            <option key={k} value={k}>
              {t(`kinds.${k}`)}
            </option>
          ))}
        </select>
      </label>
      <label>
        {t("departure")}
        <input type="date" name="departure_date" required value={dep} onChange={(e) => setDep(e.target.value)} />
      </label>
      <label>
        {t("return")}
        <input type="date" name="return_date" required min={dep || undefined} />
      </label>
      <label>
        {t("capacity")}
        <input type="number" name="capacity" required min={1} max={500} defaultValue={45} inputMode="numeric" />
      </label>
      <label>
        {t("price")} ({currency})
        <input type="number" name="price" min={0} step="1000" inputMode="numeric" />
      </label>
      <label>
        {t("flight")}
        <input name="flight" placeholder={t("flightPh")} />
      </label>
      {holy && (
        <fieldset className="full f" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
          <legend>{t(`kinds.${kind}`)}</legend>
          <label>
            {t("makkah")}
            <input name="makkah_hotel" />
          </label>
          <label>
            {t("madinah")}
            <input name="madinah_hotel" />
          </label>
          <label>
            {t("guide")}
            <input name="guide" />
          </label>
        </fieldset>
      )}
      <div className="full row" style={{ justifyContent: "flex-start" }}>
        <button className="btn pri" type="submit" disabled={pending}>
          {t("create")}
        </button>
        <Link className="btn" href="/groups">
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
