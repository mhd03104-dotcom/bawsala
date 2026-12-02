import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";

// Sidebar pages that arrive in Phase 2. Anything else is a real 404.
const COMING = ["calendar", "pilgrims", "logistics", "payments", "agents", "docs", "returns", "settings", "help", "support"] as const;

export default async function ComingSoon({ params }: { params: Promise<{ section: string[] }> }) {
  const [first] = (await params).section;
  if (!(COMING as readonly string[]).includes(first)) notFound();
  const nav = await getTranslations("nav");
  const common = await getTranslations("common");
  return (
    <>
      <div className="head">
        <h1>{nav(first as (typeof COMING)[number])}</h1>
      </div>
      <div className="card">
        <p className="empty">{common("soon")}</p>
      </div>
    </>
  );
}
