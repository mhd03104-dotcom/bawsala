/** Markets Bawsala sells to, with the currency each agency usually works in. */
export const COUNTRIES = {
  DZ: "DZD",
  QA: "QAR",
  AE: "AED",
  SA: "SAR",
  MA: "MAD",
  TN: "TND",
  OM: "OMR",
  KW: "KWD",
  BH: "BHD",
} as const;
export type CountryCode = keyof typeof COUNTRIES;
export const CURRENCIES = [...new Set([...Object.values(COUNTRIES), "EUR", "USD"])];

export const TIME_ZONES: Record<CountryCode, string> = {
  DZ: "Africa/Algiers",
  QA: "Asia/Qatar",
  AE: "Asia/Dubai",
  SA: "Asia/Riyadh",
  MA: "Africa/Casablanca",
  TN: "Africa/Tunis",
  OM: "Asia/Muscat",
  KW: "Asia/Kuwait",
  BH: "Asia/Bahrain",
};
