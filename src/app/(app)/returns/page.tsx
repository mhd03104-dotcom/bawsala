import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { requireAgency } from "@/modules/accounts";
import { listDepartedTrips } from "@/modules/trips";
import { getConfirmedBookings } from "@/modules/bookings";
import { getCustomers } from "@/modules/customers";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { addDays, formatDate, todayISO } from "@/shared/utils/dates";
import { toggleReturn } from "../groups/[id]/actions";
import { CopyBox } from "../groups/[id]/client";

export default async function ReturnsPage({ searchParams }: { searchParams: Promise<{ group?: string }> }) {
  const { db, agency } = await requireAgency();
  const today = todayISO(agency.time_zone);
  const { group } = await searchParams;
  // The page lists recent groups; a link to one group (from an ONPO report) also finds older ones.
  const trips = await listDepartedTrips(db, agency.id, today, addDays(today, group ? -400 : -90));
  const shown = group ? trips.filter((t) => t.id === group) : trips;
  const bookings = await getConfirmedBookings(db, shown.map((t) => t.id));
  const customers = await getCustomers(db, bookings.map((b) => b.customer_id));
  const t = await getTranslations("returns");
  const tag = intlTag((await getLocale()) as Locale);

  return (
    <>
      <div className="head">
        <div>
          <h1>{t("title")}</h1>
          <p className="sub-t">{t("sub")}</p>
        </div>
      </div>
      {shown.length === 0 && <div className="card empty">{t("none")}</div>}
      {shown.map((trip) => {
        const mine = bookings
          .filter((b) => b.trip_id === trip.id)
          .map((b) => ({ b, c: customers.get(b.customer_id)! }))
          .filter((x) => x.c)
          .sort((x, y) => Number(!!x.b.returned_at) - Number(!!y.b.returned_at) || x.c.last_name.localeCompare(y.c.last_name));
        const back = mine.filter((x) => x.b.returned_at).length;
        const missing = mine.filter((x) => !x.b.returned_at);
        const overdue = trip.return_date < today && missing.length > 0;
        return (
          <section className="card" key={trip.id}>
            <div className="row">
              <h2 style={{ margin: 0 }}>
                <Link href={`/groups/${trip.id}`}>{trip.name}</Link>
              </h2>
              <span className={`b ${back === mine.length ? "ok" : overdue ? "bad" : "warn"}`}>{t("count", { a: back, b: mine.length })}</span>
            </div>
            <p className="muted">{t("returnDate")}: {formatDate(trip.return_date, tag)}</p>
            <table className="stack">
              <tbody>
                {mine.map(({ b, c }) => (
                  <tr key={b.id}>
                    <td>
                      <Link href={`/pilgrims/${c.id}`}><b>{c.last_name} {c.first_name}</b></Link>
                      <div className="muted">{c.passport_no ?? "—"} · <span dir="ltr">{c.phone ?? "—"}</span></div>
                    </td>
                    <td>
                      <span className={`b ${b.returned_at ? "ok" : "bad"}`}>{b.returned_at ? t("back") : t("notBack")}</span>
                    </td>
                    <td>
                      <form action={toggleReturn}>
                        <input type="hidden" name="booking_id" value={b.id} />
                        <input type="hidden" name="value" value={String(!b.returned_at)} />
                        <button className={`btn${b.returned_at ? "" : " pri"}`} type="submit">{b.returned_at ? t("undo") : t("mark")}</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {missing.length === 0 ? (
              <p className="empty">{t("allBack")}</p>
            ) : (
              overdue && (
                <div style={{ marginTop: 14 }}>
                  <h2>{t("report")}</h2>
                  <p className="muted">{t("reportHint")}</p>
                  <CopyBox
                    text={[
                      `${agency.name} · ${trip.name} · ${t("returnDate")} ${formatDate(trip.return_date, "fr-FR")}`,
                      "",
                      ...missing.map(({ c }) => `${c.last_name} ${c.first_name} · ${c.passport_no ?? "—"} · ${c.phone ?? "—"}`),
                    ].join("\n")}
                  />
                </div>
              )
            )}
          </section>
        );
      })}
    </>
  );
}
