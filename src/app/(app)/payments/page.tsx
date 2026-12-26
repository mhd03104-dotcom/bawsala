import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatMoney } from "@/shared/utils/dates";
import { getBalances } from "./data";

const MAX_ROWS = 200;

export default async function PaymentsPage() {
  const { agency, rows: booked } = await getBalances();
  const t = await getTranslations("payments");
  const pl = await getTranslations("pilgrims");
  const tag = intlTag((await getLocale()) as Locale);
  const money = (n: number) => formatMoney(n, agency.currency, tag);
  const total = booked.reduce((s, r) => s + r.booking.price, 0);
  const got = booked.reduce((s, r) => s + r.paid, 0);

  return (
    <>
      <div className="head">
        <div>
          <h1>{t("title")}</h1>
          <p className="sub-t">{t("sub", { a: money(got), b: money(total) })}</p>
        </div>
      </div>
      <section className="card">
        {booked.length === 0 ? (
          <p className="empty">{t("empty")}</p>
        ) : (
          <table className="stack">
            <thead>
              <tr>
                <th>{pl("identity")}</th>
                <th>{pl("group")}</th>
                <th className="n">{pl("price")}</th>
                <th className="n">{t("paid")}</th>
                <th className="n">{t("balance")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {booked.slice(0, MAX_ROWS).map((r) => (
                <tr key={r.booking.id}>
                  <td>
                    <Link href={`/pilgrims/${r.customer.id}`}>
                      {r.customer.last_name} {r.customer.first_name}
                    </Link>
                  </td>
                  <td>{r.trip?.name}</td>
                  <td className="n">{money(r.booking.price)}</td>
                  <td className="n">{money(r.paid)}</td>
                  <td className="n">
                    {r.balance > 0 ? <b style={{ color: "var(--bad)" }}>{money(r.balance)}</b> : <span className="b ok">{t("full")}</span>}
                  </td>
                  <td>
                    {r.balance > 0 && (
                      <Link className="btn pri" href={`/pilgrims/${r.customer.id}`}>
                        {t("record")}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {booked.length > MAX_ROWS && <p className="empty">{pl("more", { n: MAX_ROWS, total: booked.length })}</p>}
      </section>
    </>
  );
}
