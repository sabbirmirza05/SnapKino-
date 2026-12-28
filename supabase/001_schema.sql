-- SnapKino schema: tables, indexes, RLS, RPCs, storage.
-- Every table is created with RLS enabled and explicit grants inside one transaction.
begin;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Admin membership (server-controlled; no client can insert)
-- ---------------------------------------------------------------------------
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;
grant all on public.admin_users to service_role;
create policy admin_users_read_self on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Store settings (singleton row id = 1)
-- ---------------------------------------------------------------------------
create table public.store_settings (
  id smallint primary key default 1 check (id = 1),
  store_name text not null default 'SnapKino' check (char_length(store_name) between 1 and 60),
  tagline text not null default '' check (char_length(tagline) <= 160),
  logo_url text,
  favicon_url text,
  default_theme text not null default 'cyan' check (default_theme in ('cyan', 'sand', 'sky')),
  support_phone text not null default '' check (char_length(support_phone) <= 30),
  support_email text not null default '' check (char_length(support_email) <= 120),
  facebook_url text not null default '' check (char_length(facebook_url) <= 300),
  instagram_url text not null default '' check (char_length(instagram_url) <= 300),
  tiktok_url text not null default '' check (char_length(tiktok_url) <= 300),
  size_guide jsonb not null default '[]'::jsonb check (jsonb_typeof(size_guide) = 'array'),
  return_policy text not null default '' check (char_length(return_policy) <= 20000),
  privacy_policy text not null default '' check (char_length(privacy_policy) <= 20000),
  terms text not null default '' check (char_length(terms) <= 20000),
  inside_dhaka_fee numeric(10, 2) not null default 70 check (inside_dhaka_fee >= 0),
  outside_dhaka_fee numeric(10, 2) not null default 130 check (outside_dhaka_fee >= 0),
  free_delivery_threshold numeric(10, 2) not null default 3000 check (free_delivery_threshold >= 0),
  updated_at timestamptz not null default now()
);
alter table public.store_settings enable row level security;
revoke all on public.store_settings from anon, authenticated;
grant select on public.store_settings to anon, authenticated;
grant update on public.store_settings to authenticated;
grant all on public.store_settings to service_role;
create policy store_settings_public_read on public.store_settings for select using (true);
create policy store_settings_admin_update on public.store_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger store_settings_updated before update on public.store_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Payment methods
-- ---------------------------------------------------------------------------
create table public.payment_methods (
  code text primary key check (code in ('bkash', 'nagad', 'cod', 'card')),
  label text not null check (char_length(label) between 1 and 40),
  enabled boolean not null default true,
  account_number text not null default '' check (char_length(account_number) <= 30),
  account_type text not null default '' check (char_length(account_type) <= 30),
  instructions text not null default '' check (char_length(instructions) <= 600),
  requires_trx boolean not null default false,
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.payment_methods enable row level security;
revoke all on public.payment_methods from anon, authenticated;
grant select on public.payment_methods to anon, authenticated;
grant update on public.payment_methods to authenticated;
grant all on public.payment_methods to service_role;
create policy payment_methods_public_read on public.payment_methods for select using (true);
create policy payment_methods_admin_update on public.payment_methods
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger payment_methods_updated before update on public.payment_methods
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Products & per-size stock
-- ---------------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null check (char_length(name) between 1 and 120),
  category text not null default 'Shirts' check (char_length(category) between 1 and 40),
  description text not null default '' check (char_length(description) <= 2000),
  fit_notes text not null default '' check (char_length(fit_notes) <= 600),
  price numeric(10, 2) not null check (price >= 0),
  compare_at_price numeric(10, 2) check (compare_at_price is null or compare_at_price >= 0),
  front_image text,
  back_image text,
  colors jsonb not null default '[]'::jsonb check (jsonb_typeof(colors) = 'array'),
  size_guide jsonb check (size_guide is null or jsonb_typeof(size_guide) = 'array'),
  on_rail boolean not null default false,
  rail_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_rail_idx on public.products (rail_order) where active and on_rail;
create index products_active_created_idx on public.products (created_at desc) where active;
alter table public.products enable row level security;
revoke all on public.products from anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
create policy products_public_read on public.products
  for select using (active or (select public.is_admin()));
create policy products_admin_insert on public.products
  for insert to authenticated with check ((select public.is_admin()));
create policy products_admin_update on public.products
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy products_admin_delete on public.products
  for delete to authenticated using ((select public.is_admin()));
create trigger products_updated before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_stock (
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null check (size in ('S', 'M', 'L', 'XL')),
  stock int not null default 0 check (stock >= 0 and stock <= 100000),
  primary key (product_id, size)
);
alter table public.product_stock enable row level security;
revoke all on public.product_stock from anon, authenticated;
grant select on public.product_stock to anon, authenticated;
grant insert, update, delete on public.product_stock to authenticated;
grant all on public.product_stock to service_role;
create policy product_stock_public_read on public.product_stock for select using (
  exists (select 1 from public.products p where p.id = product_stock.product_id and (p.active or (select public.is_admin())))
);
create policy product_stock_admin_insert on public.product_stock
  for insert to authenticated with check ((select public.is_admin()));
create policy product_stock_admin_update on public.product_stock
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy product_stock_admin_delete on public.product_stock
  for delete to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Lookbook
-- ---------------------------------------------------------------------------
create table public.lookbook_cards (
  id uuid primary key default gen_random_uuid(),
  eyebrow text not null default '' check (char_length(eyebrow) <= 60),
  title text not null check (char_length(title) between 1 and 120),
  body text not null default '' check (char_length(body) <= 600),
  image_url text,
  link_url text not null default '' check (char_length(link_url) <= 300),
  link_label text not null default '' check (char_length(link_label) <= 40),
  sort_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lookbook_sort_idx on public.lookbook_cards (sort_order) where active;
alter table public.lookbook_cards enable row level security;
revoke all on public.lookbook_cards from anon, authenticated;
grant select on public.lookbook_cards to anon, authenticated;
grant insert, update, delete on public.lookbook_cards to authenticated;
grant all on public.lookbook_cards to service_role;
create policy lookbook_public_read on public.lookbook_cards
  for select using (active or (select public.is_admin()));
create policy lookbook_admin_insert on public.lookbook_cards
  for insert to authenticated with check ((select public.is_admin()));
create policy lookbook_admin_update on public.lookbook_cards
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy lookbook_admin_delete on public.lookbook_cards
  for delete to authenticated using ((select public.is_admin()));
create trigger lookbook_updated before update on public.lookbook_cards
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Coupons (never publicly readable; validated server-side only)
-- ---------------------------------------------------------------------------
create table public.coupons (
  code text primary key check (code ~ '^[A-Z0-9_-]{3,32}$'),
  description text not null default '' check (char_length(description) <= 200),
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  value numeric(10, 2) not null check (value > 0),
  max_discount numeric(10, 2) check (max_discount is null or max_discount > 0),
  min_subtotal numeric(10, 2) not null default 0 check (min_subtotal >= 0),
  max_uses int check (max_uses is null or max_uses > 0),
  used_count int not null default 0 check (used_count >= 0),
  starts_at timestamptz,
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (discount_type <> 'percent' or value <= 100)
);
alter table public.coupons enable row level security;
revoke all on public.coupons from anon, authenticated;
grant select, insert, update, delete on public.coupons to authenticated;
grant all on public.coupons to service_role;
create policy coupons_admin_all on public.coupons
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Orders (no public access at all; created only through place_order RPC)
-- ---------------------------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  idempotency_key uuid not null unique,
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  phone text not null check (phone ~ '^01[3-9][0-9]{8}$'),
  district text not null check (char_length(district) between 2 and 60),
  thana text not null check (char_length(thana) between 2 and 60),
  address text not null check (char_length(address) between 5 and 300),
  note text not null default '' check (char_length(note) <= 300),
  zone text not null check (zone in ('inside_dhaka', 'outside_dhaka')),
  payment_method text not null references public.payment_methods(code),
  payment_status text not null default 'pending'
    check (payment_status in ('unpaid', 'pending', 'verified', 'rejected')),
  sender_number text check (sender_number is null or sender_number ~ '^01[3-9][0-9]{8}$'),
  trx_id text check (trx_id is null or trx_id ~ '^[A-Z0-9]{6,20}$'),
  status text not null default 'pending'
    check (status in ('pending', 'payment_verified', 'packed', 'shipped', 'delivered', 'cancelled')),
  status_history jsonb not null default '[]'::jsonb,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  discount numeric(12, 2) not null default 0 check (discount >= 0),
  shipping_fee numeric(12, 2) not null default 0 check (shipping_fee >= 0),
  total numeric(12, 2) not null check (total >= 0),
  coupon_code text,
  courier_name text not null default '' check (char_length(courier_name) <= 60),
  tracking_id text not null default '' check (char_length(tracking_id) <= 80),
  tracking_note text not null default '' check (char_length(tracking_note) <= 500),
  admin_note text not null default '' check (char_length(admin_note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index orders_trx_unique on public.orders (payment_method, trx_id)
  where trx_id is not null and payment_status <> 'rejected';
create index orders_status_created_idx on public.orders (status, created_at desc);
create index orders_payment_status_created_idx on public.orders (payment_status, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_phone_idx on public.orders (phone);
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
create policy orders_admin_read on public.orders
  for select to authenticated using ((select public.is_admin()));
create policy orders_admin_update on public.orders
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size text not null check (size in ('S', 'M', 'L', 'XL')),
  color text not null default '',
  unit_price numeric(10, 2) not null check (unit_price >= 0),
  quantity int not null check (quantity between 1 and 10),
  line_total numeric(12, 2) not null check (line_total >= 0)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);
alter table public.order_items enable row level security;
revoke all on public.order_items from anon, authenticated;
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
create policy order_items_admin_read on public.order_items
  for select to authenticated using ((select public.is_admin()));

-- ---------------------------------------------------------------------------
-- Pricing helpers & RPCs
-- ---------------------------------------------------------------------------
create or replace function public._coupon_discount(
  p_type text, p_value numeric, p_max numeric, p_subtotal numeric
) returns numeric language sql immutable set search_path = '' as $$
  select least(
    p_subtotal,
    case
      when p_type = 'percent' then
        least(round(p_subtotal * p_value / 100), coalesce(p_max, p_subtotal))
      else p_value
    end
  );
$$;
revoke all on function public._coupon_discount(text, numeric, numeric, numeric) from public, anon, authenticated;
grant execute on function public._coupon_discount(text, numeric, numeric, numeric) to service_role;

-- Read-only quote for the bag / checkout. Server-only (service_role).
create or replace function public.quote_order(p_items jsonb, p_zone text, p_coupon text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_settings public.store_settings%rowtype;
  v_coupon public.coupons%rowtype;
  v_lines jsonb;
  v_subtotal numeric(12, 2) := 0;
  v_discount numeric(12, 2) := 0;
  v_shipping numeric(12, 2);
  v_code text := nullif(upper(btrim(coalesce(p_coupon, ''))), '');
  v_coupon_status text := null;
begin
  select * into v_settings from public.store_settings where id = 1;

  with req as (
    select (e->>'product_id')::uuid as pid, e->>'size' as size, sum((e->>'quantity')::int) as qty
    from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) e
    group by 1, 2
  )
  select
    coalesce(jsonb_agg(jsonb_build_object(
      'product_id', r.pid, 'size', r.size, 'quantity', r.qty,
      'unit_price', p.price, 'available', coalesce(s.stock, 0),
      'ok', p.id is not null and coalesce(s.stock, 0) >= r.qty
    )), '[]'::jsonb),
    coalesce(sum(case when p.id is not null then p.price * r.qty else 0 end), 0)
  into v_lines, v_subtotal
  from req r
  left join public.products p on p.id = r.pid and p.active
  left join public.product_stock s on s.product_id = r.pid and s.size = r.size;

  if v_code is not null then
    select * into v_coupon from public.coupons where code = v_code;
    if not found or not v_coupon.active
      or (v_coupon.starts_at is not null and v_coupon.starts_at > now())
      or (v_coupon.expires_at is not null and v_coupon.expires_at <= now())
      or (v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses) then
      v_coupon_status := 'invalid';
    elsif v_subtotal < v_coupon.min_subtotal then
      v_coupon_status := 'min_not_met';
    else
      v_coupon_status := 'applied';
      v_discount := public._coupon_discount(v_coupon.discount_type, v_coupon.value, v_coupon.max_discount, v_subtotal);
    end if;
  end if;

  v_shipping := case when p_zone = 'outside_dhaka' then v_settings.outside_dhaka_fee else v_settings.inside_dhaka_fee end;
  if v_settings.free_delivery_threshold > 0 and (v_subtotal - v_discount) >= v_settings.free_delivery_threshold then
    v_shipping := 0;
  end if;

  return jsonb_build_object(
    'lines', v_lines,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'shipping_fee', v_shipping,
    'total', v_subtotal - v_discount + v_shipping,
    'free_delivery_threshold', v_settings.free_delivery_threshold,
    'coupon', case when v_code is null then null else jsonb_build_object(
      'code', v_code, 'status', v_coupon_status,
      'min_subtotal', case when v_coupon_status = 'min_not_met' then v_coupon.min_subtotal else null end
    ) end
  );
end;
$$;
revoke all on function public.quote_order(jsonb, text, text) from public, anon, authenticated;
grant execute on function public.quote_order(jsonb, text, text) to service_role;

-- Atomic checkout: recompute prices, lock & decrement per-size stock, redeem coupon,
-- create order + items in one transaction. Server-only (service_role).
create or replace function public.place_order(p jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_settings public.store_settings%rowtype;
  v_method public.payment_methods%rowtype;
  v_coupon public.coupons%rowtype;
  v_existing public.orders%rowtype;
  v_product public.products%rowtype;
  v_line record;
  v_items jsonb := coalesce(p->'items', '[]'::jsonb);
  v_lines jsonb := '[]'::jsonb;
  v_subtotal numeric(12, 2) := 0;
  v_discount numeric(12, 2) := 0;
  v_shipping numeric(12, 2) := 0;
  v_total numeric(12, 2);
  v_order_id uuid := gen_random_uuid();
  v_code text;
  v_key uuid := (p->>'idempotency_key')::uuid;
  v_zone text := p->>'zone';
  v_phone text := btrim(coalesce(p->>'phone', ''));
  v_sender text := nullif(btrim(coalesce(p->>'sender_number', '')), '');
  v_trx text := nullif(upper(btrim(coalesce(p->>'trx_id', ''))), '');
  v_coupon_code text := nullif(upper(btrim(coalesce(p->>'coupon_code', ''))), '');
begin
  if v_key is null then raise exception 'INVALID_REQUEST'; end if;

  select * into v_existing from public.orders where idempotency_key = v_key;
  if found then
    return jsonb_build_object('order_code', v_existing.order_code, 'total', v_existing.total, 'duplicate', true);
  end if;

  if jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then raise exception 'EMPTY_CART'; end if;
  if jsonb_array_length(v_items) > 30 then raise exception 'TOO_MANY_ITEMS'; end if;
  if v_phone !~ '^01[3-9][0-9]{8}$' then raise exception 'INVALID_PHONE'; end if;
  if v_zone is null or v_zone not in ('inside_dhaka', 'outside_dhaka') then raise exception 'INVALID_ZONE'; end if;

  -- Aggregate cap per product+size across all lines (colors included).
  if exists (
    select 1 from jsonb_array_elements(v_items) e
    group by e->>'product_id', e->>'size'
    having sum((e->>'quantity')::int) > 10 or min((e->>'quantity')::int) < 1
  ) then
    raise exception 'INVALID_QUANTITY';
  end if;

  select * into v_settings from public.store_settings where id = 1;

  select * into v_method from public.payment_methods where code = p->>'payment_method' and enabled;
  if not found then raise exception 'PAYMENT_METHOD_UNAVAILABLE'; end if;
  if v_method.requires_trx then
    if v_trx is null or v_trx !~ '^[A-Z0-9]{6,20}$' then raise exception 'INVALID_TRX'; end if;
    if v_sender is not null and v_sender !~ '^01[3-9][0-9]{8}$' then raise exception 'INVALID_SENDER'; end if;
  else
    v_trx := null;
    v_sender := null;
  end if;

  -- Deterministic lock order prevents deadlocks between concurrent checkouts.
  for v_line in
    select (e->>'product_id')::uuid as product_id,
           e->>'size' as size,
           left(btrim(coalesce(e->>'color', '')), 40) as color,
           sum((e->>'quantity')::int) as qty
    from jsonb_array_elements(v_items) e
    group by 1, 2, 3
    order by 1, 2, 3
  loop
    if v_line.size not in ('S', 'M', 'L', 'XL') then raise exception 'INVALID_SIZE'; end if;

    select * into v_product from public.products where id = v_line.product_id and active;
    if not found then raise exception 'PRODUCT_UNAVAILABLE'; end if;

    if jsonb_array_length(v_product.colors) > 0 and not exists (
      select 1 from jsonb_array_elements(v_product.colors) c where c->>'name' = v_line.color
    ) then
      raise exception 'INVALID_COLOR';
    end if;

    update public.product_stock
      set stock = stock - v_line.qty
      where product_id = v_line.product_id and size = v_line.size and stock >= v_line.qty;
    if not found then
      raise exception 'OUT_OF_STOCK:%:%', v_product.name, v_line.size;
    end if;

    v_subtotal := v_subtotal + v_product.price * v_line.qty;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id, 'product_name', v_product.name, 'size', v_line.size,
      'color', v_line.color, 'unit_price', v_product.price, 'quantity', v_line.qty,
      'line_total', v_product.price * v_line.qty
    );
  end loop;

  if v_coupon_code is not null then
    select * into v_coupon from public.coupons where code = v_coupon_code for update;
    if not found or not v_coupon.active
      or (v_coupon.starts_at is not null and v_coupon.starts_at > now())
      or (v_coupon.expires_at is not null and v_coupon.expires_at <= now())
      or (v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses) then
      raise exception 'INVALID_COUPON';
    end if;
    if v_subtotal < v_coupon.min_subtotal then raise exception 'COUPON_MIN_NOT_MET'; end if;
    v_discount := public._coupon_discount(v_coupon.discount_type, v_coupon.value, v_coupon.max_discount, v_subtotal);
    update public.coupons set used_count = used_count + 1 where code = v_coupon_code;
  end if;

  v_shipping := case when v_zone = 'inside_dhaka' then v_settings.inside_dhaka_fee else v_settings.outside_dhaka_fee end;
  if v_settings.free_delivery_threshold > 0 and (v_subtotal - v_discount) >= v_settings.free_delivery_threshold then
    v_shipping := 0;
  end if;
  v_total := v_subtotal - v_discount + v_shipping;

  loop
    v_code := 'SK' || to_char(now() at time zone 'Asia/Dhaka', 'YYMMDD') || '-'
      || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 5));
    exit when not exists (select 1 from public.orders where order_code = v_code);
  end loop;

  insert into public.orders (
    id, order_code, idempotency_key, customer_name, phone, district, thana, address, note, zone,
    payment_method, payment_status, sender_number, trx_id, status, status_history,
    subtotal, discount, shipping_fee, total, coupon_code
  ) values (
    v_order_id, v_code, v_key,
    btrim(coalesce(p->>'customer_name', '')), v_phone,
    btrim(coalesce(p->>'district', '')), btrim(coalesce(p->>'thana', '')),
    btrim(coalesce(p->>'address', '')), btrim(coalesce(p->>'note', '')),
    v_zone, v_method.code,
    case when v_method.code = 'cod' then 'unpaid' else 'pending' end,
    v_sender, v_trx, 'pending',
    jsonb_build_array(jsonb_build_object('status', 'pending', 'at', now())),
    v_subtotal, v_discount, v_shipping, v_total,
    case when v_coupon_code is not null then v_coupon_code else null end
  );

  insert into public.order_items (order_id, product_id, product_name, size, color, unit_price, quantity, line_total)
  select v_order_id, (l->>'product_id')::uuid, l->>'product_name', l->>'size', l->>'color',
         (l->>'unit_price')::numeric, (l->>'quantity')::int, (l->>'line_total')::numeric
  from jsonb_array_elements(v_lines) l;

  return jsonb_build_object('order_code', v_code, 'total', v_total, 'duplicate', false);
end;
$$;
revoke all on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to service_role;

-- Customer lookup by order code + phone. Server-only (service_role).
create or replace function public.track_order(p_code text, p_phone text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order_code', o.order_code, 'status', o.status, 'status_history', o.status_history,
    'payment_method', o.payment_method, 'payment_status', o.payment_status, 'trx_id', o.trx_id,
    'customer_name', o.customer_name, 'phone', o.phone, 'district', o.district, 'thana', o.thana,
    'address', o.address, 'note', o.note, 'zone', o.zone,
    'subtotal', o.subtotal, 'discount', o.discount, 'shipping_fee', o.shipping_fee, 'total', o.total,
    'coupon_code', o.coupon_code, 'courier_name', o.courier_name, 'tracking_id', o.tracking_id,
    'tracking_note', o.tracking_note, 'created_at', o.created_at,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_name', i.product_name, 'size', i.size, 'color', i.color,
        'unit_price', i.unit_price, 'quantity', i.quantity, 'line_total', i.line_total
      ) order by i.product_name)
      from public.order_items i where i.order_id = o.id
    ), '[]'::jsonb)
  )
  from public.orders o
  where o.order_code = upper(btrim(p_code)) and o.phone = btrim(p_phone);
