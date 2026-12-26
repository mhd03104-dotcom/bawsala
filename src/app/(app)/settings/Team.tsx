import { getLocale, getTranslations } from "next-intl/server";
import { getPendingInvites, getTeam, requireAgency } from "@/modules/accounts";
import { cancelInvite, removeStaff } from "@/modules/accounts/actions/team";
import { intlTag, type Locale } from "@/shared/i18n/locales";
import { ConfirmButton } from "@/shared/ui/ConfirmButton";
import { formatDate } from "@/shared/utils/dates";
import { InviteForm } from "./TeamForms";

/** Owner only: who can log in to the agency. */
export async function Team() {
  const { db, agency } = await requireAgency();
  const [members, invites] = await Promise.all([getTeam(db, agency.id), getPendingInvites(db, agency.id)]);
  const t = await getTranslations("team");
  const tag = intlTag((await getLocale()) as Locale);
  return (
    <section className="card">
      <h2>{t("title")}</h2>
      <p className="muted">{t("sub")}</p>
      <table className="stack" style={{ marginBottom: 16 }}>
        <thead>
          <tr>
            <th>{t("name")}</th>
            <th>{t("role")}</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {members.filter((m) => !m.removed).map((m) => (
            <tr key={m.user_id}>
              <td>
                {m.full_name && <b>{m.full_name}</b>}
                <div className={m.full_name ? "muted" : undefined}><bdi dir="ltr">{m.email}</bdi></div>
              </td>
              <td><span className={`b ${m.role === "owner" ? "warn" : "neu"}`}>{t(m.role)}</span></td>
              <td>
                {m.role === "staff" && (
                  <form action={removeStaff}>
                    <input type="hidden" name="user_id" value={m.user_id} />
                    <ConfirmButton label={t("remove")} question={t("removeAsk", { name: m.full_name ?? m.email ?? "" })} />
                  </form>
                )}
              </td>
            </tr>
          ))}
          {invites.map((i) => (
            <tr key={i.id}>
              <td>
                <b>{i.full_name}</b>
                <div className="muted">{t("expires", { date: formatDate(i.expires_at.slice(0, 10), tag) })}</div>
              </td>
              <td><span className="b neu">{t("pending")}</span></td>
              <td>
                <form action={cancelInvite}>
                  <input type="hidden" name="id" value={i.id} />
                  <button className="btn" type="submit">{t("cancelInvite")}</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>{t("add")}</h2>
      <InviteForm agency={agency.name} />
    </section>
  );
}
