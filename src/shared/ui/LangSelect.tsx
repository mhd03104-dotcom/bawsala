"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { setLocale } from "@/shared/i18n/setLocale";

export function LangSelect() {
  const locale = useLocale();
  const t = useTranslations("nav");
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select
      aria-label={t("language")}
      value={locale}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value;
        start(async () => {
          await setLocale(next);
          router.refresh();
        });
      }}
    >
      <option value="fr">FR</option>
      <option value="ar">ع</option>
      <option value="en">EN</option>
    </select>
  );
}
