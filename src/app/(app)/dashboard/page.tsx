import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { SEASON_1448 } from "@/modules/umrah";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { daysBetween, formatDate, formatMoney } from "@/shared/utils/dates";
import { Icon } from "@/shared/ui/Icon";
import { getSeasonOverview } from "../season-overview";
import { TripCard, VisaBadge } from "../ui";

export default async function Dashboard() {
  const o = await getSeasonOverview();
  const t = await getTranslations("dashboard");
  const g = await getTranslations("groups");
  const n = await getTranslations("nav");
  const tag = intlTag((await getLocale()) as Locale);
  const { agency } = o.session;
  const pct = o.travellers ? Math.round((o.readyCount / o.travellers) * 100) : 100;

  const keyDates = [
    ["lastVisa", SEASON_1448.lastVisa],
    ["lastEntry", SEASON_1448.lastEntry],
    ["lastExit", SEASON_1448.lastExit],
  ] as const;

  return (
    <>
      <div className="head">
        <div>
          <h1>{t("hello", { agency: agency.name })}</h1>
          <p className="sub-t">{t("sub")}</p>
        </div>
        <Link className="btn pri" href="/groups/new">
          <Icon name="plus" /> {g("new")}
        </Link>
      </div>

      <section className="card" aria-labelledby="fix">
        <h2 id="fix">{t("fix")}</h2>
        {o.alerts.length === 0 ? (
          <p className="empty">{t("nothingToFix")}</p>
        ) : (
          o.alerts.slice(0, 8).map((a, i) => (
            <div className="alert" key={i}>
              <span className="pt" />
              <div>
                {a.kind === "ref"
                  ? `${a.tripName} · ${t("issue.brn", { hotel: a.which === "makkah" ? g("makkah") : g("madinah") })}`
                  : `${a.name} · ${t(`issue.${a.issue}`)}`}
                <small>
                  {a.kind === "pilgrim" ? `${a.tripName} · ` : ""}
                  {t("days", { n: daysBetween(o.today, a.departure) })}
                </small>
              </div>
              <Link className="btn" href={`/groups/${a.tripId}`}>
                {t("open")}
              </Link>
            </div>
          ))
        )}
      </section>

      <div className="g3">
        <section className="card kpi">
          <span>{t("ready")}</span>
          <b className="big">{o.travellers ? `${pct}%` : "—"}</b>
          {o.travellers > 0 && (
            <span className={`b ${o.notReady ? "bad" : "ok"}`}>
              <bdi dir="ltr">{o.readyCount} / {o.travellers}</bdi>
            </span>
          )}
        </section>
        <section className="card kpi gold">
          <span>{t("balances")}</span>
          <b className="big">{formatMoney(o.balance, agency.currency, tag)}</b>
        </section>
        <section className="card kpi">
          <span>{t("nextVisa")}</span>
          <b className="big">
            {o.nextVisa?.visa && "days" in o.nextVisa.visa ? t("days", { n: o.nextVisa.visa.days }) : "—"}
          </b>
          {o.nextVisa && (
            <>
              <VisaBadge visa={o.nextVisa.visa} /> <span className="muted">{o.nextVisa.name}</span>
            </>
          )}
        </section>
      </div>

      <div className="g21">
        <section className="card">
          <h2>{t("departures")}</h2>
          {o.trips.length === 0 ? (
            <div className="empty">
              <p>{t("noDepartures")}</p>
              <Link className="btn pri" href="/groups/new">
                <Icon name="plus" /> {t("createFirst")}
              </Link>
            </div>
          ) : (
            o.trips.slice(0, 6).map((trip) => <TripCard key={trip.id} trip={trip} today={o.today} tag={tag} />)
          )}
        </section>
        <section className="card">
          <h2>{t("keyDates")}</h2>
          {keyDates.map(([k, d]) => (
            <div className="kd" key={k}>
              <span>
                {t(k)}
                <br />
                <small className="muted">{formatDate(d, tag)}</small>
              </span>
              <b>{t("days", { n: Math.max(0, daysBetween(o.today, d)) })}</b>
            </div>
          ))}
        </section>
      </div>

      <section className="card">
        <h2>{t("activity")}</h2>
        {o.payments.length === 0 ? (
          <p className="empty">{t("noActivity")}</p>
        ) : (
          <table className="stack">
            <thead>
              <tr>
                <th>{n("pilgrims")}</th>
                <th>{n("groups")}</th>
                <th>{t("method")}</th>
                <th className="n">{t("amount")}</th>
              </tr>
            </thead>
            <tbody>
              {o.payments.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.who}
                    <div className="muted">{formatDate(p.paid_at, tag)} · {t("receipt", { n: p.receipt_no })}</div>
                  </td>
                  <td>{p.trip}</td>
                  <td>{t(`methods.${p.method}`)}</td>
                  <td className="n">{formatMoney(p.amount, agency.currency, tag)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
