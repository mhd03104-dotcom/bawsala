-- ONPO activity reports (Algeria). The figures always come from the groups; this table only keeps
-- what the agency adds: its remarks, and the day each report was sent. Owned by the umrah module.
-- period: '2026-12' for a month, '1448' for a season. Running the file again is harmless.
create table if not exists public.onpo_reports (
  agency_id   uuid not null references public.agencies(id) on delete cascade,
  period      text not null check (period ~ '^([0-9]{4}-(0[1-9]|1[0-2])|1[0-9]{3})$'),
  remarks     text check (char_length(remarks) <= 5000),
  sent_at     date,
  updated_at  timestamptz not null default now(),
  primary key (agency_id, period)
);
alter table public.onpo_reports enable row level security;
revoke all on public.onpo_reports from public, anon, authenticated;
grant select, insert, update on public.onpo_reports to authenticated;
drop policy if exists "agency members only" on public.onpo_reports;
create policy "agency members only" on public.onpo_reports for all
  using (public.is_member(agency_id)) with check (public.is_member(agency_id));
