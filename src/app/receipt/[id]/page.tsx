import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { requireAgency } from "@/modules/accounts";
import { getPayment, paidByBooking } from "@/modules/finance";
import { getBooking } from "@/modules/bookings";
import { getCustomer } from "@/modules/customers";
import { getTrips } from "@/modules/trips";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatDate, formatMoney } from "@/shared/utils/dates";
import { isId } from "@/shared/utils/ids";
import { Logo } from "@/shared/ui/Icon";
import { PrintButton } from "./PrintButton";

/** Printable receipt. Shown in the agency's current language plus Arabic, so it works for any pilgrim. */
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const { db, agency } = await requireAgency();
  const payment = await getPayment(db, id);
  if (!payment) notFound();
  const booking = await getBooking(db, payment.booking_id);
  if (!booking) notFound();
  const [customer, trips, paid] = await Promise.all([
    getCustomer(db, booking.customer_id),
    getTrips(db, [booking.trip_id]),
    paidByBooking(db, [booking.id]),
  ]);
  const trip = trips.get(booking.trip_id);
  const locale = (await getLocale()) as Locale;
  const tag = intlTag(locale);
  const t = await getTranslations("receipt");
  const p = await getTranslations("payments");
  const ar = await getTranslations({ locale: "ar", namespace: "receipt" });
  const arP = await getTranslations({ locale: "ar", namespace: "payments" });
  const money = (n: number) => formatMoney(n, agency.currency, tag);
  const total = paid.get(booking.id) ?? 0;
  const refund = payment.amount < 0;
  const title = refund ? t("refundTitle") : t("title");
  const titleAr = refund ? ar("refundTitle") : ar("title");

  const rows: [string, string, React.ReactNode][] = [
    [t("from"), ar("from"), customer ? `${customer.last_name} ${customer.first_name}` : "—"],
    [t("passport"), ar("passport"), customer?.passport_no ?? "—"],
    [t("trip"), ar("trip"), trip ? `${trip.name} · ${formatDate(trip.departure_date, tag)}` : "—"],
    [t("amount"), ar("amount"), <b key="a" style={{ fontSize: 20 }}>{money(payment.amount)}</b>],
    [t("method"), ar("method"), `${p(`methods.${payment.method}`)}${locale === "ar" ? "" : ` · ${arP(`methods.${payment.method}`)}`}`],
    [t("totalPrice"), ar("totalPrice"), money(booking.price)],
    [t("paidToDate"), ar("paidToDate"), money(total)],
    [t("balance"), ar("balance"), money(Math.max(0, booking.price - total))],
  ];

  return (
    <div className="receipt-page">
      <style>{`
        .receipt-page{max-width:760px;margin:24px auto;padding:0 16px}
        .receipt{background:#fff;color:#0D1C42;border:1px solid #E4E2DA;border-radius:14px;padding:28px}
        .receipt .top{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;border-bottom:3px solid #22396F;padding-bottom:14px;margin-bottom:16px}
        .receipt .mark{display:flex;gap:10px;align-items:center}.receipt .mark svg{width:44px;height:44px}
        .receipt td{border-bottom:1px solid #EEE;padding:9px 6px}.receipt td.l{color:#5A6380;width:30%}.receipt td.r{color:#5A6380;width:30%;text-align:end;direction:rtl}
        .receipt .sign{display:flex;justify-content:flex-end;margin-top:40px;color:#5A6380;font-size:13px}
        .receipt .sign span{border-top:1px solid #999;padding-top:6px;min-width:240px;text-align:center}
        .actions{display:flex;gap:8px;margin-bottom:14px}
        @media print{.actions{display:none}body{background:#fff}.receipt-page{margin:0;max-width:none}.receipt{border:0}}
      `}</style>
      <div className="actions">
        {customer && (
          <Link className="btn" href={`/pilgrims/${customer.id}`}>
            <span className="arr">←</span> {t("back")}
          </Link>
        )}
        <PrintButton label={t("print")} />
      </div>
      <article className="receipt">
        <div className="top">
          <div className="mark">
            <Logo ring="#0D1C42" hole="#FFFFFF" />
            <div>
              <b style={{ fontSize: 18 }}>{agency.name}</b>
              {agency.license_no && (
                <div style={{ color: "#5A6380", fontSize: 13 }}>
                  {t("license")} {agency.license_no} · {ar("license")} {agency.license_no}
                </div>
              )}
            </div>
          </div>
          <div style={{ textAlign: "end" }}>
            <b>
              {title}
              {locale === "ar" ? "" : ` · ${titleAr}`}
            </b>
            <div style={{ fontSize: 22, fontWeight: 700 }}>№ {payment.receipt_no}</div>
            <div style={{ color: "#5A6380", fontSize: 13 }}>{formatDate(payment.paid_at, tag)}</div>
          </div>
        </div>
        <table>
          <tbody>
            {rows.map(([l, r, v]) => (
              <tr key={l}>
                <td className="l">{l}</td>
                <td>{v}</td>
                <td className="r">{locale === "ar" ? "" : r}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="sign">
          <span>
            {t("sign")}
            {locale === "ar" ? "" : <><br />{ar("sign")}</>}
          </span>
        </div>
      </article>
    </div>
  );
}
