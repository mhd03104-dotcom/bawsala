"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { createGroup, updateGroup } from "./actions";
import type { Trip } from "@/modules/trips";

export function NewGroupForm({ currency, trip }: { currency: string; trip?: Trip }) {
  const t = useTranslations("groups");
  const [state, form, pending] = useFormAction(trip ? updateGroup : createGroup);
  const [kind, setKind] = useState<string>(trip?.kind ?? "umrah");
  const [dep, setDep] = useState(trip?.departure_date ?? "");
  const holy = !trip && (kind === "umrah" || kind === "hajj");

  return (
    <form className="card f" {...form} noValidate={false}>
      {trip && <input type="hidden" name="id" value={trip.id} />}
      {state?.error && (
        <p className="err full" role="alert">
          {t(`errors.${state.error}`)}
        </p>
      )}
      <label className="full">
        {t("name")}
        <input name="name" required minLength={2} placeholder={t("namePh")} autoFocus defaultValue={trip?.name} />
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
        <input type="date" name="return_date" required min={dep || undefined} defaultValue={trip?.return_date} />
      </label>
      <label>
        {t("capacity")}
        <input type="number" name="capacity" required min={1} max={500} defaultValue={trip?.capacity ?? 45} inputMode="numeric" />
      </label>
      <label>
        {t("price")} ({currency})
        <input type="number" name="price" min={0} step="1" inputMode="numeric" defaultValue={trip?.price} />
      </label>
      <label>
        {t("flight")}
        <input name="flight" placeholder={t("flightPh")} defaultValue={trip?.flight ?? ""} />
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
          {trip ? t("saveChanges") : t("create")}
        </button>
        <Link className="btn" href={trip ? `/groups/${trip.id}` : "/groups"}>
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
