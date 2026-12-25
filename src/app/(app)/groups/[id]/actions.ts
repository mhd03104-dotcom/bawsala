"use server";

import { revalidatePath } from "next/cache";
import { requireAgency } from "@/modules/accounts";
import { markReturned, setBookingSubagent } from "@/modules/bookings";
import { saveTripDetails } from "@/modules/umrah";

export type GroupActionState = { ok?: boolean; error?: string } | undefined;
const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim() || null;

export async function saveHotels(_: GroupActionState, f: FormData): Promise<GroupActionState> {
  const { db, agency } = await requireAgency();
  const tripId = String(f.get("trip_id") ?? "");
  try {
    await saveTripDetails(db, agency.id, {
      trip_id: tripId,
      makkah_hotel: s(f, "makkah_hotel"),
      madinah_hotel: s(f, "madinah_hotel"),
      brn_makkah: s(f, "brn_makkah")?.toUpperCase() ?? null,
      brn_madinah: s(f, "brn_madinah")?.toUpperCase() ?? null,
      guide: s(f, "guide"),
    });
  } catch (err) {
    console.error("[groups] save hotels failed", err);
    return { error: "groups.errors.saved" };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleReturn(f: FormData) {
  const { db, agency } = await requireAgency();
  await markReturned(db, agency.id, String(f.get("booking_id") ?? ""), f.get("value") === "true");
  revalidatePath("/", "layout");
}

export async function assignSubagent(f: FormData) {
  const { db } = await requireAgency();
  const sub = String(f.get("subagent_id") ?? "");
  await setBookingSubagent(db, String(f.get("booking_id") ?? ""), sub || null);
  revalidatePath("/", "layout");
}
