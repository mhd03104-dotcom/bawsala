export const TRIP_KINDS = ["umrah", "hajj", "tour", "other"] as const;
export type TripKind = (typeof TRIP_KINDS)[number];

export type Trip = {
  id: string;
  agency_id: string;
  kind: TripKind;
  name: string;
  departure_date: string;
  return_date: string;
  capacity: number;
  price: number;
  currency: string;
  flight: string | null;
};

export type NewTrip = Omit<Trip, "id" | "agency_id" | "currency">;
export type TripError = "name" | "dates" | "capacity" | "price";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Checks a new trip before it is saved. Returns the first problem found, or null. */
export function validateTrip(t: NewTrip): TripError | null {
  if (t.name.trim().length < 2) return "name";
  if (!ISO.test(t.departure_date) || !ISO.test(t.return_date) || t.return_date <= t.departure_date) return "dates";
  if (!Number.isInteger(t.capacity) || t.capacity < 1 || t.capacity > 500) return "capacity";
  if (!Number.isFinite(t.price) || t.price < 0) return "price";
  return null;
}

export function parseTripForm(f: FormData): NewTrip {
  const s = (k: string) => String(f.get(k) ?? "").trim();
  const kind = s("kind");
  return {
    kind: (TRIP_KINDS as readonly string[]).includes(kind) ? (kind as TripKind) : "umrah",
    name: s("name"),
    departure_date: s("departure_date"),
    return_date: s("return_date"),
    capacity: Number(s("capacity")),
    price: Number(s("price") || 0),
    flight: s("flight") || null,
  };
}
