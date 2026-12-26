"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAgency } from "@/modules/accounts";
import { createCustomer, deleteCustomer, getCustomer, parseCustomerForm, setDocumentFlag, updateCustomer, DOCUMENT_FLAGS, type DocumentFlag } from "@/modules/customers";
import { bookCustomer, cancelBooking, changeBooking, getBooking, seatsTaken } from "@/modules/bookings";
import { recordPayment, recordRefund } from "@/modules/finance";
import { eraseStoredFiles, getPilgrimFiles, isFileKind, removePilgrimFile, savePilgrimFile } from "@/modules/documents";
import { getTrips } from "@/modules/trips";
import { isId } from "@/shared/utils/ids";
import type { Db } from "@/shared/supabase/server";

export type ActionState = { error?: string } | undefined;
const num = (f: FormData, k: string) => Number(String(f.get(k) ?? "").replace(/[\s,]/g, ""));

/** True when every seat of the group is sold. */
async function isFull(db: Db, tripId: string) {
  const [trips, taken] = await Promise.all([getTrips(db, [tripId]), seatsTaken(db, tripId)]);
  const trip = trips.get(tripId);
  return !!trip && taken >= trip.capacity;
}

/** New pilgrim: Customers creates the file, Bookings adds them to a group, Finance records the first payment. */
export async function createPilgrim(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, agency } = await requireAgency();
  const tripId = String(f.get("trip_id") ?? "");
  const amount = tripId ? num(f, "amount") : 0;
  // Check the group and the payment first, so a mistake never leaves a half-saved pilgrim.
  if (tripId) {
    if (!Number.isFinite(amount) || amount < 0) return { error: "payments.errors.amount" };
    if (amount > num(f, "price") + 0.001) return { error: "pilgrims.errors.paymentTooMuch" };
    if (await isFull(db, tripId)) return { error: "pilgrims.errors.full" };
  }
  const created = await createCustomer(db, agency.id, parseCustomerForm(f));
  if (!created.ok) return { error: `pilgrims.errors.${created.error}` };
  const id = created.customer.id;

  let warn = "";
  if (tripId) {
    const booked = await bookCustomer(db, agency.id, {
      trip_id: tripId,
      customer_id: id,
      room_size: num(f, "room_size"),
      price: num(f, "price"),
    });
    if (booked.ok) {
      if (amount > 0) {
        const paid = await recordPayment(db, agency.id, { booking_id: booked.booking.id, amount, method: String(f.get("method") ?? "cash") });
        if (paid.ok) {
          revalidatePath("/", "layout");
          redirect(`/receipt/${paid.payment.id}`);
        }
        warn = "?warn=payment";
      }
    } else warn = "?warn=booking";
    // If the booking or payment failed, the file exists: the pilgrim page says so and lets them retry.
  }
  revalidatePath("/", "layout");
  redirect(`/pilgrims/${id}${warn}`);
}

export async function toggleDocument(f: FormData) {
  const { db } = await requireAgency();
  const id = String(f.get("id") ?? "");
  const flag = String(f.get("flag") ?? "") as DocumentFlag;
  if (!id || !(DOCUMENT_FLAGS as readonly string[]).includes(flag)) return;
  await setDocumentFlag(db, id, flag, f.get("value") === "true");
  revalidatePath("/", "layout");
}

export async function addBooking(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, agency } = await requireAgency();
  const customerId = String(f.get("customer_id") ?? "");
  if (await isFull(db, String(f.get("trip_id") ?? ""))) return { error: "pilgrims.errors.full" };
  const res = await bookCustomer(db, agency.id, {
    trip_id: String(f.get("trip_id") ?? ""),
    customer_id: customerId,
    room_size: num(f, "room_size"),
    price: num(f, "price"),
  });
  if (!res.ok) return { error: res.error === "duplicate" ? "pilgrims.errors.booked" : res.error === "saved" ? "pilgrims.errors.bookingSaved" : `pilgrims.errors.${res.error}` };
  revalidatePath("/", "layout");
  return undefined;
}

