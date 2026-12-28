begin;
alter table public.admin_users
  add column if not exists role text not null default 'order_manager' check (role in ('super_admin','order_manager')),
  add column if not exists email text,
  add column if not exists active boolean not null default true,
  add column if not exists updated_by uuid,
  add column if not exists created_at timestamptz not null default now();
update public.admin_users a set role = 'super_admin', email = u.email from auth.users u where u.id = a.user_id;

-- is_admin() = full access; is_staff() = any active team member
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admin_users where user_id = auth.uid() and active and role = 'super_admin') $$;
create or replace function public.is_staff() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admin_users where user_id = auth.uid() and active) $$;
revoke all on function public.is_staff() from public, anon;
grant execute on function public.is_staff() to authenticated;

-- One-row table: the primary key makes the first claim atomic and permanent
create table public.admin_bootstrap (id boolean primary key default true check (id), claimed_at timestamptz not null default now());
alter table public.admin_bootstrap enable row level security;
revoke all on public.admin_bootstrap from anon, authenticated;
insert into public.admin_bootstrap (id) select true where exists (select 1 from public.admin_users);
create or replace function public.claim_first_admin() returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null then return false; end if;
  insert into public.admin_bootstrap (id) values (true) on conflict do nothing;
  get diagnostics n = row_count;
  if n = 0 then return false; end if;
  insert into public.admin_users (user_id, email, role) select id, email, 'super_admin' from auth.users where id = auth.uid();
  return true;
end $$;
revoke all on function public.claim_first_admin() from public, anon;
grant execute on function public.claim_first_admin() to authenticated;

create or replace function public.keep_one_super_admin() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(727001);
  if old.role = 'super_admin' and old.active and (new.role <> 'super_admin' or not new.active)
     and not exists (select 1 from public.admin_users where user_id <> old.user_id and role = 'super_admin' and active)
  then raise exception 'At least one active super admin is required'; end if;
  return new;
end $$;
create trigger keep_one_super_admin before update on public.admin_users for each row execute function public.keep_one_super_admin();

alter table public.orders add column if not exists archived_at timestamptz;
create index orders_active_created_idx on public.orders (created_at desc) where archived_at is null;
drop policy orders_admin_read on public.orders;
drop policy orders_admin_update on public.orders;
drop policy order_items_admin_read on public.order_items;
create policy orders_staff_read on public.orders for select to authenticated using ((select public.is_staff()));
create policy orders_staff_update on public.orders for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy order_items_staff_read on public.order_items for select to authenticated using ((select public.is_staff()));
-- Money and status columns cannot be written directly
revoke update on public.orders from authenticated;
grant update (customer_name, phone, district, thana, address, note, admin_note, courier_name, tracking_id, tracking_note, archived_at) on public.orders to authenticated;
do $$ declare f text; begin
  foreach f in array array['public.admin_set_order_status(uuid,text)','public.admin_set_payment_status(uuid,text)'] loop
    execute replace(pg_get_functiondef(f::regprocedure), 'is_admin()', 'is_staff()');
  end loop;
end $$;

create table public.order_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid, action text not null, record_id uuid not null,
  changes jsonb not null, created_at timestamptz not null default now()
);
create index order_audit_record_idx on public.order_audit_logs (record_id, created_at desc);
alter table public.order_audit_logs enable row level security;
revoke all on public.order_audit_logs from anon, authenticated;
grant select on public.order_audit_logs to authenticated;
create policy audit_admin_read on public.order_audit_logs for select to authenticated using ((select public.is_admin()));
create or replace function public.write_audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare n jsonb := to_jsonb(new); o jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
begin
  insert into public.order_audit_logs (actor_id, action, record_id, changes)
  select coalesce(auth.uid(), (n->>'updated_by')::uuid), tg_table_name || ':' || lower(tg_op),
    coalesce(n->>'id', n->>'user_id')::uuid,
    coalesce(jsonb_object_agg(key, jsonb_build_array(o->key, value)), '{}')
  from jsonb_each(n) where o->key is distinct from value and key not in ('updated_at','status_history','idempotency_key');
  return new;
end $$;
create trigger orders_audit after insert or update on public.orders for each row execute function public.write_audit();
create trigger team_audit after insert or update on public.admin_users for each row execute function public.write_audit();
commit;
