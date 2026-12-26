"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAgency } from "@/modules/accounts";
import { createCustomer, deleteCustomer, parseCustomerForm, setDocumentFlag, updateCustomer, DOCUMENT_FLAGS, type DocumentFlag } from "@/modules/customers";
import { bookCustomer, cancelBooking, changeBooking } from "@/modules/bookings";
import { recordPayment, recordRefund } from "@/modules/finance";

export type ActionState = { error?: string } | undefined;
const num = (f: FormData, k: string) => Number(String(f.get(k) ?? "").replace(/[\s,]/g, ""));

/** New pilgrim: Customers creates the file, Bookings adds them to a group, Finance records the first payment. */
export async function createPilgrim(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, agency } = await requireAgency();
  const created = await createCustomer(db, agency.id, parseCustomerForm(f));
  if (!created.ok) return { error: `pilgrims.errors.${created.error}` };
  const id = created.customer.id;

  const tripId = String(f.get("trip_id") ?? "");
  if (tripId) {
    const booked = await bookCustomer(db, agency.id, {
      trip_id: tripId,
      customer_id: id,
      room_size: num(f, "room_size"),
      price: num(f, "price"),
    });
    if (booked.ok) {
      const amount = num(f, "amount");
      if (amount > 0) {
        const paid = await recordPayment(db, agency.id, { booking_id: booked.booking.id, amount, method: String(f.get("method") ?? "cash") });
        if (paid.ok) {
          revalidatePath("/", "layout");
          redirect(`/receipt/${paid.payment.id}`);
        }
      }
    }
    // If the booking or payment failed, the file exists: the pilgrim page lets them retry.
  }
  revalidatePath("/", "layout");
  redirect(`/pilgrims/${id}`);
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
  const { db } = await requireAgency();
  const id = String(f.get("id") ?? "");
  const res = await deleteCustomer(db, id);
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
  await cancelBooking(db, String(f.get("booking_id") ?? ""), f.get("cancel") === "true");
  revalidatePath("/", "layout");
}

export async function addRefund(_: ActionState, f: FormData): Promise<ActionState> {
  const { db, agency } = await requireAgency();
  const res = await recordRefund(db, agency.id, {
    booking_id: String(f.get("booking_id") ?? ""),
    amount: num(f, "amount"),
    method: String(f.get("method") ?? ""),
  });
  if (!res.ok) return { error: `payments.errors.${res.error}` };
  revalidatePath("/", "layout");
  redirect(`/receipt/${res.payment.id}`);
}
