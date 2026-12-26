/** Departure message to families, in French and Arabic, ready for WhatsApp. */
export function departureMessage(p: {
  agency: string;
  trip: string;
  departure: string; // formatted, French
  departureAr: string; // formatted, Arabic
  flight: string | null;
  makkah: string | null;
  madinah: string | null;
  guide: string | null;
  name?: string;
}) {
  const fr = [
    `Assalamou alaykoum${p.name ? ` ${p.name}` : ""},`,
    "",
    `Votre voyage « ${p.trip} » part le ${p.departure}.`,
    p.flight && `Vol : ${p.flight}`,
    p.makkah && `Hôtel à La Mecque : ${p.makkah}`,
    p.madinah && `Hôtel à Médine : ${p.madinah}`,
    p.guide && `Guide : ${p.guide}`,
    "",
    "Merci d'apporter votre passeport original et votre carnet de vaccination, et d'installer l'application Nusuk avant le départ.",
    p.agency,
  ];
  const ar = [
    `السلام عليكم${p.name ? ` ${p.name}` : ""}،`,
    "",
    `موعد سفر رحلتكم «${p.trip}» يوم ${p.departureAr}.`,
    p.flight && `الرحلة: ${p.flight}`,
    p.makkah && `فندق مكة: ${p.makkah}`,
    p.madinah && `فندق المدينة: ${p.madinah}`,
    p.guide && `المرشد: ${p.guide}`,
    "",
    "الرجاء إحضار جواز السفر الأصلي وشهادة التلقيح، وتثبيت تطبيق نسك قبل السفر.",
    p.agency,
  ];
  return [...fr, "", "— — —", "", ...ar].filter((l): l is string => typeof l === "string").join("\n");
}

/** Country code, and how many digits a mobile number has after it (without the leading 0). */
const PHONES: Record<string, { cc: string; len: number }> = {
  DZ: { cc: "213", len: 9 },
  QA: { cc: "974", len: 8 },
  AE: { cc: "971", len: 9 },
  SA: { cc: "966", len: 9 },
  MA: { cc: "212", len: 9 },
  TN: { cc: "216", len: 8 },
  OM: { cc: "968", len: 8 },
  KW: { cc: "965", len: 8 },
  BH: { cc: "973", len: 8 },
};

/** Phone number in WhatsApp format (digits with country code); null when it is unusable. Local numbers get the agency's country code. */
export function waNumber(phone: string | null, country = "DZ"): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.length >= 11 ? digits.slice(2) : null;
  if (phone.trim().startsWith("+")) return digits.length >= 9 ? digits : null;
  const rule = PHONES[country] ?? PHONES.DZ;
  const local = digits.replace(/^0/, "");
  if (local.length === rule.len) return rule.cc + local;
  return digits.length >= 10 && !digits.startsWith("0") ? digits : null;
}

/** wa.me link with the message already written; null when the number is unusable. */
export function waLink(phone: string | null, text: string, country = "DZ"): string | null {
  const n = waNumber(phone, country);
  return n && `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

/** CSV for fast manual entry in Nusuk Masar. Not an official Nusuk integration. */
export function nusukCsv(
  rows: { last: string; first: string; sex: string; birth: string | null; nationality: string; passport: string | null; expiry: string | null }[],
  refs: { makkah: string | null; madinah: string | null },
) {
  const esc = (v: string | null) => {
    const s = v ?? "";
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ["LAST_NAME", "FIRST_NAME", "SEX", "BIRTH_DATE", "NATIONALITY", "PASSPORT_NO", "PASSPORT_EXPIRY", "BRN_MAKKAH", "BRN_MADINAH"];
  const body = rows.map((r) =>
    [r.last, r.first, r.sex, r.birth, r.nationality, r.passport, r.expiry, refs.makkah ?? "MISSING", refs.madinah ?? "MISSING"].map(esc).join(","),
  );
  return "\uFEFF" + [head.join(","), ...body].join("\r\n") + "\r\n";
}
