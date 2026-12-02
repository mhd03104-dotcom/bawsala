import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatDate, formatMoney } from "@/shared/utils/dates";
import { Icon } from "@/shared/ui/Icon";
import { listPilgrims, type PilgrimRow } from "./data";

const FILTERS = ["all", "notReady", "balance", "ready"] as const;
type Filter = (typeof FILTERS)[number];

function keep(r: PilgrimRow, f: Filter) {
  if (f === "notReady") return r.issues.some((i) => i !== "balance");
  if (f === "balance") return r.balance > 0;
  if (f === "ready") return !!r.trip && !r.past && r.issues.length === 0;
  return true;
}

export default async function PilgrimsPage({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").slice(0, 80);
  const filter: Filter = (FILTERS as readonly string[]).includes(sp.f ?? "") ? (sp.f as Filter) : "all";
  const { agency, rows } = await listPilgrims(q);
  const t = await getTranslations("pilgrims");
  const tag = intlTag((await getLocale()) as Locale);
  const shown = rows.filter((r) => keep(r, filter));
  const link = (f: Filter) => `/pilgrims?${new URLSearchParams({ ...(q ? { q } : {}), ...(f !== "all" ? { f } : {}) })}`;

  return (
    <>
      <div className="head">
        <div>
          <h1>{t("title")}</h1>
          <p className="sub-t">{t("sub")}</p>
        </div>
        <Link className="btn pri" href="/pilgrims/new">
          <Icon name="plus" /> {t("new")}
        </Link>
      </div>
      <div className="row" style={{ justifyContent: "flex-start", marginBottom: 12 }}>
        {FILTERS.map((f) => (
          <Link key={f} className={`btn${filter === f ? " pri" : ""}`} href={link(f)} aria-current={filter === f ? "page" : undefined}>
            {t(`filters.${f}`)} · {rows.filter((r) => keep(r, f)).length}
          </Link>
        ))}
      </div>
      <section className="card">
        {shown.length === 0 ? (
          <div className="empty">
            <p>{q ? t("noMatch", { q }) : t("empty")}</p>
            {!q && (
              <Link className="btn pri" href="/pilgrims/new">
                <Icon name="plus" /> {t("new")}
              </Link>
            )}
          </div>
        ) : (
          <table className="stack">
            <thead>
              <tr>
                <th>{t("identity")}</th>
                <th>{t("group")}</th>
                <th>{t("passportExpiry")}</th>
                <th className="n">{t("price")}</th>
                <th>{t("status")}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.customer.id}>
                  <td>
                    <Link href={`/pilgrims/${r.customer.id}`}>
                      <b>
                        {r.customer.last_name} {r.customer.first_name}
                      </b>
                    </Link>
                    {r.customer.last_name_ar && (
                      <div className="muted" dir="rtl">
                        {r.customer.last_name_ar} {r.customer.first_name_ar}
                      </div>
                    )}
                    <div className="muted">{r.customer.passport_no ?? "—"}</div>
                  </td>
                  <td>{r.trip?.name ?? <span className="muted">{t("noGroup")}</span>}</td>
                  <td>{r.customer.passport_expiry ? formatDate(r.customer.passport_expiry, tag) : "—"}</td>
                  <td className="n">
                    {r.booking ? formatMoney(r.paid, agency.currency, tag) : "—"}
                    {r.balance > 0 && <div style={{ color: "var(--bad)" }}>−{formatMoney(r.balance, agency.currency, tag)}</div>}
                  </td>
                  <td>
                    {!r.trip || r.past ? (
                      <span className="b neu">—</span>
                    ) : r.issues.length ? (
                      r.issues.map((i) => (
                        <span key={i} className={`b ${i === "balance" ? "warn" : "bad"}`}>
                          {t(`issues.${i}`)}
                        </span>
                      ))
                    ) : (
                      <span className="b ok">{t("ready")}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
