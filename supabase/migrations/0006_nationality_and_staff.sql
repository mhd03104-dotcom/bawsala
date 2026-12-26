-- 1. Nationality of each pilgrim (ISO 3-letter code, as printed in passports and used by Nusuk).
alter table public.customers add column if not exists nationality text check (nationality ~ '^[A-Z]{3}$');

-- 2. Staff accounts.
alter table public.agency_members add column if not exists full_name text;
alter table public.agency_members add column if not exists removed_at timestamptz;

-- A removed employee loses access at once, but the row stays so past payments keep their name.
create or replace function public.is_member(a uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.agency_members m
                 where m.agency_id = a and m.user_id = auth.uid() and m.removed_at is null);
$$;
create or replace function public.is_owner(a uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.agency_members m
                 where m.agency_id = a and m.user_id = auth.uid() and m.role = 'owner' and m.removed_at is null);
$$;

-- Members only change through the functions below (no direct writes: an owner could otherwise
-- add strangers by id, or remove the last owner).
drop policy if exists "owners manage members" on public.agency_members;
revoke insert, update, delete on public.agency_members from authenticated;

-- Invitations: only a hash of the secret link is stored.
create table if not exists public.agency_invites (
  id          uuid primary key default gen_random_uuid(),
  agency_id   uuid not null references public.agencies(id) on delete cascade,
  full_name   text not null check (char_length(full_name) between 2 and 80),
  token_hash  text not null unique,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz
);
create index if not exists agency_invites_agency on public.agency_invites (agency_id);
alter table public.agency_invites enable row level security;
revoke all on public.agency_invites from public, anon, authenticated;
grant select (id, agency_id, full_name, created_at, expires_at, accepted_at), delete on public.agency_invites to authenticated;
drop policy if exists "owners read invites" on public.agency_invites;
drop policy if exists "owners cancel invites" on public.agency_invites;
create policy "owners read invites" on public.agency_invites for select using (public.is_owner(agency_id));
create policy "owners cancel invites" on public.agency_invites for delete using (public.is_owner(agency_id));

create or replace function public.create_invite(p_agency uuid, p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not is_owner(p_agency) then raise exception 'owner only'; end if;
  insert into agency_invites (agency_id, full_name, token_hash)
  values (p_agency, trim(p_name), encode(sha256(convert_to(token, 'UTF8')), 'hex'));
  return token;
end $$;

-- What the person holding the link sees before joining. Unknown, used or expired link: no row.
create or replace function public.invite_info(p_token text)
returns table (agency_name text, full_name text) language sql stable security definer set search_path = public as $$
  select a.name, i.full_name from agency_invites i join agencies a on a.id = i.agency_id
  where i.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and i.accepted_at is null and i.expires_at > now();
$$;

create or replace function public.accept_invite(p_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv agency_invites;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select * into inv from agency_invites
    where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') and accepted_at is null and expires_at > now()
    for update;
  if inv.id is null then raise exception 'invalid invite'; end if;
  -- One agency per login.
  if exists (select 1 from agency_members where user_id = auth.uid() and removed_at is null) then
    raise exception 'already in an agency';
  end if;
  insert into agency_members (agency_id, user_id, role, full_name) values (inv.agency_id, auth.uid(), 'staff', inv.full_name)
    on conflict (agency_id, user_id) do update set removed_at = null, role = 'staff', full_name = excluded.full_name;
  update agency_invites set accepted_at = now() where id = inv.id;
  return inv.agency_id;
end $$;

-- The team, for members. Only the owner sees email addresses.
create or replace function public.agency_team(p_agency uuid)
returns table (user_id uuid, role text, full_name text, email text, joined_at timestamptz, removed boolean)
language sql stable security definer set search_path = public as $$
  select m.user_id, m.role, m.full_name, case when is_owner(p_agency) then u.email::text end, m.created_at, m.removed_at is not null
  from agency_members m join auth.users u on u.id = m.user_id
  where m.agency_id = p_agency and is_member(p_agency)
  order by m.created_at;
$$;

create or replace function public.remove_staff(p_agency uuid, p_user uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not is_owner(p_agency) then raise exception 'owner only'; end if;
  update agency_members set removed_at = now()
    where agency_id = p_agency and user_id = p_user and role = 'staff' and removed_at is null;
  return found;
end $$;

revoke execute on function public.create_invite(uuid, text), public.invite_info(text), public.accept_invite(text),
  public.agency_team(uuid), public.remove_staff(uuid, uuid) from public, anon;
grant execute on function public.create_invite(uuid, text), public.invite_info(text), public.accept_invite(text),
  public.agency_team(uuid), public.remove_staff(uuid, uuid) to authenticated;
grant usage on schema public to anon;
grant execute on function public.invite_info(text) to anon;

-- 3. What only the owner may do: delete files, groups and sub-agents, and record refunds.
do $$
declare t text;
begin
  foreach t in array array['subagents', 'customers', 'trips', 'umrah_trip_details', 'bookings'] loop
    execute format('drop policy if exists "only owners delete" on public.%I', t);
    execute format('create policy "only owners delete" on public.%I as restrictive for delete using (public.is_owner(agency_id))', t);
  end loop;
end $$;
drop policy if exists "refunds by owners, signed by their author" on public.payments;
create policy "refunds by owners, signed by their author" on public.payments as restrictive for insert
  with check ((amount > 0 or public.is_owner(agency_id)) and created_by = auth.uid());
