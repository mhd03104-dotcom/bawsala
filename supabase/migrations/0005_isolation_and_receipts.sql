-- 1. Agency isolation. The old check read the trip/customer as the signed-in user, so another
--    agency's row came back as NULL and the comparison let it through. It now runs with full
--    read access and refuses anything that isn't clearly the same agency.
create or replace function public.check_same_agency()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'bookings' then
    if (select agency_id from trips where id = new.trip_id) is distinct from new.agency_id
       or (select agency_id from customers where id = new.customer_id) is distinct from new.agency_id
       or (new.subagent_id is not null and (select agency_id from subagents where id = new.subagent_id) is distinct from new.agency_id)
    then raise exception 'cross-agency reference'; end if;
  elsif tg_table_name = 'payments' then
    if (select agency_id from bookings where id = new.booking_id) is distinct from new.agency_id
    then raise exception 'cross-agency reference'; end if;
  elsif tg_table_name = 'umrah_trip_details' then
    if (select agency_id from trips where id = new.trip_id) is distinct from new.agency_id
    then raise exception 'cross-agency reference'; end if;
  end if;
  return new;
end $$;
revoke execute on function public.check_same_agency() from public, anon, authenticated;

-- 2. Receipt numbers per agency: 1, 2, 3… for each one, with no gaps caused by other agencies.
--    Existing receipts keep their number; each agency continues after its highest one.
create table if not exists public.receipt_counters (
  agency_id uuid primary key references public.agencies(id) on delete cascade,
  last_no   bigint not null default 0
);
-- No policies and no grants: only the trigger below can touch it.
alter table public.receipt_counters enable row level security;
revoke all on public.receipt_counters from public, anon, authenticated;
insert into public.receipt_counters (agency_id, last_no)
  select agency_id, max(receipt_no) from public.payments group by agency_id
  on conflict (agency_id) do update set last_no = greatest(receipt_counters.last_no, excluded.last_no);

alter table public.payments alter column receipt_no drop identity if exists;

create or replace function public.next_receipt_no()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- If the row-level policy then refuses the row, the counter change is rolled back with it.
  insert into receipt_counters as c (agency_id, last_no) values (new.agency_id, 1)
    on conflict (agency_id) do update set last_no = c.last_no + 1
    returning last_no into new.receipt_no;
  return new;
end $$;
revoke execute on function public.next_receipt_no() from public, anon, authenticated;
drop trigger if exists payments_receipt_no on public.payments;
create trigger payments_receipt_no before insert on public.payments for each row execute function public.next_receipt_no();
create unique index if not exists payments_agency_receipt on public.payments (agency_id, receipt_no);
