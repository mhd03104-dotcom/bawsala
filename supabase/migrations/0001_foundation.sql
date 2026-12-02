-- Bawsala foundation schema.
-- Every business table carries agency_id, and row-level security lets a user
-- see and change only rows of agencies they belong to.
-- Table ownership by module (only that module's code reads or writes them):
--   accounts:   agencies, agency_members
--   customers:  customers
--   trips:      trips
--   umrah:      umrah_trip_details
--   bookings:   bookings
--   finance:    payments
--   subagents:  subagents


-- ───────────── accounts ─────────────
create table public.agencies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 120),
  country     text not null check (country ~ '^[A-Z]{2}$'),
  currency    text not null check (currency ~ '^[A-Z]{3}$'),
  license_no  text,
  time_zone   text not null default 'Africa/Algiers',
  created_at  timestamptz not null default now()
);

create table public.agency_members (
  agency_id   uuid not null references public.agencies(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null default 'staff' check (role in ('owner', 'staff')),
  created_at  timestamptz not null default now(),
  primary key (agency_id, user_id)
);
create index on public.agency_members (user_id);

-- Is the current user a member of this agency? Used by every policy.
create or replace function public.is_member(a uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.agency_members m where m.agency_id = a and m.user_id = auth.uid());
$$;

create or replace function public.is_owner(a uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.agency_members m
                 where m.agency_id = a and m.user_id = auth.uid() and m.role = 'owner');
$$;

-- Creates an agency and makes the caller its owner, in one step.
create or replace function public.create_agency(p_name text, p_country text, p_currency text, p_license text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into agencies (name, country, currency, license_no)
  values (trim(p_name), upper(p_country), upper(p_currency), nullif(trim(p_license), ''))
  returning id into new_id;
  insert into agency_members (agency_id, user_id, role) values (new_id, auth.uid(), 'owner');
  return new_id;
end $$;
revoke all on function public.create_agency(text, text, text, text) from public, anon;
grant execute on function public.create_agency(text, text, text, text) to authenticated;

alter table public.agencies enable row level security;
alter table public.agency_members enable row level security;
create policy "members read their agency" on public.agencies for select using (public.is_member(id));
create policy "owners update their agency" on public.agencies for update using (public.is_owner(id)) with check (public.is_owner(id));
create policy "members see co-members" on public.agency_members for select using (public.is_member(agency_id));
create policy "owners manage members" on public.agency_members for all using (public.is_owner(agency_id)) with check (public.is_owner(agency_id));

-- ───────────── subagents ─────────────
create table public.subagents (
  id          uuid primary key default gen_random_uuid(),
  agency_id   uuid not null references public.agencies(id) on delete cascade,
  name        text not null,
  city        text,
  phone       text,
  commission  numeric(12,2) not null default 0 check (commission >= 0),
  created_at  timestamptz not null default now()
);
create index on public.subagents (agency_id);

-- ───────────── customers ─────────────
create table public.customers (
  id               uuid primary key default gen_random_uuid(),
  agency_id        uuid not null references public.agencies(id) on delete cascade,
  first_name       text not null,
  last_name        text not null,
  first_name_ar    text,
  last_name_ar     text,
  sex              text not null check (sex in ('M', 'F')),
  birth_date       date,
  phone            text,
  passport_no      text,
  passport_expiry  date,
  photo_ok         boolean not null default false,
  vaccine_ok       boolean not null default false,
  family_key       text,          -- same value = travel and room together
  notes            text,
  created_at       timestamptz not null default now(),
  unique (agency_id, passport_no)
);
create index on public.customers (agency_id);
create index on public.customers (agency_id, last_name);

-- ───────────── trips ─────────────
create table public.trips (
  id              uuid primary key default gen_random_uuid(),
  agency_id       uuid not null references public.agencies(id) on delete cascade,
  kind            text not null default 'umrah' check (kind in ('umrah', 'hajj', 'tour', 'other')),
  name            text not null,
  departure_date  date not null,
  return_date     date not null,
  capacity        int not null check (capacity between 1 and 500),
  price           numeric(12,2) not null default 0 check (price >= 0),
  currency        text not null check (currency ~ '^[A-Z]{3}$'),
  flight          text,
  created_at      timestamptz not null default now(),
  check (return_date > departure_date)
);
create index on public.trips (agency_id, departure_date);

-- ───────────── umrah (specialised module) ─────────────
create table public.umrah_trip_details (
  trip_id         uuid primary key references public.trips(id) on delete cascade,
  agency_id       uuid not null references public.agencies(id) on delete cascade,
  makkah_hotel    text,
  madinah_hotel   text,
  brn_makkah      text,   -- Nusuk Masar hotel booking reference
  brn_madinah     text,
  guide           text
);
create index on public.umrah_trip_details (agency_id);

-- ───────────── bookings ─────────────
create table public.bookings (
  id            uuid primary key default gen_random_uuid(),
  agency_id     uuid not null references public.agencies(id) on delete cascade,
  trip_id       uuid not null references public.trips(id) on delete cascade,
  customer_id   uuid not null references public.customers(id) on delete restrict,
  subagent_id   uuid references public.subagents(id) on delete set null,
  room_size     smallint not null default 4 check (room_size between 1 and 6),
  price         numeric(12,2) not null check (price >= 0),
  status        text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  returned_at   timestamptz,
  created_at    timestamptz not null default now(),
  unique (trip_id, customer_id)
);
create index on public.bookings (agency_id, trip_id);

-- ───────────── finance ─────────────
create table public.payments (
  id          uuid primary key default gen_random_uuid(),
  agency_id   uuid not null references public.agencies(id) on delete cascade,
  booking_id  uuid not null references public.bookings(id) on delete restrict,
  amount      numeric(12,2) not null check (amount > 0),
  method      text not null check (method in ('cash', 'transfer', 'ccp', 'card', 'other')),
  paid_at     date not null default current_date,
  receipt_no  bigint generated always as identity,
  created_by  uuid references auth.users(id) default auth.uid(),
  created_at  timestamptz not null default now()
);
create index on public.payments (agency_id, paid_at desc);

-- ───────────── same-agency guards ─────────────
-- A booking must point to a trip, customer and sub-agent of its own agency.
create or replace function public.check_same_agency()
returns trigger language plpgsql as $$
begin
  if tg_table_name = 'bookings' then
    if (select agency_id from trips where id = new.trip_id) <> new.agency_id
       or (select agency_id from customers where id = new.customer_id) <> new.agency_id
       or (new.subagent_id is not null and (select agency_id from subagents where id = new.subagent_id) <> new.agency_id)
    then raise exception 'cross-agency reference'; end if;
  elsif tg_table_name = 'payments' then
    if (select agency_id from bookings where id = new.booking_id) <> new.agency_id
    then raise exception 'cross-agency reference'; end if;
  elsif tg_table_name = 'umrah_trip_details' then
    if (select agency_id from trips where id = new.trip_id) <> new.agency_id
    then raise exception 'cross-agency reference'; end if;
  end if;
  return new;
end $$;
create trigger bookings_same_agency before insert or update on public.bookings for each row execute function public.check_same_agency();
create trigger payments_same_agency before insert or update on public.payments for each row execute function public.check_same_agency();
create trigger umrah_same_agency before insert or update on public.umrah_trip_details for each row execute function public.check_same_agency();

-- ───────────── row-level security for business tables ─────────────
do $$
declare t text;
begin
  foreach t in array array['subagents', 'customers', 'trips', 'umrah_trip_details', 'bookings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "agency members only" on public.%I for all using (public.is_member(agency_id)) with check (public.is_member(agency_id))', t);
  end loop;
end $$;

-- Payments are a ledger: members can read and add, nobody edits or deletes.
-- A mistake is corrected later with a refund entry, so receipts always match the books.
alter table public.payments enable row level security;
create policy "members read payments" on public.payments for select using (public.is_member(agency_id));
create policy "members add payments" on public.payments for insert with check (public.is_member(agency_id));
