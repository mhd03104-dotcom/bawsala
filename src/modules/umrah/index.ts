/**
 * Umrah & Hajj module (specialised). Owns: umrah_trip_details.
 * Season calendar, visa windows, Nusuk hotel references; later readiness rules,
 * Nusuk export, return check-in and ONPO reports.
 */
export { SEASON_1448, visaWindow, visaTone, type VisaWindow } from "./domain/season";
export { upsertDetails as saveTripDetails, detailsFor as getTripDetails, type UmrahDetails } from "./db/details";

/** Hotel booking references still missing on an Umrah trip. */
export function missingReferences(d: { brn_makkah: string | null; brn_madinah: string | null } | undefined) {
  return [!d?.brn_makkah && "makkah", !d?.brn_madinah && "madinah"].filter(Boolean) as ("makkah" | "madinah")[];
}
export { blockingIssues, type ReadinessIssue } from "./domain/readiness";
export { buildRooms, roomStats, buildBuses, type Room, type RoomGuest, type Seat } from "./domain/rooming";
export { departureMessage, waLink, waNumber, nusukCsv } from "./domain/messages";
