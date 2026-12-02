/**
 * Bookings module (core). Owns: bookings.
 * Links a customer to a trip: room type, price, who sold it, return check-in.
 */
export { confirmedForTrips as getConfirmedBookings, type BookingRow } from "./db/bookings";
