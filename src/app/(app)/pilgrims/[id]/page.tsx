import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { dayIn, formatDate, formatMoney } from "@/shared/utils/dates";
import { nationalityName } from "@/modules/customers";
import type { FileKind } from "@/modules/documents";
import { waNumber } from "@/modules/umrah";
import { getPilgrim } from "../data";
import { toggleDocument, toggleCancel } from "../actions";
import { BookingEditForm, BookingForm, PaymentForm, RefundForm } from "./forms";
import { FileSlot } from "./FileSlot";
import { ConfirmButton } from "@/shared/ui/ConfirmButton";

export default async function PilgrimPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ blocked?: string; warn?: string }> }) {
  const { id } = await params;
  const { blocked, warn } = await searchParams;
  const data = await getPilgrim(id);
  if (!data) notFound();
  const { agency, row, bookings, payments, availableTrips, authors, files } = data;
  const c = row.customer;
  const t = await getTranslations("pilgrims");
  const p = await getTranslations("payments");
  const r = await getTranslations("receipt");
  const locale = (await getLocale()) as Locale;
  const tag = intlTag(locale);
  const tm = await getTranslations("team");
  const author = (id: string | null) => {
    const name = id && authors?.get(id);
    return name ? ` · ${name === "owner" ? tm("owner") : name}` : "";
  };
  const money = (n: number) => formatMoney(n, agency.currency, tag);

  const wa = waNumber(c.phone, agency.country);

  const slot = (kind: FileKind, label: string, children?: React.ReactNode) => {
    const f = files.find((x) => x.kind === kind);
    return (
      <FileSlot customerId={c.id} kind={kind} label={label} canRemove={agency.role === "owner"}
        file={f ? { mime: f.mime, version: f.path.slice(-12, -4), date: formatDate(dayIn(f.uploaded_at, agency.time_zone), tag) } : null}>
        {children}
      </FileSlot>
    );
  };
  const docFlag = (flag: "photo_ok" | "vaccine_ok", on: boolean) => (
    <form action={toggleDocument} className="row" style={{ justifyContent: "flex-start" }}>
      <input type="hidden" name="id" value={c.id} />
      <input type="hidden" name="flag" value={flag} />
      <input type="hidden" name="value" value={String(!on)} />
      <span className={`b ${on ? "ok" : "bad"}`}>{on ? t("received") : t("missing")}</span>
      <button className="btn" type="submit">{on ? t("unmark") : t("mark")}</button>
    </form>
  );

  return (
    <>
      <div className="head">
        <div>
          <Link className="btn" href="/pilgrims">
            <span className="arr">←</span> {t("back")}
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
          <Link className="btn" href={`/pilgrims/${c.id}/edit`}>
            {t("edit")}
          </Link>
          {row.booking && (
            <Link className="btn" href={`/pilgrims/${c.id}/contract`}>
              {t("contract")}
            </Link>
          )}
          {!row.trip || row.past ? null : (
            <>
            {row.issues.every((i) => i === "balance") && <span className="b ok">{t("ready")}</span>}
            {row.issues.map((i) => (
              <span key={i} className={`b ${i === "balance" ? "warn" : "bad"}`}>
                {t(`issues.${i}`)}
              </span>
            ))}
            </>
          )}
        </div>
      </div>

      {blocked && (
        <p className="note" role="alert" style={{ marginBottom: 16 }}>
          {t("deleteBlocked")}
        </p>
      )}

      {(warn === "booking" || warn === "payment" || warn === "full") && (
        <p className="note" role="alert" style={{ marginBottom: 16 }}>
          {t(`warn.${warn}`)}
        </p>
      )}

      <div className="g21">
        <section className="card">
          <h2>{t("identity")}</h2>
          <table>
            <tbody>
              {(
                [
                  [t("sex"), c.sex === "F" ? t("woman") : t("man")],
                  [t("birthDate"), c.birth_date ? formatDate(c.birth_date, tag) : "—"],
                  [t("phone"), c.phone ? (wa ? <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" dir="ltr">{c.phone}</a> : <span dir="ltr">{c.phone}</span>) : "—"],
                  [t("family"), c.family_key ?? "—"],
                  [t("nationality"), nationalityName(c.nationality, locale) ?? "—"],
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
          <h2>{t("documentsTitle")}</h2>
          {slot("passport", t("passport"))}
          {slot("photo", t("photo"), docFlag("photo_ok", c.photo_ok))}
          <div className="file">
            <div className="file-b">
              <b>{t("vaccine")}</b>
              {docFlag("vaccine_ok", c.vaccine_ok)}
            </div>
          </div>
        </section>
      </div>

      {bookings.map(({ booking, cancelled, trip, paid }) => {
        const balance = cancelled ? 0 : Math.max(0, booking.price - paid);
        const mine = payments.filter((x) => x.booking_id === booking.id);
        return (
          <section className="card" key={booking.id}>
            <div className="row">
              <h2 style={{ margin: 0 }}>
                {trip ? <Link href={`/groups/${trip.id}`}>{trip.name}</Link> : t("booking")}
              </h2>
              <span className="row">
                {cancelled && <span className="b bad">{t("cancelled")}</span>}
                <span className="muted">
                  {trip && `${formatDate(trip.departure_date, tag)} · `}
                  {t(`rooms.${booking.room_size}`)}
                </span>
              </span>
            </div>
            {cancelled && <p className="note" style={{ marginTop: 10 }}>{t("cancelledNote", { paid: money(paid) })}</p>}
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
                <b className="big" style={{ fontSize: 24 }}>{balance > 0 ? money(balance) : cancelled ? "—" : p("full")}</b>
              </div>
            </div>
            {balance > 0 && <PaymentForm bookingId={booking.id} balance={balance} currency={agency.currency} />}
            {!cancelled && (
              <details style={{ marginTop: 14 }}>
                <summary className="btn" style={{ display: "inline-flex" }}>{t("changeBooking")}</summary>
                <div style={{ marginTop: 10 }}>
                  <BookingEditForm bookingId={booking.id} roomSize={booking.room_size} price={booking.price} currency={agency.currency} />
                </div>
              </details>
            )}
            {paid > 0 && agency.role === "owner" && (
              <details style={{ marginTop: 10 }}>
                <summary className="btn" style={{ display: "inline-flex" }}>{t("refund")}</summary>
                <div style={{ marginTop: 10 }}>
                  <RefundForm bookingId={booking.id} max={paid} currency={agency.currency} />
                </div>
              </details>
            )}
            <form action={toggleCancel} style={{ marginTop: 10 }}>
              <input type="hidden" name="booking_id" value={booking.id} />
              <input type="hidden" name="cancel" value={String(!cancelled)} />
              {cancelled ? (
                <button className="btn" type="submit">{t("restoreBooking")}</button>
              ) : (
                <ConfirmButton label={t("cancelBooking")} question={`${t("cancelBooking")} · ${trip?.name ?? ""}?`} />
              )}
            </form>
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
                        {x.amount < 0 && <span className="b warn" style={{ marginInlineStart: 6 }}>{r("refundTitle")}</span>}
                        <div className="muted">{formatDate(x.paid_at, tag)}{author(x.created_by)}</div>
                      </td>
                      <td>{p(`methods.${x.method}`)}</td>
                      <td className="n" style={x.amount < 0 ? { color: "var(--bad)" } : undefined}>{money(x.amount)}</td>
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
