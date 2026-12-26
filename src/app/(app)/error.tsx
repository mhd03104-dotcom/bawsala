"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("errorPage");
  useEffect(() => console.error(error), [error]);
  return (
    <div className="card empty" role="alert">
      <h1>{t("title")}</h1>
      <p>{t("text")}</p>
      <button className="btn pri" type="button" onClick={() => retry()}>{t("retry")}</button>
    </div>
  );
}
