import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ANNUAL_REPORT_DUE } from "@/modules/umrah";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatDate, formatMoney, formatMonth } from "@/shared/utils/dates";
import { PrintButton } from "../../groups/[id]/PrintButton";
import { getReport } from "../data";
import { markSent } from "../actions";
import { RemarksForm } from "./RemarksForm";

/** The report itself is in Arabic or French, whatever language the app is in. */
export default async function ReportPage({ params, searchParams }: { params: Promise<{ period: string }>; searchParams: Promise<{ lang?: string }> }) {
  const { period: id } = await params;
  const r = await getReport(id);
  if (!r) notFound();
  const { agency, period, totals, note, today } = r;
  const lang: "ar" | "fr" = (await searchParams).lang === "fr" ? "fr" : "ar";
  const t = await getTranslations("reports");
  const d = await getTranslations({ locale: lang, namespace: "reports.doc" });
  const ui = intlTag((await getLocale()) as Locale);
  const tag = intlTag(lang);
  const dir = lang === "ar" ? "rtl" : "ltr";
  const month = period.kind === "month";
  const title = month ? d("titleMonth", { month: formatMonth(period.id, tag) }) : d("titleSeason", { season: period.id });
  const name = (c: { first_name: string; last_name: string; first_name_ar: string | null; last_name_ar: string | null }) =>
    lang === "ar" && c.last_name_ar && c.first_name_ar ? `${c.last_name_ar} ${c.first_name_ar} (${c.last_name} ${c.first_name})` : `${c.last_name} ${c.first_name}`;
  const missing = r.trips.flatMap((g) => (g.return < today ? g.pilgrims.filter((p) => !p.returned).map((p) => ({ g, c: p.customer })) : []));

  // What to fix before sending, with a link to the right page.
  const unchecked = r.trips.filter((g) => g.counts.missing > 0);
  const incomplete = r.trips.filter((g) => !g.makkah || !g.madinah || !g.guide);

  const summary: [string, number][] = [
    [d("trips"), totals.trips],
    [d("pilgrims"), totals.pilgrims],
    [d("men"), totals.men],
    [d("women"), totals.women],
    [d("subcontracted"), totals.subcontracted],
    [d("returned"), totals.returned],
    [d("travelling"), totals.travelling],
    [d("missing"), totals.missing],
  ];

  return (
    <>
      <div className="head noprint">
        <div>
          <Link className="btn" href="/reports"><span className="arr">←</span> {t("title")}</Link>
          <h1 style={{ marginTop: 10 }}>{month ? formatMonth(period.id, ui) : t("annual", { season: period.id })}</h1>
        </div>
        <div className="row">
          <Link className={`btn${lang === "ar" ? " pri" : ""}`} href={`/reports/${id}`} aria-current={lang === "ar" || undefined}>العربية</Link>
          <Link className={`btn${lang === "fr" ? " pri" : ""}`} href={`/reports/${id}?lang=fr`} aria-current={lang === "fr" || undefined}>Français</Link>
          <a className="btn" href={`/reports/${id}/export?lang=${lang}`}>{t("excel")}</a>
          <PrintButton label={t("print")} />
        </div>
      </div>

      <section className="card noprint">
        <h2>{t("before")}</h2>
        {!r.provisional && !unchecked.length && !incomplete.length && agency.license_no && <p><span className="b ok">{t("complete")}</span></p>}
        <ul className="todo">
          {r.provisional && <li>{t("provisional", { n: r.planned })}</li>}
          {!agency.license_no && <li>{t("noLicense")} <Link href="/settings">{t("fix")}</Link></li>}
          {unchecked.map((g) => (
            <li key={g.id}>{t("unchecked", { n: g.counts.missing, group: g.name })} <Link href={`/returns?group=${g.id}`}>{t("fix")}</Link></li>
          ))}
          {incomplete.map((g) => (
            <li key={g.id}>
              {t("incomplete", { group: g.name, what: [!g.makkah && t("makkah"), !g.madinah && t("madinah"), !g.guide && t("guide")].filter(Boolean).join(", ") })}{" "}
              <Link href={`/groups/${g.id}/edit`}>{t("fix")}</Link>
            </li>
          ))}
        </ul>
        <RemarksForm period={period.id} remarks={note?.remarks ?? ""} dir={dir} />
        <form action={markSent} className="row" style={{ justifyContent: "flex-start", marginTop: 14 }}>
          <input type="hidden" name="period" value={period.id} />
          <input type="hidden" name="sent" value={String(!note?.sent_at)} />
          {note?.sent_at && <span className="b ok">{t("sentOn", { date: formatDate(note.sent_at, ui) })}</span>}
          <button className="btn" type="submit">{note?.sent_at ? t("unsend") : t("markSent")}</button>
          <span className="muted">{month ? t("sentHint") : t("annualDue", { date: formatDate(ANNUAL_REPORT_DUE, ui) })}</span>
        </form>
      </section>

      <article className="card report" lang={lang} dir={dir}>
        <style>{"@page{size:A4 landscape;margin:12mm}"}</style>
        <header className="row report-top">
          <div>
            <b style={{ fontSize: 18 }}>{agency.name}</b>
            <div className="muted">{d("license")}: {agency.license_no ? <bdi>{agency.license_no}</bdi> : "—"}</div>
          </div>
          <div style={{ textAlign: "end" }}>
            <div className="muted">{d("to")}</div>
            <b>{d("office")}</b>
          </div>
        </header>
        <h1>{title}</h1>
        <p className="muted">
          {d("range", { from: formatDate(period.from, tag), to: formatDate(period.to, tag) })} · {d("asOf", { date: formatDate(today, tag) })}
          {r.provisional && <> · <b>{d("provisional")}</b></>}
        </p>

        <h2>{d("summary")}</h2>
        <dl className="sums">
          {summary.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>

        {!month && (
          <>
            <h2>{d("byMonth")}</h2>
            {r.months.length === 0 ? <p>{d("none")}</p> : (
              <table className="stack">
                <thead><tr><th>{d("month")}</th><th className="n">{d("trips")}</th><th className="n">{d("pilgrims")}</th><th className="n">{d("men")}</th><th className="n">{d("women")}</th><th className="n">{d("returned")}</th><th className="n">{d("missing")}</th></tr></thead>
                <tbody>
                  {r.months.map((m) => (
                    <tr key={m.month}><td>{formatMonth(m.month, tag)}</td><td className="n">{m.trips}</td><td className="n">{m.pilgrims}</td><td className="n">{m.men}</td><td className="n">{m.women}</td><td className="n">{m.returned}</td><td className="n">{m.missing}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </>
        )}

        <h2>{d("programmes")}</h2>
        {r.trips.length === 0 ? <p>{d("noTrips")}</p> : (
          <table className="stack">
            <thead>
              <tr><th>{d("group")}</th><th>{d("dates")}</th><th>{d("hotels")}</th><th>{d("guide")}</th><th className="n">{d("price")}</th><th className="n">{d("men")}</th><th className="n">{d("women")}</th><th className="n">{d("total")}</th><th className="n">{d("returned")}</th></tr>
            </thead>
            <tbody>
              {r.trips.map((g) => (
                <tr key={g.id}>
                  <td><b><bdi>{g.name}</bdi></b>{g.flight && <div className="muted">{d("flight")}: <bdi>{g.flight}</bdi></div>}</td>
                  <td className="date">{formatDate(g.departure, tag)}<br />{formatDate(g.return, tag)}</td>
                  <td>{d("makkah")}: <bdi>{g.makkah ?? "—"}</bdi><br />{d("madinah")}: <bdi>{g.madinah ?? "—"}</bdi></td>
                  <td>{g.guide ? <bdi>{g.guide}</bdi> : "—"}</td>
                  <td className="n">{formatMoney(g.price, g.currency, tag)}</td>
                  <td className="n">{g.counts.men}</td>
                  <td className="n">{g.counts.women}</td>
                  <td className="n"><b>{g.counts.pilgrims}</b></td>
                  <td className="n">{g.counts.returned}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!month && r.hotels.length > 0 && (
          <>
            <h2>{d("hotels")}</h2>
            <table className="stack">
              <thead><tr><th>{d("hotel")}</th><th>{d("city")}</th><th className="n">{d("trips")}</th><th className="n">{d("pilgrims")}</th></tr></thead>
              <tbody>{r.hotels.map((h) => <tr key={h.city + h.name}><td><bdi>{h.name}</bdi></td><td>{d(h.city)}</td><td className="n">{h.trips}</td><td className="n">{h.pilgrims}</td></tr>)}</tbody>
            </table>
          </>
        )}

        <h2>{d("partners")}</h2>
        {r.partners.length === 0 ? <p>{d("none")}</p> : (
          <table className="stack">
            <thead><tr><th>{d("partner")}</th><th>{d("city")}</th><th className="n">{d("pilgrims")}</th></tr></thead>
            <tbody>{r.partners.map((p) => <tr key={p.name + p.city}><td><bdi>{p.name}</bdi></td><td>{p.city ?? "—"}</td><td className="n">{p.pilgrims}</td></tr>)}</tbody>
          </table>
        )}

        <h2>{d("missingList")}</h2>
        {missing.length === 0 ? <p>{d("none")}</p> : (
          <table className="stack">
            <thead><tr><th>{d("name")}</th><th>{d("passport")}</th><th>{d("group")}</th><th>{d("returnDate")}</th></tr></thead>
            <tbody>
              {missing.map(({ g, c }) => <tr key={g.id + c.id}><td><bdi>{name(c)}</bdi></td><td><bdi>{c.passport_no ?? "—"}</bdi></td><td><bdi>{g.name}</bdi></td><td className="date">{formatDate(g.return, tag)}</td></tr>)}
            </tbody>
          </table>
        )}

        <div className="report-end">
        <h2>{d("remarks")}</h2>
        <p style={{ whiteSpace: "pre-wrap" }}>{note?.remarks || d("none")}</p>

        <div className="report-sign">{d("sign")}</div>
        </div>
      </article>
    </>
  );
}
