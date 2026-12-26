import { isNationality } from "./nationality";

export type NewCustomer = {
  first_name: string;
  last_name: string;
  first_name_ar: string | null;
  last_name_ar: string | null;
  sex: "M" | "F";
  birth_date: string | null;
  phone: string | null;
  nationality: string | null;
  passport_no: string | null;
  passport_expiry: string | null;
  photo_ok: boolean;
  vaccine_ok: boolean;
  family_key: string | null;
};
export type CustomerError = "name" | "passport" | "duplicate" | "saved";
export const DOCUMENT_FLAGS = ["photo_ok", "vaccine_ok"] as const;
export type DocumentFlag = (typeof DOCUMENT_FLAGS)[number];

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function parseCustomerForm(f: FormData): NewCustomer {
  const s = (k: string) => String(f.get(k) ?? "").trim();
  const opt = (k: string) => s(k) || null;
  return {
    first_name: s("first_name"),
    last_name: s("last_name").toUpperCase(),
    first_name_ar: opt("first_name_ar"),
    last_name_ar: opt("last_name_ar"),
    sex: s("sex") === "F" ? "F" : "M",
    birth_date: ISO.test(s("birth_date")) ? s("birth_date") : null,
    phone: opt("phone"),
    nationality: isNationality(s("nationality")) ? s("nationality") : null,
    passport_no: opt("passport_no")?.toUpperCase().replace(/\s+/g, "") ?? null,
    passport_expiry: ISO.test(s("passport_expiry")) ? s("passport_expiry") : null,
    photo_ok: f.get("photo_ok") === "on",
    vaccine_ok: f.get("vaccine_ok") === "on",
    family_key: opt("family_key")?.toUpperCase() ?? null,
  };
}

export function validateCustomer(c: NewCustomer): CustomerError | null {
  if (c.first_name.length < 1 || c.last_name.length < 1) return "name";
  if (c.passport_no && !/^[A-Z0-9]{5,15}$/.test(c.passport_no)) return "passport";
  return null;
}
