"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useTranslations } from "next-intl";
import { createPilgrim } from "../actions";

type TripOption = { id: string; name: string; price: number };

export function NewPilgrimForm({ currency, trips, initialTrip }: { currency: string; trips: TripOption[]; initialTrip: string }) {
  const tr = useTranslations();
  const t = useTranslations("pilgrims");
  const p = useTranslations("payments");
  const [state, action, pending] = useActionState(createPilgrim, undefined);
  const [tripId, setTripId] = useState(initialTrip);
  const trip = trips.find((x) => x.id === tripId);

  return (
    <form action={action} style={{ display: "grid", gap: 16 }}>
      {state?.error && (
        <p className="err" role="alert">
          {tr(state.error)}
        </p>
      )}

      <fieldset className="card" style={{ margin: 0 }}>
        <legend>{t("identity")}</legend>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
          <label>
            {t("lastName")}
            <input name="last_name" required autoFocus autoComplete="off" style={{ textTransform: "uppercase" }} />
          </label>
          <label>
            {t("firstName")}
            <input name="first_name" required autoComplete="off" />
          </label>
          <label>
            {t("lastNameAr")}
            <input name="last_name_ar" dir="rtl" autoComplete="off" />
          </label>
          <label>
            {t("firstNameAr")}
            <input name="first_name_ar" dir="rtl" autoComplete="off" />
          </label>
          <label>
            {t("sex")}
            <select className="in" name="sex" defaultValue="M">
              <option value="M">{t("man")}</option>
              <option value="F">{t("woman")}</option>
            </select>
          </label>
          <label>
            {t("birthDate")}
            <input type="date" name="birth_date" />
          </label>
          <label>
            {t("phone")}
            <input type="tel" name="phone" dir="ltr" inputMode="tel" placeholder="+213 5…" />
          </label>
          <label>
            {t("family")}
            <input name="family_key" autoComplete="off" />
            <small>{t("familyHint")}</small>
          </label>
        </div>
      </fieldset>

      <fieldset className="card" style={{ margin: 0 }}>
        <legend>{t("passport")}</legend>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
          <label>
            {t("passportNo")}
            <input name="passport_no" dir="ltr" autoComplete="off" style={{ textTransform: "uppercase" }} />
          </label>
          <label>
            {t("passportExpiry")}
            <input type="date" name="passport_expiry" />
          </label>
          <label className="row" style={{ justifyContent: "flex-start", minHeight: 42 }}>
            <input type="checkbox" name="photo_ok" style={{ width: 20, minHeight: 20 }} /> {t("photo")}
          </label>
          <label className="row" style={{ justifyContent: "flex-start", minHeight: 42 }}>
            <input type="checkbox" name="vaccine_ok" style={{ width: 20, minHeight: 20 }} /> {t("vaccine")}
          </label>
        </div>
      </fieldset>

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
