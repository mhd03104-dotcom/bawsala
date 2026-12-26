"use client";

import Link from "next/link";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useFormAction } from "@/shared/ui/useFormAction";
import { createPilgrim } from "../actions";
import { CustomerFields } from "../CustomerFields";

type TripOption = { id: string; name: string; price: number };

export function NewPilgrimForm({ currency, trips, initialTrip, nationality, nationalities }: { nationality: string | null; nationalities: { value: string; label: string }[]; currency: string; trips: TripOption[]; initialTrip: string }) {
  const tr = useTranslations();
  const t = useTranslations("pilgrims");
  const p = useTranslations("payments");
  const [state, form, pending] = useFormAction(createPilgrim);
  const [tripId, setTripId] = useState(initialTrip);
  const trip = trips.find((x) => x.id === tripId);

  return (
    <form {...form} style={{ display: "grid", gap: 16 }}>
      {state?.error && (
        <p className="err" role="alert">
          {tr(state.error)}
        </p>
      )}

      <CustomerFields value={{ nationality }} nationalities={nationalities} />

      <fieldset className="card" style={{ margin: 0 }}>
        <legend>{t("booking")}</legend>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
          <label>
            {t("group")}
            <select className="in" name="trip_id" value={tripId} onChange={(e) => setTripId(e.target.value)}>
              <option value="">{t("noGroup")}</option>
              {trips.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          {trip && (
            <>
              <label>
                {t("room")}
                <select className="in" name="room_size" defaultValue="4">
                  {[4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {t(`rooms.${n}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t("price")} ({currency})
                <input key={trip.id} type="number" name="price" min={0} step="1" defaultValue={trip.price} inputMode="numeric" />
              </label>
              <label>
                {t("firstPayment")} ({currency})
                <input type="number" name="amount" min={0} step="1" inputMode="numeric" />
              </label>
              <label>
                {t("method")}
                <select className="in" name="method" defaultValue="cash">
                  {(["cash", "ccp", "transfer", "card", "other"] as const).map((m) => (
                    <option key={m} value={m}>
                      {p(`methods.${m}`)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
      </fieldset>

      <div className="row" style={{ justifyContent: "flex-start" }}>
        <button className="btn pri" type="submit" disabled={pending}>
          {t("save")}
        </button>
        <Link className="btn" href="/pilgrims">
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
