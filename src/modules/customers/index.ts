/**
 * Customers module (core). Owns: customers.
 * People who travel with the agency: identity, passport, documents received.
 */
import type { Db } from "@/shared/supabase/server";
import { insert } from "./db/customers";
import { validateCustomer, type CustomerError, type NewCustomer } from "./domain/customer";
import type { CustomerFile } from "./db/customers";

export { byIds as getCustomers, byId as getCustomer, search as searchCustomers, setFlag as setDocumentFlag, type CustomerFile } from "./db/customers";
export { parseCustomerForm, DOCUMENT_FLAGS, type NewCustomer, type DocumentFlag, type CustomerError } from "./domain/customer";

export async function createCustomer(
  db: Db,
  agencyId: string,
  input: NewCustomer,
): Promise<{ ok: true; customer: CustomerFile } | { ok: false; error: CustomerError }> {
  const problem = validateCustomer(input);
  if (problem) return { ok: false, error: problem };
  try {
    return { ok: true, customer: await insert(db, agencyId, input) };
  } catch (err) {
    // 23505 = unique violation: this passport is already on file.
    if ((err as { code?: string }).code === "23505") return { ok: false, error: "duplicate" };
    console.error("[customers] insert failed", err);
    return { ok: false, error: "saved" };
  }
}
