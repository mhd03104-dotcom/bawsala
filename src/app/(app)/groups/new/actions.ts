"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAgency } from "@/modules/accounts";
import { createTrip, parseTripForm } from "@/modules/trips";
import { saveTripDetails } from "@/modules/umrah";

export type NewGroupState = { error?: string } | undefined;

/** Composes two modules: Trips creates the departure, Umrah stores its hotels and guide. */
export async function createGroup(_: NewGroupState, f: FormData): Promise<NewGroupState> {
  const { db, agency } = await requireAgency();
  const result = await createTrip(db, agency, parseTripForm(f));
  if (!result.ok) return { error: result.error };

  if (result.trip.kind === "umrah" || result.trip.kind === "hajj") {
    const s = (k: string) => String(f.get(k) ?? "").trim() || null;
    try {
      await saveTripDetails(db, agency.id, {
        trip_id: result.trip.id,
        makkah_hotel: s("makkah_hotel"),
        madinah_hotel: s("madinah_hotel"),
        brn_makkah: null,
        brn_madinah: null,
        guide: s("guide"),
      });
    } catch (err) {
      // The group exists; hotels can be added from its page.
      console.error("[groups] umrah details failed", err);
    }
  }
  revalidatePath("/", "layout");
  redirect(`/groups/${result.trip.id}`);
}
