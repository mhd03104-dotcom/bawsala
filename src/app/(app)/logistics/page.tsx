import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatDate } from "@/shared/utils/dates";
import { Icon } from "@/shared/ui/Icon";
import { getSeasonOverview } from "../season-overview";

export default async function LogisticsPage() {
  const o = await getSeasonOverview();
  const t = await getTranslations("logistics");
  const g = await getTranslations("group");
  const tag = intlTag((await getLocale()) as Locale);
  const trips = o.trips.filter((x) => x.departure_date >= o.today);
  return (
    <>
      <div className="head"><div><h1>{t("title")}</h1><p className="sub-t">{t("sub")}</p></div></div>
      {trips.length === 0 ? <div className="card empty">{t("empty")}</div> : (
        <section className="card">
          {trips.map((x) => (
            <div className="kd" key={x.id} style={{ alignItems: "center" }}>
              <span><Link href={`/groups/${x.id}`}><b>{x.name}</b></Link><br /><small className="muted">{formatDate(x.departure_date, tag)} · {g("seats", { a: x.booked, b: x.capacity })}</small></span>
              <span className="row">
                <Link className="btn" href={`/groups/${x.id}/rooming`}><Icon name="logistics" /> {g("rooming")}</Link>
                <Link className="btn" href={`/groups/${x.id}/bus`}>{g("bus")}</Link>
              </span>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
