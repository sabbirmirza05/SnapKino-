-- Database-level lock: only this email passes RLS, even with direct API calls.
-- Keep it identical to the ADMIN_EMAIL environment variable. Run after 003.
begin;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admin_users a join auth.users u on u.id = a.user_id
   where a.user_id = auth.uid() and a.active and a.role = 'super_admin' and lower(u.email) = 'sabbirmirza05@gmail.com') $$;
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = '' as
$$ select public.is_admin() $$;
insert into public.admin_users (user_id, email, role, active)
  select id, email, 'super_admin', true from auth.users where lower(email) = 'sabbirmirza05@gmail.com'
  on conflict (user_id) do update set role = 'super_admin', active = true;
insert into public.admin_bootstrap (id) values (true) on conflict do nothing;
commit;
