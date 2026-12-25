import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/shared/ui/Icon";
import { listPilgrims } from "../pilgrims/data";

export default async function DocsPage() {
  const { rows } = await listPilgrims("");
  const t = await getTranslations("docs");
  const pl = await getTranslations("pilgrims");
  const booked = rows.filter((r) => r.trip && !r.past);
  return (
    <>
      <div className="head"><div><h1>{t("title")}</h1><p className="sub-t">{t("sub")}</p></div></div>
      <section className="card">
        {booked.length === 0 ? <p className="empty">{t("empty")}</p> : (
          <table className="stack">
            <thead><tr><th>{pl("identity")}</th><th>{pl("group")}</th><th></th></tr></thead>
            <tbody>
              {booked.map((r) => (
                <tr key={r.customer.id}>
                  <td><Link href={`/pilgrims/${r.customer.id}`}>{r.customer.last_name} {r.customer.first_name}</Link></td>
                  <td>{r.trip?.name}</td>
                  <td><Link className="btn" href={`/pilgrims/${r.customer.id}/contract`}><Icon name="docs" /> {t("open")}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
