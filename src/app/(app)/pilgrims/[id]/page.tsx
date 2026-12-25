import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatDate, formatMoney } from "@/shared/utils/dates";
import { getPilgrim } from "../data";
import { toggleDocument } from "../actions";
import { BookingForm, PaymentForm } from "./forms";

export default async function PilgrimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getPilgrim(id);
  if (!data) notFound();
  const { agency, row, bookings, payments, availableTrips } = data;
  const c = row.customer;
  const t = await getTranslations("pilgrims");
  const p = await getTranslations("payments");
  const tag = intlTag((await getLocale()) as Locale);
  const money = (n: number) => formatMoney(n, agency.currency, tag);

  const docs = [
    ["photo_ok", t("photo"), c.photo_ok],
    ["vaccine_ok", t("vaccine"), c.vaccine_ok],
  ] as const;

  return (
    <>
      <div className="head">
        <div>
          <Link className="btn" href="/pilgrims">
            ← {t("back")}
          </Link>
          <h1 style={{ marginTop: 10 }}>
            {c.last_name} {c.first_name}
          </h1>
          {c.last_name_ar && (
            <p className="sub-t" dir="rtl">
              {c.last_name_ar} {c.first_name_ar}
            </p>
          )}
        </div>
        <div className="row">
          {row.booking && (
            <Link className="btn" href={`/pilgrims/${c.id}/contract`}>
              {t("contract")}
            </Link>
          )}
          {!row.trip || row.past ? null : row.issues.length ? (
            row.issues.map((i) => (
              <span key={i} className={`b ${i === "balance" ? "warn" : "bad"}`}>
                {t(`issues.${i}`)}
              </span>
            ))
          ) : (
            <span className="b ok">{t("ready")}</span>
          )}
        </div>
      </div>

      <div className="g21">
        <section className="card">
          <h2>{t("identity")}</h2>
          <table className="stack">
            <tbody>
              {(
                [
                  [t("sex"), c.sex === "F" ? t("woman") : t("man")],
                  [t("birthDate"), c.birth_date ? formatDate(c.birth_date, tag) : "—"],
                  [t("phone"), c.phone ? <a href={`https://wa.me/${c.phone.replace(/\D/g, "")}`} dir="ltr">{c.phone}</a> : "—"],
                  [t("family"), c.family_key ?? "—"],
                  [t("passportNo"), c.passport_no ?? "—"],
                  [
                    t("passportExpiry"),
                    <>
                      {c.passport_expiry ? formatDate(c.passport_expiry, tag) : "—"}{" "}
                      {row.issues.includes("passport") && <span className="b bad">{t("issues.passport")}</span>}
                    </>,
                  ],
                ] as [string, React.ReactNode][]
              ).map(([k, v]) => (
                <tr key={k}>
                  <td className="muted" style={{ width: "40%" }}>{k}</td>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card">
          <h2>{t("documents")}</h2>
          {docs.map(([flag, label, on]) => (
            <form key={flag} action={toggleDocument} className="kd" style={{ alignItems: "center" }}>
              <input type="hidden" name="id" value={c.id} />
              <input type="hidden" name="flag" value={flag} />
              <input type="hidden" name="value" value={String(!on)} />
              <span>
                {label}
                <br />
                <span className={`b ${on ? "ok" : "bad"}`}>{on ? t("received") : t("missing")}</span>
              </span>
              <button className="btn" type="submit">
                {on ? t("unmark") : t("mark")}
              </button>
            </form>
          ))}
        </section>
      </div>

      {bookings.map(({ booking, trip, paid }) => {
        const balance = Math.max(0, booking.price - paid);
        const mine = payments.filter((x) => x.booking_id === booking.id);
        return (
          <section className="card" key={booking.id}>
            <div className="row">
              <h2 style={{ margin: 0 }}>
                {trip ? <Link href={`/groups/${trip.id}`}>{trip.name}</Link> : t("booking")}
              </h2>
              <span className="muted">
                {trip && `${formatDate(trip.departure_date, tag)} · `}
                {t(`rooms.${booking.room_size}`)}
              </span>
            </div>
            <div className="g3" style={{ margin: "14px 0" }}>
              <div className="kpi">
                <span>{t("price")}</span>
                <b className="big" style={{ fontSize: 24 }}>{money(booking.price)}</b>
              </div>
              <div className="kpi">
                <span>{p("paid")}</span>
                <b className="big" style={{ fontSize: 24 }}>{money(paid)}</b>
              </div>
              <div className="kpi gold">
                <span>{p("balance")}</span>
                <b className="big" style={{ fontSize: 24 }}>{balance > 0 ? money(balance) : p("full")}</b>
              </div>
            </div>
            {balance > 0 && <PaymentForm bookingId={booking.id} balance={balance} currency={agency.currency} />}
            <h2 style={{ marginTop: 18 }}>{p("history")}</h2>
            {mine.length === 0 ? (
              <p className="muted">{p("none")}</p>
            ) : (
              <table className="stack">
                <thead>
                  <tr>
                    <th>{p("receipt")}</th>
                    <th>{p("method")}</th>
                    <th className="n">{p("amount")}</th>
                  </tr>
                </thead>
                <tbody>
                  {mine.map((x) => (
                    <tr key={x.id}>
                      <td>
                        <Link href={`/receipt/${x.id}`}>№ {x.receipt_no}</Link>
                        <div className="muted">{formatDate(x.paid_at, tag)}</div>
                      </td>
                      <td>{p(`methods.${x.method}`)}</td>
                      <td className="n">{money(x.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        );
      })}

      {availableTrips.length > 0 && (
        <section className="card">
          <h2>{t("book")}</h2>
          <BookingForm customerId={c.id} currency={agency.currency} trips={availableTrips.map((x) => ({ id: x.id, name: x.name, price: x.price }))} />
        </section>
      )}
    </>
  );
}