export async function addPayment(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, agency } = await requireAgency();
  const res = await recordPayment(db, agency.id, {
    booking_id: String(f.get("booking_id") ?? ""),
    amount: num(f, "amount"),
    method: String(f.get("method") ?? ""),
  });
  if (!res.ok) return { error: `payments.errors.${res.error}` };
  revalidatePath("/", "layout");
  redirect(`/receipt/${res.payment.id}`);
}

export async function updatePilgrim(_: ActionState, f: FormData): Promise<ActionState> {
  const { db } = await requireAgency();
  const id = String(f.get("id") ?? "");
  const res = await updateCustomer(db, id, parseCustomerForm(f));
  if (!res.ok) return { error: `pilgrims.errors.${res.error}` };
  revalidatePath("/", "layout");
  redirect(`/pilgrims/${id}`);
}

export async function removePilgrim(f: FormData) {
  const { db, agency } = await requireAgency();
  const id = String(f.get("id") ?? "");
  if (agency.role !== "owner") redirect(`/pilgrims/${id}`);
  const files = isId(id) ? await getPilgrimFiles(db, id) : [];
  const res = await deleteCustomer(db, id);
  // The list of files goes with the pilgrim; the passport and photo themselves are erased here.
  if (res.ok) await eraseStoredFiles(db, files.map((x) => x.path));
  revalidatePath("/", "layout");
  redirect(res.ok ? "/pilgrims" : `/pilgrims/${id}?blocked=1`);
}

export async function editBooking(_: ActionState, f: FormData): Promise<ActionState> {
  const { db } = await requireAgency();
  const res = await changeBooking(db, String(f.get("booking_id") ?? ""), { room_size: num(f, "room_size"), price: num(f, "price") });
  if (!res.ok) return { error: res.error === "saved" ? "pilgrims.errors.bookingSaved" : `pilgrims.errors.${res.error}` };
  revalidatePath("/", "layout");
  return undefined;
}

export async function toggleCancel(f: FormData) {
  const { db } = await requireAgency();
  const id = String(f.get("booking_id") ?? "");
  const cancel = f.get("cancel") === "true";
  if (!cancel) {
    // The seat may have been sold to someone else since the cancellation.
    const booking = await getBooking(db, id);
    if (booking && (await isFull(db, booking.trip_id))) redirect(`/pilgrims/${booking.customer_id}?warn=full`);
  }
  await cancelBooking(db, id, cancel);
  revalidatePath("/", "layout");
}

export async function addRefund(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, agency } = await requireAgency();
  if (agency.role !== "owner") return { error: "payments.errors.ownerOnly" };
  const res = await recordRefund(db, agency.id, {
    booking_id: String(f.get("booking_id") ?? ""),
    amount: num(f, "amount"),
    method: String(f.get("method") ?? ""),
  });
  if (!res.ok) return { error: `payments.errors.${res.error}` };
  revalidatePath("/", "layout");
  redirect(`/receipt/${res.payment.id}`);
}

/** Passport or photo added or replaced from the pilgrim's file. Errors are keys of "files.errors". */
export async function uploadFile(f: FormData): Promise<ActionState> {
  const { db, user, agency } = await requireAgency();
  const id = String(f.get("id") ?? "");
  const kind = String(f.get("kind") ?? "");
  const file = f.get("file");
  if (!isId(id) || !isFileKind(kind) || !(file instanceof Blob) || !(await getCustomer(db, id))) return { error: "saved" };
  const res = await savePilgrimFile(db, { agencyId: agency.id, userId: user.id }, id, kind, new Uint8Array(await file.arrayBuffer()));
  if (!res.ok) return { error: res.error === "type" ? `type.${kind}` : res.error };
  if (kind === "photo") await setDocumentFlag(db, id, "photo_ok", true);
  revalidatePath("/", "layout");
  return undefined;
}

export async function deleteFile(id: string, kind: string): Promise<ActionState> {
  const { db, agency } = await requireAgency();
  if (agency.role !== "owner") return { error: "ownerOnly" };
  if (!isId(id) || !isFileKind(kind)) return { error: "removed" };
  const res = await removePilgrimFile(db, id, kind);
  if (!res.ok) return { error: res.error === "ownerOnly" ? "ownerOnly" : "removed" };
  if (kind === "photo") await setDocumentFlag(db, id, "photo_ok", false);
  revalidatePath("/", "layout");
  return undefined;
}
