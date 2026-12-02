import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { dirOf, type Locale } from "@/shared/i18n/locales";
import { themeBootScript } from "@/shared/ui/ThemeToggle";
import { StackLabels } from "@/shared/ui/StackLabels";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bawsala",
  description: "La boussole de votre agence de voyage · بوصلة وكالتك السياحية",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = (await getLocale()) as Locale;
  return (
    <html lang={locale} dir={dirOf(locale)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bakbak+One&family=Baloo+Bhaijaan+2:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>
        <NextIntlClientProvider>
          {children}
          <StackLabels />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
