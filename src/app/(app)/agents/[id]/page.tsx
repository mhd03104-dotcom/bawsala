import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatDate, formatMoney, todayISO } from "@/shared/utils/dates";
import { PrintButton } from "../../groups/[id]/PrintButton";
import { AgentForm } from "../AgentForm";
import { removeAgent } from "../actions";
import { getAgentsOverview } from "../data";
import { ConfirmButton } from "@/shared/ui/ConfirmButton";

export default async function AgentStatement({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { agency, agents } = await getAgentsOverview();
  const entry = agents.find((a) => a.agent.id === id);
  if (!entry) notFound();
  const { agent, rows, owed, unpaid } = entry;
  const t = await getTranslations("agents");
  const pay = await getTranslations("payments");
  const pl = await getTranslations("pilgrims");
  const confirm = await getTranslations("confirm");
  const tag = intlTag((await getLocale()) as Locale);
  const money = (n: number) => formatMoney(n, agency.currency, tag);

  return (
    <>
      <div className="head">
        <div>
          <Link className="btn noprint" href="/agents"><span className="arr">←</span> {t("title")}</Link>
          <h1 style={{ marginTop: 10 }}>{t("statementTitle", { name: agent.name })}</h1>
          <p className="sub-t">{agency.name} · {formatDate(todayISO(agency.time_zone), tag)}</p>
        </div>
        <div className="noprint"><PrintButton label={t("statement")} /></div>
      </div>
      <section className="card">
        {rows.length === 0 ? (
          <p className="empty">—</p>
        ) : (
          <table className="stack">
            <thead>
              <tr>
                <th>{pl("identity")}</th>
                <th>{pl("group")}</th>
                <th className="n">{pl("price")}</th>
                <th className="n">{pay("paid")}</th>
                <th className="n">{pay("balance")}</th>
                <th className="n">{t("commission")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.booking.id}>
                  <td>{r.customer ? `${r.customer.last_name} ${r.customer.first_name}` : "—"}</td>
                  <td>{r.trip?.name ?? "—"}</td>
                  <td className="n">{money(r.booking.price)}</td>
                  <td className="n">{money(r.paid)}</td>
                  <td className="n">{money(Math.max(0, r.booking.price - r.paid))}</td>
                  <td className="n">{money(agent.commission)}</td>
                </tr>
              ))}
              <tr>
                <td><b>{t("total")}</b></td>
                <td>{rows.length} {t("pilgrims").toLowerCase()}</td>
                <td className="n"></td>
                <td className="n"></td>
                <td className="n"><b>{money(unpaid)}</b></td>
                <td className="n"><b>{money(owed)}</b></td>
              </tr>
            </tbody>
          </table>
        )}
      </section>
      <section className="card noprint">
        <h2>{t("save")}</h2>
        <AgentForm agent={agent} currency={agency.currency} />
        {agency.role === "owner" && <form action={removeAgent} style={{ marginTop: 14 }}>
          <input type="hidden" name="id" value={agent.id} />
          <ConfirmButton label={`${t("delete")} · ${agent.name}`} question={confirm("delete")} />
        </form>}
      </section>
    </>
  );
}
