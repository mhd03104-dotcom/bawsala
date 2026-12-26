import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireAgency } from "@/modules/accounts";
import { getTripDetails } from "@/modules/umrah";
import { formatDate, formatMoney, todayISO } from "@/shared/utils/dates";
import { Logo } from "@/shared/ui/Icon";
import { PrintButton } from "@/app/(app)/groups/[id]/PrintButton";
import { getPilgrim } from "../../data";

/** Bilingual travel contract: the agency's working language on one side, Arabic on the other. */
export default async function ContractPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getPilgrim(id);
  if (!data) notFound();
  const { db } = await requireAgency();
  const { agency, row } = data;
  const c = row.customer;
  const fr = await getTranslations({ locale: "fr", namespace: "contract" });
  const ar = await getTranslations({ locale: "ar", namespace: "contract" });
  const plFr = await getTranslations({ locale: "fr", namespace: "pilgrims" });
  const plAr = await getTranslations({ locale: "ar", namespace: "pilgrims" });
  const t = await getTranslations("contract");

  if (!row.booking || !row.trip) {
    return (
      <>
        <div className="head">
          <div>
            <Link className="btn" href={`/pilgrims/${c.id}`}><span className="arr">←</span> {t("back")}</Link>
            <h1 style={{ marginTop: 10 }}>{t("title")}</h1>
          </div>
        </div>
        <div className="card empty">{t("noBooking")}</div>
      </>
    );
  }
  const trip = row.trip;
  const booking = row.booking;
  const umrah = (await getTripDetails(db, [trip.id])).get(trip.id);
  const moneyFr = (n: number) => formatMoney(n, agency.currency, "fr-FR");
  const moneyAr = (n: number) => formatMoney(n, agency.currency, "ar-DZ");
  const hotels = [umrah?.makkah_hotel && `${umrah.makkah_hotel}`, umrah?.madinah_hotel && `${umrah.madinah_hotel}`].filter(Boolean).join(" · ") || "—";
  const today = todayISO(agency.time_zone);

  const lines = (side: "fr" | "ar") => {
    const L = side === "fr" ? fr : ar;
    const P = side === "fr" ? plFr : plAr;
    const tag = side === "fr" ? "fr-FR" : "ar-DZ";
    const m = side === "fr" ? moneyFr : moneyAr;
    const name = side === "ar" && c.last_name_ar ? `${c.last_name_ar} ${c.first_name_ar ?? ""}` : `${c.last_name} ${c.first_name}`;
    return [
      [L("traveller"), name],
      [L("passport"), c.passport_no ?? "—"],
      [L("programme"), trip.name],
      [L("dates"), `${formatDate(trip.departure_date, tag)} – ${formatDate(trip.return_date, tag)}`],
      [L("flight"), trip.flight ?? "—"],
      [L("hotels"), hotels],
      [L("room"), P(`rooms.${booking.room_size}`)],
      [L("included"), L("includedText")],
      [L("price"), m(booking.price)],
      [L("paid"), m(row.paid)],
      [L("balance"), m(row.balance)],
      [L("cancel"), L("cancelText")],
    ] as [string, string][];
  };

  return (
    <div>
      <style>{`
        .contract{background:#fff;color:#0D1C42;border:1px solid #E4E2DA;border-radius:14px;padding:28px;max-width:1000px;margin:0 auto}
        .contract .top{display:flex;justify-content:space-between;gap:16px;border-bottom:3px solid #22396F;padding-bottom:14px;margin-bottom:16px}
        .contract .top svg{width:44px;height:44px}
        .contract .cols{display:grid;grid-template-columns:1fr 1fr;gap:28px}
        .contract dl{margin:0}.contract dt{color:#5A6380;font-size:12px;margin-top:10px}.contract dd{margin:2px 0 0;font-size:14px}
        .contract .ar{direction:rtl;text-align:right;font-family:"Baloo Bhaijaan 2",sans-serif}
        .contract .signs{display:grid;grid-template-columns:1fr 1fr;gap:28px;margin-top:48px}
        .contract .signs span{border-top:1px solid #999;padding-top:6px;text-align:center;color:#5A6380;font-size:13px}
        @media (max-width:700px){.contract .cols,.contract .signs{grid-template-columns:1fr}}
      `}</style>
      <div className="head noprint">
        <Link className="btn" href={`/pilgrims/${c.id}`}><span className="arr">←</span> {t("back")}</Link>
        <PrintButton label={t("print")} />
      </div>
      <article className="contract" dir="ltr">
        <div className="top">
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <Logo ring="#0D1C42" hole="#FFFFFF" />
            <div>
              <b style={{ fontSize: 18 }}>{agency.name}</b>
              {agency.license_no && <div style={{ color: "#5A6380", fontSize: 13 }}>{fr("license")} {agency.license_no}</div>}
            </div>
          </div>
          <div style={{ textAlign: "end" }}>
            <b style={{ fontSize: 18 }}>{fr("title")}</b>
            <div className="ar" style={{ fontSize: 18, fontWeight: 700 }}>{ar("titleAr")} {trip.kind === "umrah" ? "العمرة" : trip.kind === "hajj" ? "الحج" : ""}</div>
            <div style={{ color: "#5A6380", fontSize: 13 }}>№ {booking.id.slice(0, 8).toUpperCase()}</div>
          </div>
        </div>
        <div className="cols">
          <div>
            <b>{fr("parties")}</b>
            <dl>{lines("fr").map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </div>
          <div className="ar">
            <b>{ar("parties")}</b>
            <dl>{lines("ar").map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          </div>
        </div>
        <p style={{ color: "#5A6380", fontSize: 13, marginTop: 24 }}>
          {fr("date")} {formatDate(today, "fr-FR")} · <span className="ar">{ar("date")} {formatDate(today, "ar-DZ")}</span>
        </p>
        <div className="signs">
          <span>{fr("signAgency")}<br />{ar("signAgency")}</span>
          <span>{fr("signTraveller")}<br />{ar("signTraveller")}</span>
        </div>
      </article>
    </div>
  );
}