$$;
revoke all on function public.track_order(text, text) from public, anon, authenticated;
grant execute on function public.track_order(text, text) to service_role;

-- Admin: change fulfilment status. Cancelling restores stock and coupon usage.
create or replace function public.admin_set_order_status(p_order_id uuid, p_status text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_status not in ('pending', 'payment_verified', 'packed', 'shipped', 'delivered', 'cancelled') then
    raise exception 'INVALID_STATUS';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;
  if v_order.status = p_status then return; end if;
  if v_order.status = 'cancelled' then raise exception 'ORDER_CANCELLED'; end if;

  if p_status = 'cancelled' then
    update public.product_stock s
      set stock = s.stock + i.qty
      from (
        select product_id, size, sum(quantity) as qty
        from public.order_items
        where order_id = p_order_id and product_id is not null
        group by 1, 2
      ) i
      where s.product_id = i.product_id and s.size = i.size;
    if v_order.coupon_code is not null then
      update public.coupons set used_count = greatest(used_count - 1, 0) where code = v_order.coupon_code;
    end if;
  end if;

  update public.orders
    set status = p_status,
        status_history = status_history || jsonb_build_array(jsonb_build_object('status', p_status, 'at', now()))
    where id = p_order_id;
end;
$$;
revoke all on function public.admin_set_order_status(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_set_order_status(uuid, text) to authenticated;

-- Admin: verify / reject a bKash or Nagad TrxID.
create or replace function public.admin_set_payment_status(p_order_id uuid, p_payment_status text)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  if p_payment_status not in ('unpaid', 'pending', 'verified', 'rejected') then
    raise exception 'INVALID_PAYMENT_STATUS';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'NOT_FOUND'; end if;

  update public.orders set payment_status = p_payment_status where id = p_order_id;

  if p_payment_status = 'verified' and v_order.status = 'pending' then
    update public.orders
      set status = 'payment_verified',
          status_history = status_history || jsonb_build_array(jsonb_build_object('status', 'payment_verified', 'at', now()))
      where id = p_order_id;
  end if;
end;
$$;
revoke all on function public.admin_set_payment_status(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_set_payment_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: public-read bucket, admin-only writes
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('store-assets', 'store-assets', true, 5242880,
        array['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/x-icon', 'image/vnd.microsoft.icon'])
on conflict (id) do nothing;

create policy store_assets_admin_insert on storage.objects
  for insert to authenticated with check (bucket_id = 'store-assets' and (select public.is_admin()));
create policy store_assets_admin_update on storage.objects
  for update to authenticated using (bucket_id = 'store-assets' and (select public.is_admin()))
  with check (bucket_id = 'store-assets' and (select public.is_admin()));
create policy store_assets_admin_delete on storage.objects
  for delete to authenticated using (bucket_id = 'store-assets' and (select public.is_admin()));

commit;
