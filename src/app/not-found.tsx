import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <div className="card empty" style={{ maxWidth: 520, margin: "15vh auto" }}>
      <h1>{t("title")}</h1>
      <p>{t("text")}</p>
      <Link className="btn pri" href="/dashboard">{t("home")}</Link>
    </div>
  );
}
