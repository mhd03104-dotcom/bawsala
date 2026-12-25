import { getTranslations } from "next-intl/server";
import { Icon } from "@/shared/ui/Icon";

// Support line shown to agencies. Set NEXT_PUBLIC_SUPPORT_WHATSAPP (digits with country code) in Vercel.
const SUPPORT = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/\D/g, "") ?? "";

export default async function SupportPage() {
  const t = await getTranslations("support");
  return (
    <>
      <div className="head"><div><h1>{t("title")}</h1><p className="sub-t">{t("sub")}</p></div></div>
      <section className="card">
        {SUPPORT ? (
          <a className="btn pri big-btn" style={{ maxWidth: 320 }} href={`https://wa.me/${SUPPORT}?text=${encodeURIComponent("Bawsala")}`} target="_blank" rel="noopener noreferrer">
            <Icon name="support" /> {t("button")}
          </a>
        ) : (
          <p className="muted" dir="ltr">NEXT_PUBLIC_SUPPORT_WHATSAPP</p>
        )}
      </section>
    </>
  );
}
