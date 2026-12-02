/**
 * Customers module (core). Owns: customers.
 * People who travel with the agency: identity, passport, documents received.
 */
export { byIds as getCustomers, type CustomerFile } from "./db/customers";
