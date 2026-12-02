import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { visaTone, type VisaWindow } from "@/modules/umrah";
import { formatDate } from "@/shared/utils/dates";
import type { TripView } from "./season-overview";

export async function VisaBadge({ visa }: { visa: VisaWindow | null }) {
  const t = await getTranslations("visa");
  if (!visa) return <span className="b neu">{t("notUmrah")}</span>;
  const text =
    visa.state === "future" || visa.state === "open" ? t(visa.state, { n: visa.days }) : t(visa.state);
  return <span className={`b ${visaTone[visa.state]}`}>{text}</span>;
}

export async function TripCard({ trip, today, tag }: { trip: TripView; today: string; tag: string }) {
  const t = await getTranslations("dashboard");
  const g = await getTranslations("groups");
  const upcoming = trip.departure_date >= today;
  return (
    <Link className="dep" href={`/groups/${trip.id}`}>
      <div className="row">
        <b>{trip.name}</b>
        {upcoming ? <VisaBadge visa={trip.visa} /> : <span className="b neu">{g(`kinds.${trip.kind}`)}</span>}
      </div>
      <div className="muted">
        {formatDate(trip.departure_date, tag)}
        {trip.flight ? ` · ${trip.flight}` : ""}
      </div>
      <div className="meter">
        <i style={{ width: `${Math.min(100, (trip.booked / trip.capacity) * 100)}%` }} />
      </div>
      <div className="muted">{t("seats", { a: trip.booked, b: trip.capacity })}</div>
    </Link>
  );
}
