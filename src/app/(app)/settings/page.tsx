import { getTranslations } from "next-intl/server";
import { requireAgency } from "@/modules/accounts";
import { Team } from "./Team";
import { SettingsForm } from "./SettingsForm";

export default async function SettingsPage() {
  const { agency, user } = await requireAgency();
  const owner = agency.role === "owner";
  const t = await getTranslations("settings");
  return (
    <>
      <div className="head"><div><h1>{t("title")}</h1><p className="sub-t">{t("sub")}</p></div></div>
      <section className="card">
        <SettingsForm name={agency.name} license={agency.license_no} country={agency.country} currency={agency.currency} canEdit={owner} />
      </section>
      {owner && <Team />}
      <section className="card">
        <h2>{t("account")}</h2>
        <p className="muted" dir="ltr" style={{ margin: 0 }}>{user.email}</p>
      </section>
    </>
  );
}
