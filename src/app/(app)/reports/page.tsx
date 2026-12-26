import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ANNUAL_REPORT_DUE } from "@/modules/umrah";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatDate, formatMonth } from "@/shared/utils/dates";
import { listReports } from "./data";

export default async function ReportsPage() {
  const { season, months, today } = await listReports();
  const t = await getTranslations("reports");
  const tag = intlTag((await getLocale()) as Locale);
  const badge = (sent: string | null, over: boolean) =>
    sent ? <span className="b ok">{t("sentOn", { date: formatDate(sent, tag) })}</span>
      : over ? <span className="b warn">{t("toSend")}</span>
        : <span className="b neu">{t("inProgress")}</span>;

  return (
    <>
      <div className="head"><div><h1>{t("title")}</h1><p className="sub-t">{t("sub")}</p></div></div>
      <p className="note" style={{ marginBottom: 16 }}>{t("noForm")}</p>
      <section className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>{t("annual", { season: season.id })}</h2>
          {badge(season.sent, today > ANNUAL_REPORT_DUE)}
        </div>
        <p className="muted">{t("annualDue", { date: formatDate(ANNUAL_REPORT_DUE, tag) })}</p>
        <div className="row">
          <span>{t("soFar", { trips: season.totals.trips, pilgrims: season.totals.pilgrims })}</span>
          <Link className="btn pri" href={`/reports/${season.id}`}>{t("open")}</Link>
        </div>
      </section>
      <section className="card">
        <h2>{t("monthly")}</h2>
        <table className="stack">
          <thead>
            <tr><th>{t("month")}</th><th className="n">{t("groups")}</th><th className="n">{t("pilgrims")}</th><th>{t("status")}</th><th></th></tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.id}>
                <td><b>{formatMonth(m.id, tag)}</b></td>
                <td className="n">{m.totals.trips}</td>
                <td className="n">{m.totals.pilgrims}</td>
                <td>{!m.sent && m.over && m.totals.trips === 0 ? <span className="b neu">{t("noDepartures")}</span> : badge(m.sent, m.over)}</td>
                <td className="n"><Link className="btn" href={`/reports/${m.id}`}>{t("open")}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
