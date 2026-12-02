import { getTranslations } from "next-intl/server";
import { requireAgency } from "@/modules/accounts";
import { NewGroupForm } from "./NewGroupForm";

export default async function NewGroupPage() {
  const { agency } = await requireAgency();
  const t = await getTranslations("groups");
  return (
    <>
      <div className="head">
        <div>
          <h1>{t("new")}</h1>
          <p className="sub-t">{t("sub")}</p>
        </div>
      </div>
      <NewGroupForm currency={agency.currency} />
    </>
  );
}
