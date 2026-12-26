import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ConfirmButton } from "@/shared/ui/ConfirmButton";
import { getGroup } from "../../data";
import { NewGroupForm } from "../../new/NewGroupForm";
import { removeGroup } from "../../new/actions";

export default async function EditGroupPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ blocked?: string }> }) {
  const { id } = await params;
  const { blocked } = await searchParams;
  const g = await getGroup(id);
  if (!g) notFound();
  const t = await getTranslations("groups");
  const confirm = await getTranslations("confirm");
  return (
    <>
      <div className="head">
        <div>
          <Link className="btn" href={`/groups/${id}`}><span className="arr">←</span> {g.trip.name}</Link>
          <h1 style={{ marginTop: 10 }}>{t("editTitle")}</h1>
        </div>
      </div>
      {blocked && <p className="note" role="alert" style={{ marginBottom: 16 }}>{t("deleteBlocked")}</p>}
      <NewGroupForm currency={g.agency.currency} trip={g.trip} />
      {g.agency.role !== "owner" ? null : g.pilgrims.length === 0 ? (
        <form action={removeGroup}>
          <input type="hidden" name="id" value={id} />
          <ConfirmButton label={t("delete")} question={confirm("delete")} />
        </form>
      ) : (
        <p className="muted">{t("deleteBlocked")}</p>
      )}
    </>
  );
}
