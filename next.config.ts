import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Languages are read from a cookie (see src/i18n/request.ts), so URLs stay the same in FR, AR and EN.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Passport scans and photos: files are at most 4 MB (see modules/documents), plus the form around them.
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } },
};

export default withNextIntl(nextConfig);
