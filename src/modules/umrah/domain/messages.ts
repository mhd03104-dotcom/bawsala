/** Departure message to families, in French and Arabic, ready for WhatsApp. */
export function departureMessage(p: {
  agency: string;
  trip: string;
  departure: string; // formatted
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
    `موعد سفر رحلتكم «${p.trip}» يوم ${p.departure}.`,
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

/** wa.me link for a phone number in any common format; null when the number is unusable. */
export function waLink(phone: string | null, text: string): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  // Local Algerian mobile (05/06/07…) → +213
  if (/^0[567]\d{8}$/.test(digits)) digits = "213" + digits.slice(1);
  if (digits.length < 9) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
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
