import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { SEASON_1448 } from "@/modules/umrah";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { addDays, daysBetween, formatDate } from "@/shared/utils/dates";
import { getSeasonOverview } from "../season-overview";
import { VisaBadge } from "../ui";

export default async function CalendarPage() {
  const o = await getSeasonOverview();
  const t = await getTranslations("calendar");
  const tag = intlTag((await getLocale()) as Locale);
  const trips = o.trips.filter((x) => x.visa);
  const start = addDays(o.today, -14);
  const end = SEASON_1448.lastExit;
  const span = Math.max(1, daysBetween(start, end));
  const pos = (d: string) => Math.max(0, Math.min(100, (daysBetween(start, d) / span) * 100));

  return (
    <>
      <div className="head">
        <div>
          <h1>{t("title")}</h1>
          <p className="sub-t">{t("sub")}</p>
        </div>
      </div>
      {trips.length === 0 ? (
        <div className="card empty">{t("empty")}</div>
      ) : (
        <>
          <section className="card">
            {trips.map((x) => {
              const w = x.visa!;
              return (
                <div key={x.id} style={{ display: "grid", gridTemplateColumns: "minmax(140px,220px) minmax(0,1fr)", gap: 12, alignItems: "center", padding: "12px 0", borderTop: "1px solid var(--line)" }}>
                  <div>
                    <Link href={`/groups/${x.id}`}><b>{x.name}</b></Link>
                    <br />
                    <VisaBadge visa={w} />
                  </div>
                  <div style={{ position: "relative", height: 30, background: "var(--bg)", borderRadius: 8 }} title={`${t("window")}: ${formatDate(w.opens, tag)} → ${formatDate(w.closes, tag)}`}>
                    <span style={{ position: "absolute", top: 4, bottom: 4, insetInlineStart: `${pos(w.opens)}%`, width: `${Math.max(1, pos(w.closes) - pos(w.opens))}%`, background: "var(--hl)", border: "1px solid var(--royal)", borderRadius: 6 }} />
                    <span style={{ position: "absolute", top: 0, bottom: 0, width: 3, insetInlineStart: `${pos(x.departure_date)}%`, background: "var(--royal)", borderRadius: 2 }} />
                    <span style={{ position: "absolute", top: -6, bottom: -6, width: 2, insetInlineStart: `${pos(o.today)}%`, background: "var(--bad)" }} />
                    <span style={{ position: "absolute", top: -6, bottom: -6, width: 2, insetInlineStart: `${pos(SEASON_1448.lastVisa)}%`, background: "var(--gold)" }} />
                  </div>
                </div>
              );
            })}
            <div className="row muted" style={{ justifyContent: "flex-start", gap: 16, marginTop: 12, fontSize: 13 }}>
              <span><i style={{ display: "inline-block", width: 12, height: 12, borderRadius: 3, background: "var(--hl)", border: "1px solid var(--royal)", verticalAlign: -1 }} /> {t("window")}</span>
              <span><i style={{ display: "inline-block", width: 12, height: 12, borderRadius: 3, background: "var(--royal)", verticalAlign: -1 }} /> {t("departure")}</span>
              <span><i style={{ display: "inline-block", width: 12, height: 12, borderRadius: 3, background: "var(--bad)", verticalAlign: -1 }} /> {t("today")}</span>
              <span><i style={{ display: "inline-block", width: 12, height: 12, borderRadius: 3, background: "var(--gold)", verticalAlign: -1 }} /> {t("cutoff")}</span>
            </div>
          </section>
          <section className="card">
            <table className="stack">
              <thead>
                <tr>
                  <th>{t("departure")}</th>
                  <th>{t("window")}</th>
                  <th>{t("return")}</th>
                  <th>{t("status")}</th>
                </tr>
              </thead>
              <tbody>
                {trips.map((x) => (
                  <tr key={x.id}>
                    <td><Link href={`/groups/${x.id}`}>{x.name}</Link><div className="muted">{formatDate(x.departure_date, tag)}</div></td>
                    <td>{formatDate(x.visa!.opens, tag)} → {formatDate(x.visa!.closes, tag)}</td>
                    <td>{formatDate(x.return_date, tag)}</td>
                    <td><VisaBadge visa={x.visa} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </>
  );
}
