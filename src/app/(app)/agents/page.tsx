import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ONPO_SUBCONTRACT_LIMIT } from "@/modules/subagents";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatMoney } from "@/shared/utils/dates";
import { AgentForm } from "./AgentForm";
import { getAgentsOverview } from "./data";

export default async function AgentsPage() {
  const { agency, agents } = await getAgentsOverview();
  const t = await getTranslations("agents");
  const tag = intlTag((await getLocale()) as Locale);
  const money = (n: number) => formatMoney(n, agency.currency, tag);
  const algeria = agency.country === "DZ";

  return (
    <>
      <div className="head">
        <div>
          <h1>{t("title")}</h1>
          <p className="sub-t">{t("sub")}</p>
        </div>
        {algeria && (
          <span className={`b ${agents.length >= ONPO_SUBCONTRACT_LIMIT ? "bad" : "ok"}`}>
            {t("limit", { n: agents.length, max: ONPO_SUBCONTRACT_LIMIT })}
          </span>
        )}
      </div>
      <section className="card">
        {agents.length === 0 ? (
          <p className="empty">{t("empty")}</p>
        ) : (
          <table className="stack">
            <thead>
              <tr>
                <th>{t("name")}</th>
                <th className="n">{t("pilgrims")}</th>
                <th className="n">{t("commission")}</th>
                <th className="n">{t("owed")}</th>
                <th className="n">{t("unpaid")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {agents.map(({ agent, rows, owed, unpaid }) => (
                <tr key={agent.id}>
                  <td>
                    <b>{agent.name}</b>
                    <div className="muted">{[agent.city, agent.phone].filter(Boolean).join(" · ") || "—"}</div>
                  </td>
                  <td className="n">{rows.length}</td>
                  <td className="n">{money(agent.commission)}</td>
                  <td className="n">{money(owed)}</td>
                  <td className="n">{unpaid ? <span style={{ color: "var(--bad)" }}>{money(unpaid)}</span> : "—"}</td>
                  <td>
                    <Link className="btn" href={`/agents/${agent.id}`}>{t("statement")}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {(!algeria || agents.length < ONPO_SUBCONTRACT_LIMIT) && (
        <section className="card">
          <h2>{t("new")}</h2>
          <AgentForm currency={agency.currency} />
        </section>
      )}
    </>
  );
}
