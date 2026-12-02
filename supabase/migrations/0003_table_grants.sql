-- New Supabase projects don't grant table access to signed-in users by default.
-- Grant exactly what the app needs; row-level security still limits rows to the user's agency.
-- Logged-out visitors (anon) get nothing.
grant usage on schema public to authenticated;
grant select, update on public.agencies to authenticated;
grant select, insert, update, delete on public.agency_members to authenticated;
grant select, insert, update, delete on public.subagents, public.customers, public.trips, public.umrah_trip_details, public.bookings to authenticated;
-- Payments are a ledger: read and add only.
grant select, insert on public.payments to authenticated;
