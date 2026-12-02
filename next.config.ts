import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Languages are read from a cookie (see src/i18n/request.ts), so URLs stay the same in FR, AR and EN.
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {};

export default withNextIntl(nextConfig);
