/**
 * Trips module (core). Owns: trips.
 * Any departure an agency sells: Umrah, Hajj, organised tours.
 * Specialised details (hotels in Makkah, visa windows…) live in their own modules.
 */
import { emit } from "@/shared/events";
import type { Db } from "@/shared/supabase/server";
import { insertTrip } from "./db/trips";
import { validateTrip, type NewTrip, type Trip, type TripError } from "./domain/trip";

export { TRIP_KINDS, parseTripForm, type Trip, type TripKind, type NewTrip, type TripError } from "./domain/trip";
export { listCurrent as listCurrentTrips, byIds as getTrips, listDeparted as listDepartedTrips } from "./db/trips";

export async function createTrip(
  db: Db,
  agency: { id: string; currency: string },
  input: NewTrip,
): Promise<{ ok: true; trip: Trip } | { ok: false; error: TripError | "saved" }> {
  const problem = validateTrip(input);
  if (problem) return { ok: false, error: problem };
  try {
    const trip = await insertTrip(db, agency.id, agency.currency, input);
    await emit("trip.created", { agencyId: agency.id, tripId: trip.id, kind: trip.kind });
    return { ok: true, trip };
  } catch (err) {
    console.error("[trips] insert failed", err);
    return { ok: false, error: "saved" };
  }
}
