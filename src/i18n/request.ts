import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale, LOCALE_COOKIE, type Locale } from "@/shared/i18n/locales";

async function pickLocale(): Promise<Locale> {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  // First visit: follow the browser language if we support it.
  const accept = (await headers()).get("accept-language") ?? "";
  for (const part of accept.split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return defaultLocale;
}

export default getRequestConfig(async ({ locale: asked }) => {
  // Printed papers ask for a specific language (French + Arabic side by side); pages follow the user.
  const locale = isLocale(asked) ? asked : await pickLocale();
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
