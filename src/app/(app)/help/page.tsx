import { getTranslations } from "next-intl/server";

export default async function HelpPage() {
  const t = await getTranslations("help");
  const steps = t.raw("steps") as string[];
  return (
    <>
      <div className="head"><div><h1>{t("title")}</h1><p className="sub-t">{t("sub")}</p></div></div>
      <section className="card">
        <ol style={{ margin: 0, paddingInlineStart: 22, display: "grid", gap: 10 }}>
          {steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      </section>
    </>
  );
}
