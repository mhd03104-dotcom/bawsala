-- Passport scan and ID photo of each pilgrim.
-- The files sit in a private Storage bucket; public.customer_files says which file belongs to whom.
-- Owned by the documents module. Run the whole file once; running it again is harmless.

-- 1. The list of files: one passport and one photo per pilgrim.
-- The pair (id, agency_id) lets the table below refuse a pilgrim of another agency.
create unique index if not exists customers_id_agency on public.customers (id, agency_id);

create table if not exists public.customer_files (
  id           uuid primary key default gen_random_uuid(),
  agency_id    uuid not null references public.agencies(id) on delete cascade,
  customer_id  uuid not null,
  kind         text not null check (kind in ('passport', 'photo')),
  path         text not null unique,
  mime         text not null check (mime in ('image/jpeg', 'application/pdf')),
  size         int not null check (size > 0),
  uploaded_by  uuid references auth.users(id) on delete set null default auth.uid(),
  uploaded_at  timestamptz not null default now(),
  unique (customer_id, kind),
  foreign key (customer_id, agency_id) references public.customers (id, agency_id) on delete cascade,
  -- Files are stored as agency/pilgrim/random-name.
  check (starts_with(path, agency_id::text || '/' || customer_id::text || '/'))
);
create index if not exists customer_files_agency on public.customer_files (agency_id);

alter table public.customer_files enable row level security;
revoke all on public.customer_files from public, anon, authenticated;
grant select, insert, update, delete on public.customer_files to authenticated;
drop policy if exists "members read files" on public.customer_files;
drop policy if exists "members add files" on public.customer_files;
drop policy if exists "members replace files" on public.customer_files;
drop policy if exists "owners remove files" on public.customer_files;
create policy "members read files" on public.customer_files for select using (public.is_member(agency_id));
create policy "members add files" on public.customer_files for insert
  with check (public.is_member(agency_id) and uploaded_by = auth.uid());
create policy "members replace files" on public.customer_files for update using (public.is_member(agency_id))
  with check (public.is_member(agency_id) and uploaded_by = auth.uid());
create policy "owners remove files" on public.customer_files for delete using (public.is_owner(agency_id));

-- 2. The private bucket: JPEG photos and PDF scans, 5 MB at most.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pilgrim-files', 'pilgrim-files', false, 5242880, array['image/jpeg', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- 3. Who may touch a stored file: the team of the agency whose id starts its path.
create or replace function public.can_use_file(p_path text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.agency_members m
                 where m.agency_id::text = split_part(p_path, '/', 1) and m.user_id = auth.uid() and m.removed_at is null);
$$;
-- A file still listed in a pilgrim's folder can't be erased: the owner removes it from the list first.
-- This lets staff replace a file (the old one is no longer listed) without being able to delete one.
create or replace function public.file_in_use(p_path text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.customer_files f where f.path = p_path);
$$;
revoke execute on function public.can_use_file(text), public.file_in_use(text) from public, anon;
grant execute on function public.can_use_file(text), public.file_in_use(text) to authenticated;

drop policy if exists "pilgrim files: team reads" on storage.objects;
drop policy if exists "pilgrim files: team adds" on storage.objects;
drop policy if exists "pilgrim files: team clears old files" on storage.objects;
create policy "pilgrim files: team reads" on storage.objects for select to authenticated
  using (bucket_id = 'pilgrim-files' and public.can_use_file(name));
create policy "pilgrim files: team adds" on storage.objects for insert to authenticated
  with check (bucket_id = 'pilgrim-files' and public.can_use_file(name));
create policy "pilgrim files: team clears old files" on storage.objects for delete to authenticated
  using (bucket_id = 'pilgrim-files' and public.can_use_file(name) and not public.file_in_use(name));
