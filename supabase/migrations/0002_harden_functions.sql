-- Security advisor fixes.
-- 1. Pin the trigger function's search_path.
alter function public.check_same_agency() set search_path = public;
-- 2. Logged-out visitors don't need the membership checks. Signed-in users keep them,
--    because row-level security policies call them as the signed-in user.
revoke execute on function public.is_member(uuid) from public, anon;
revoke execute on function public.is_owner(uuid) from public, anon;
grant execute on function public.is_member(uuid) to authenticated;
grant execute on function public.is_owner(uuid) to authenticated;
