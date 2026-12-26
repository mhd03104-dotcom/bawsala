import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { buildRooms, roomStats } from "@/modules/umrah";
import { getGroup } from "../../data";
import { PrintButton } from "../PrintButton";

export default async function RoomingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const g = await getGroup(id);
  if (!g) notFound();
  const t = await getTranslations("rooming");
  const rooms = buildRooms(g.guests);
  const stats = roomStats(rooms);
  const hotels = [g.umrah?.makkah_hotel, g.umrah?.madinah_hotel].filter(Boolean).join(" · ");

  return (
    <>
      <div className="head">
        <div>
          <Link className="btn noprint" href={`/groups/${g.trip.id}`}><span className="arr">←</span> {g.trip.name}</Link>
          <h1 style={{ marginTop: 10 }}>{t("title")} · {g.trip.name}</h1>
          <p className="sub-t">
            {g.agency.name}
            {hotels ? ` · ${t("hotel")}: ${hotels}` : ""}
          </p>
          <p className="sub-t noprint">{t("sub")}</p>
        </div>
        <div className="noprint">
          <PrintButton label={t("print")} />
        </div>
      </div>
      {rooms.length === 0 ? (
        <div className="card empty">{t("empty")}</div>
      ) : (
        <>
          <p className="muted">
            {t("summary", { rooms: stats.rooms, guests: stats.guests, beds: stats.beds })} · {stats.bySize.map(([size, n]) => `${n} × ${t(`sizes.${size}`)}`).join(" · ")}
          </p>
          <div className="rooms">
            {rooms.map((r) => (
              <div className="room" key={r.number}>
                <div className="row">
                  <b>{t("room", { n: r.number })}</b>
                  <span className="b neu">{t(`sizes.${r.size}`)}</span>
                </div>
                <span className="muted">{r.kind === "family" ? t("kinds.family", { f: r.family ?? "" }) : t(`kinds.${r.kind}`)}</span>
                <ol>
                  {r.guests.map((x) => (
                    <li key={x.id}>{x.name}</li>
                  ))}
                </ol>
                <div className="muted" style={{ marginTop: 4 }}>{t("beds", { a: r.guests.length, b: r.size })}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
