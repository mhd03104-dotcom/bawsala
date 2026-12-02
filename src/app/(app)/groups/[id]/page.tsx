import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatDate, formatMoney } from "@/shared/utils/dates";
import { getSeasonOverview } from "../../season-overview";
import { VisaBadge } from "../../ui";

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await getSeasonOverview();
  const trip = o.trips.find((t) => t.id === id);
  if (!trip) notFound();
  const t = await getTranslations("groups");
  const d = await getTranslations("dashboard");
  const tag = intlTag((await getLocale()) as Locale);
  const u = trip.umrah;

  const info: [string, React.ReactNode][] = [
    [t("kind"), t(`kinds.${trip.kind}`)],
    [t("flight"), trip.flight ?? "—"],
    [t("price"), formatMoney(trip.price, trip.currency, tag)],
    [t("capacity"), d("seats", { a: trip.booked, b: trip.capacity })],
  ];
  if (u || trip.kind === "umrah") {
    info.push(
      [t("makkah"), <>{u?.makkah_hotel ?? "—"} {trip.missingRefs.includes("makkah") && <span className="b bad">BRN</span>}</>],
      [t("madinah"), <>{u?.madinah_hotel ?? "—"} {trip.missingRefs.includes("madinah") && <span className="b bad">BRN</span>}</>],
      [t("guide"), u?.guide ?? "—"],
    );
  }

  return (
    <>
      <div className="head">
        <div>
          <Link className="btn" href="/groups">← {t("title")}</Link>
          <h1 style={{ marginTop: 10 }}>{trip.name}</h1>
          <p className="sub-t">
            {formatDate(trip.departure_date, tag)} → {formatDate(trip.return_date, tag)}
          </p>
        </div>
        <span>
          <span className="muted">{t("visaWindow")} </span>
          <VisaBadge visa={trip.visa} />
        </span>
      </div>
      <section className="card">
        <table className="stack">
          <tbody>
            {info.map(([k, v]) => (
              <tr key={k}>
                <td className="muted" style={{ width: "40%" }}>{k}</td>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
