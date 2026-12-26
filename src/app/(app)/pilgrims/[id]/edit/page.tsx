import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { requireAgency } from "@/modules/accounts";
import { getCustomer, nationalityOptions } from "@/modules/customers";
import { isId } from "@/shared/utils/ids";
import { ConfirmButton } from "@/shared/ui/ConfirmButton";
import { removePilgrim } from "../../actions";
import { EditPilgrimForm } from "./EditPilgrimForm";

export default async function EditPilgrimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const { db, agency } = await requireAgency();
  const c = await getCustomer(db, id);
  if (!c) notFound();
  const t = await getTranslations("pilgrims");
  const confirm = await getTranslations("confirm");
  const { id: _id, ...value } = c;
  void _id;
  return (
    <>
      <div className="head">
        <div>
          <Link className="btn" href={`/pilgrims/${id}`}><span className="arr">←</span> {c.last_name} {c.first_name}</Link>
          <h1 style={{ marginTop: 10 }}>{t("editTitle")}</h1>
        </div>
      </div>
      <EditPilgrimForm id={id} value={value} nationalities={nationalityOptions(await getLocale(), agency.country)} />
      {agency.role === "owner" && <form action={removePilgrim} style={{ marginTop: 20 }}>
        <input type="hidden" name="id" value={id} />
        <ConfirmButton label={t("delete")} question={confirm("delete")} />
      </form>}
    </>
  );
}
