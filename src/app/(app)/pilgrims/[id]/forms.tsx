"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { addBooking, addPayment, addRefund, editBooking } from "../actions";

export function PaymentForm({ bookingId, balance, currency }: { bookingId: string; balance: number; currency: string }) {
  const tr = useTranslations();
  const p = useTranslations("payments");
  const [state, action, pending] = useActionState(addPayment, undefined);
  return (
    <form className="f" action={action}>
      <input type="hidden" name="booking_id" value={bookingId} />
      {state?.error && (
        <p className="err full" role="alert">
          {tr(state.error)}
        </p>
      )}
      <label>
        {p("amount")} ({currency})
        <input type="number" name="amount" min={1} max={balance} step="1" defaultValue={balance} required inputMode="numeric" />
      </label>
      <label>
        {p("method")}
        <select className="in" name="method" defaultValue="cash">
          {(["cash", "ccp", "transfer", "card", "other"] as const).map((m) => (
            <option key={m} value={m}>
              {p(`methods.${m}`)}
            </option>
          ))}
        </select>
      </label>
      <div style={{ alignSelf: "end" }}>
        <button className="btn pri" type="submit" disabled={pending} style={{ minHeight: 42 }}>
          {p("save")}
        </button>
      </div>
    </form>
  );
}

export function BookingForm({
  customerId,
  currency,
  trips,
}: {
  customerId: string;
  currency: string;
  trips: { id: string; name: string; price: number }[];
}) {
  const tr = useTranslations();
  const t = useTranslations("pilgrims");
  const [state, action, pending] = useActionState(addBooking, undefined);
  return (
    <form className="f" action={action}>
      <input type="hidden" name="customer_id" value={customerId} />
      {state?.error && (
        <p className="err full" role="alert">
          {tr(state.error)}
        </p>
      )}
      <label>
        {t("group")}
        <select
          className="in"
          name="trip_id"
          required
          onChange={(e) => {
            const price = e.currentTarget.form?.elements.namedItem("price") as HTMLInputElement | null;
            const trip = trips.find((x) => x.id === e.target.value);
            if (price && trip) price.value = String(trip.price);
          }}
        >
          {trips.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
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
        <input type="number" name="price" min={0} step="1" defaultValue={trips[0]?.price ?? 0} inputMode="numeric" />
      </label>
      <div style={{ alignSelf: "end" }}>
        <button className="btn pri" type="submit" disabled={pending} style={{ minHeight: 42 }}>
          {t("bookBtn")}
        </button>
      </div>
    </form>
  );
}

export function BookingEditForm({ bookingId, roomSize, price, currency }: { bookingId: string; roomSize: number; price: number; currency: string }) {
  const tr = useTranslations();
  const t = useTranslations("pilgrims");
  const [state, action, pending] = useActionState(editBooking, undefined);
  return (
    <form className="f" action={action}>
      <input type="hidden" name="booking_id" value={bookingId} />
      {state?.error && <p className="err full" role="alert">{tr(state.error)}</p>}
      <label>
        {t("room")}
        <select className="in" name="room_size" defaultValue={String(roomSize)}>
          {[4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>{t(`rooms.${n}`)}</option>
          ))}
        </select>
      </label>
      <label>
        {t("price")} ({currency})
        <input type="number" name="price" min={0} step="1" defaultValue={price} inputMode="numeric" />
      </label>
      <div style={{ alignSelf: "end" }}>
        <button className="btn" type="submit" disabled={pending} style={{ minHeight: 42 }}>{t("saveBooking")}</button>
      </div>
    </form>
  );
}

export function RefundForm({ bookingId, max, currency }: { bookingId: string; max: number; currency: string }) {
  const tr = useTranslations();
  const t = useTranslations("pilgrims");
  const p = useTranslations("payments");
  const [state, action, pending] = useActionState(addRefund, undefined);
  return (
    <form className="f" action={action}>
      <input type="hidden" name="booking_id" value={bookingId} />
      {state?.error && <p className="err full" role="alert">{tr(state.error)}</p>}
      <p className="muted full" style={{ margin: 0 }}>{t("refundHint")}</p>
      <label>
        {p("amount")} ({currency})
        <input type="number" name="amount" min={1} max={max} step="1" required inputMode="numeric" />
      </label>
      <label>
        {p("method")}
        <select className="in" name="method" defaultValue="cash">
          {(["cash", "ccp", "transfer", "card", "other"] as const).map((m) => (
            <option key={m} value={m}>{p(`methods.${m}`)}</option>
          ))}
        </select>
      </label>
      <div style={{ alignSelf: "end" }}>
        <button className="btn" type="submit" disabled={pending} style={{ minHeight: 42 }}>{t("refundSave")}</button>
      </div>
    </form>
  );
}
