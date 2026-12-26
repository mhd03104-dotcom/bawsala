import { getLocale, getTranslations } from "next-intl/server";
import { requireAgency } from "@/modules/accounts";
import { nationalityOptions, usualNationality } from "@/modules/customers";
import { listCurrentTrips } from "@/modules/trips";
import { todayISO } from "@/shared/utils/dates";
import { NewPilgrimForm } from "./NewPilgrimForm";

export default async function NewPilgrimPage({ searchParams }: { searchParams: Promise<{ trip?: string }> }) {
  const { db, agency } = await requireAgency();
  const today = todayISO(agency.time_zone);
  const trips = (await listCurrentTrips(db, agency.id, today)).filter((t) => t.departure_date >= today);
  const t = await getTranslations("pilgrims");
  const { trip } = await searchParams;
  return (
    <>
      <div className="head">
        <div>
          <h1>{t("new")}</h1>
          <p className="sub-t">{t("sub")}</p>
        </div>
      </div>
      <NewPilgrimForm
        currency={agency.currency}
        nationality={usualNationality(agency.country)}
        nationalities={nationalityOptions(await getLocale(), agency.country)}
        trips={trips.map((x) => ({ id: x.id, name: x.name, price: x.price }))}
        initialTrip={trips.some((x) => x.id === trip) ? trip! : (trips[0]?.id ?? "")}
      />
    </>
  );
}
