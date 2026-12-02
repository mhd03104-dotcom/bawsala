import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { Icon } from "@/shared/ui/Icon";
import { getSeasonOverview } from "../season-overview";
import { TripCard } from "../ui";

export default async function GroupsPage() {
  const o = await getSeasonOverview();
  const t = await getTranslations("groups");
  const tag = intlTag((await getLocale()) as Locale);
  return (
    <>
      <div className="head">
        <div>
          <h1>{t("title")}</h1>
          <p className="sub-t">{t("sub")}</p>
        </div>
        <Link className="btn pri" href="/groups/new">
          <Icon name="plus" /> {t("new")}
        </Link>
      </div>
      {o.trips.length === 0 ? (
        <div className="card empty">
          <p>{t("empty")}</p>
          <Link className="btn pri" href="/groups/new">
            <Icon name="plus" /> {t("new")}
          </Link>
        </div>
      ) : (
        <div className="g3" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))" }}>
          {o.trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} today={o.today} tag={tag} />
          ))}
        </div>
      )}
    </>
  );
}
