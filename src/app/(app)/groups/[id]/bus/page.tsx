import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { buildBuses } from "@/modules/umrah";
import { getGroup } from "../../data";
import { PrintButton } from "../PrintButton";

export default async function BusPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ seats?: string }> }) {
  const { id } = await params;
  const g = await getGroup(id);
  if (!g) notFound();
  const t = await getTranslations("bus");
  const seatsPerBus = Math.max(5, Math.min(70, Number((await searchParams).seats) || 49));
  const buses = buildBuses(g.guests, { seatsPerBus, guide: g.umrah?.guide });

  return (
    <>
      <div className="head">
        <div>
          <Link className="btn noprint" href={`/groups/${g.trip.id}`}><span className="arr">←</span> {g.trip.name}</Link>
          <h1 style={{ marginTop: 10 }}>{t("title")} · {g.trip.name}</h1>
          <p className="sub-t">{t("sub")}</p>
        </div>
        <div className="row noprint">
          <form className="row" method="get">
            <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {t("seatsPer")}
              <input type="number" name="seats" min={5} max={70} defaultValue={seatsPerBus} style={{ width: 90 }} />
            </label>
            <button className="btn" type="submit">{t("apply")}</button>
          </form>
          <PrintButton label={t("print")} />
        </div>
      </div>
      {buses.length === 0 ? (
        <div className="card empty">{t("empty")}</div>
      ) : (
        <div className="g21" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))" }}>
          {buses.map((bus, i) => (
            <section className="card" key={i}>
              <h2>{t("bus", { n: i + 1 })}</h2>
              <div className="bus">
                {Array.from({ length: seatsPerBus }, (_, k) => bus[k] ?? { number: k + 1, guest: null }).map((s) => (
                  <div key={s.number} className={`seat${s.staff ? " staff" : ""}${!s.guest && !s.staff ? " empty" : ""}`}>
                    <b>{s.number}</b>
                    <br />
                    {s.staff ?? s.guest?.name ?? ""}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
