import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { departureMessage, waLink } from "@/modules/umrah";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { formatDate, formatMoney } from "@/shared/utils/dates";
import { Icon } from "@/shared/ui/Icon";
import { VisaBadge } from "../../ui";
import { getGroup } from "../data";
import { assignSubagent, toggleReturn } from "./actions";
import { AutoSelect, CopyBox, HotelsForm } from "./client";

export default async function GroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const g = await getGroup(id);
  if (!g) notFound();
  const { trip, umrah, agency } = g;
  const t = await getTranslations("group");
  const gr = await getTranslations("groups");
  const pl = await getTranslations("pilgrims");
  const pay = await getTranslations("payments");
  const ret = await getTranslations("returns");
  const tag = intlTag((await getLocale()) as Locale);
  const money = (n: number) => formatMoney(n, agency.currency, tag);
  const ready = g.pilgrims.filter((p) => p.issues.length === 0).length;
  const backCount = g.pilgrims.filter((p) => p.booking.returned_at).length;

  const message = departureMessage({
    agency: agency.name,
    trip: trip.name,
    departure: formatDate(trip.departure_date, "fr-FR"),
    departureAr: formatDate(trip.departure_date, "ar-DZ"),
    flight: trip.flight,
    makkah: umrah?.makkah_hotel ?? null,
    madinah: umrah?.madinah_hotel ?? null,
    guide: umrah?.guide ?? null,
  });
  // One WhatsApp contact per family (the first member with a phone), plus everyone travelling alone.
  const seenFamilies = new Set<string>();
  const contacts = g.pilgrims.filter((p) => {
    if (!p.customer.phone) return false;
    const fam = p.customer.family_key;
    if (!fam) return true;
    if (seenFamilies.has(fam)) return false;
    seenFamilies.add(fam);
    return true;
  });

  const agentOptions = [{ value: "", label: t("direct") }, ...g.subagents.map((s) => ({ value: s.id, label: s.name }))];

  return (
    <>
      <div className="head">
        <div>
          <Link className="btn" href="/groups"><span className="arr">←</span> {gr("title")}</Link>
          <h1 style={{ marginTop: 10 }}>{trip.name}</h1>
          <p className="sub-t">
            {gr(`kinds.${trip.kind}`)} · {formatDate(trip.departure_date, tag)} <span className="arr">→</span> {formatDate(trip.return_date, tag)}
            {trip.flight ? ` · ${trip.flight}` : ""}
          </p>
        </div>
        <div style={{ textAlign: "end" }}>
          {g.visa && (
            <div>
              <span className="muted">{gr("visaWindow")} </span>
              <VisaBadge visa={g.visa} />
            </div>
          )}
          <div className="muted" style={{ marginTop: 4 }}>
            {t("seats", { a: g.pilgrims.length, b: trip.capacity })} · {t("readyCount", { n: ready })}
          </div>
        </div>
      </div>

      <div className="g3">
        <section className="card kpi">
          <span>{gr("capacity")}</span>
          <b className="big"><bdi dir="ltr">{g.pilgrims.length} / {trip.capacity}</bdi></b>
          <div className="meter"><i style={{ width: `${Math.min(100, (g.pilgrims.length / trip.capacity) * 100)}%` }} /></div>
        </section>
        <section className="card kpi">
          <span>{pl("ready")}</span>
          <b className="big">{g.pilgrims.length ? Math.round((ready / g.pilgrims.length) * 100) : 0}%</b>
          <span className={`b ${ready === g.pilgrims.length ? "ok" : "bad"}`}><bdi dir="ltr">{ready} / {g.pilgrims.length}</bdi></span>
        </section>
        <section className="card kpi gold">
          <span>{pay("balance")}</span>
          <b className="big">{money(g.pilgrims.reduce((s, p) => s + p.balance, 0))}</b>
        </section>
      </div>

      <section className="card">
        <h2>{t("tools")}</h2>
        <div className="row" style={{ justifyContent: "flex-start" }}>
          <Link className="btn pri" href={`/pilgrims/new?trip=${trip.id}`}><Icon name="plus" /> {t("addPilgrim")}</Link>
          <Link className="btn" href={`/groups/${trip.id}/edit`}>{gr("edit")}</Link>
          <Link className="btn" href={`/groups/${trip.id}/rooming`}><Icon name="logistics" /> {t("rooming")}</Link>
          <Link className="btn" href={`/groups/${trip.id}/bus`}>{t("bus")}</Link>
          {g.holy && <a className="btn" href={`/groups/${trip.id}/export`} download>{t("export")}</a>}
          {g.returned && <Link className="btn" href={`/returns?group=${trip.id}`}><Icon name="returns" /> {t("returns")}</Link>}
        </div>
      </section>

      {g.holy && (
        <section className="card">
          <div className="row">
            <h2 style={{ margin: 0 }}>{t("hotels")}</h2>
            {g.missingRefs.length > 0 && <span className="b bad">BRN</span>}
          </div>
          <div style={{ marginTop: 12 }}>
            <HotelsForm
              tripId={trip.id}
              makkah={umrah?.makkah_hotel ?? null}
              madinah={umrah?.madinah_hotel ?? null}
              brnMakkah={umrah?.brn_makkah ?? null}
              brnMadinah={umrah?.brn_madinah ?? null}
              guide={umrah?.guide ?? null}
            />
          </div>
        </section>
      )}

      <section className="card">
        <div className="row">
          <h2 style={{ margin: 0 }}>{t("pilgrims")}</h2>
          {g.returned && <span className={`b ${backCount === g.pilgrims.length ? "ok" : "bad"}`}>{ret("count", { a: backCount, b: g.pilgrims.length })}</span>}
        </div>
        {g.pilgrims.length === 0 ? (
          <div className="empty">
            <p>{t("noPilgrims")}</p>
            <Link className="btn pri" href={`/pilgrims/new?trip=${trip.id}`}><Icon name="plus" /> {t("addPilgrim")}</Link>
          </div>
        ) : (
          <table className="stack" style={{ marginTop: 10 }}>
            <thead>
              <tr>
                <th>{pl("identity")}</th>
                <th>{pl("room")}</th>
                <th>{t("soldBy")}</th>
                <th className="n">{pay("balance")}</th>
                <th>{pl("status")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {g.pilgrims.map((p) => (
                <tr key={p.booking.id}>
                  <td>
                    <Link href={`/pilgrims/${p.customer.id}`}><b>{p.customer.last_name} {p.customer.first_name}</b></Link>
                    <div className="muted">
                      {p.customer.passport_no ?? "—"}
                      {p.customer.family_key ? ` · ${pl("family")} ${p.customer.family_key}` : ""}
                    </div>
                  </td>
                  <td>{pl(`rooms.${p.booking.room_size}`)}</td>
                  <td>
                    {g.subagents.length ? (
                      <form action={assignSubagent}>
                        <input type="hidden" name="booking_id" value={p.booking.id} />
                        <AutoSelect name="subagent_id" value={p.booking.subagent_id ?? ""} options={agentOptions} label={t("soldBy")} />
                      </form>
                    ) : (
                      <span className="muted">{t("direct")}</span>
                    )}
                  </td>
                  <td className="n">{p.balance > 0 ? <b style={{ color: "var(--bad)" }}>{money(p.balance)}</b> : <span className="b ok">{pay("full")}</span>}</td>
                  <td>
                    {g.returned ? (
                      <form action={toggleReturn} className="row" style={{ justifyContent: "flex-start" }}>
                        <input type="hidden" name="booking_id" value={p.booking.id} />
                        <input type="hidden" name="value" value={String(!p.booking.returned_at)} />
                        <span className={`b ${p.booking.returned_at ? "ok" : "bad"}`}>{p.booking.returned_at ? ret("back") : ret("notBack")}</span>
                        <button className="btn" type="submit">{p.booking.returned_at ? ret("undo") : ret("mark")}</button>
                      </form>
                    ) : p.issues.length ? (
                      p.issues.map((i) => <span key={i} className="b bad">{pl(`issues.${i}`)}</span>)
                    ) : (
                      <span className="b ok">{pl("ready")}</span>
                    )}
                  </td>
                  <td>
                    <Link className="btn" href={`/pilgrims/${p.customer.id}/contract`}><Icon name="docs" /> {t("contract")}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {g.pilgrims.length > 0 && g.upcoming && (
        <section className="card">
          <h2>{t("whatsapp")}</h2>
          <div className="g21">
            <CopyBox text={message} />
            <div>
              <p className="muted" style={{ marginTop: 0 }}>{t("waHint")}</p>
              {contacts.length === 0 && <p className="muted">{t("noPhone")}</p>}
              {contacts.map((p) => {
                const link = waLink(p.customer.phone, message, agency.country);
                return (
                  <div className="kd" key={p.booking.id}>
                    <span>
                      {p.customer.family_key ? `${pl("family")} ${p.customer.family_key}` : `${p.customer.last_name} ${p.customer.first_name}`}
                      <br />
                      <small className="muted" dir="ltr">{p.customer.phone}</small>
                    </span>
                    {link ? (
                      <a className="btn pri" href={link} target="_blank" rel="noopener noreferrer"><Icon name="support" /> {t("sendAll")}</a>
                    ) : (
                      <span className="b neu">{t("noPhone")}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
