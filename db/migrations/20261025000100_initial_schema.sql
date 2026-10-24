-- Jagruti Foods — private order management
-- Neon Postgres schema, triggers, functions and reporting views.
--
-- Neon Auth must be enabled on the branch before this migration so profiles
-- and order authors can reference neon_auth."user". The foreign keys are added
-- conditionally so the migration also works against a plain Postgres instance
-- used for validation.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

do $$ begin
  create type public.app_role as enum ('admin', 'staff');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum (
    'pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('unpaid', 'partially_paid', 'paid');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Staff allowlist
--
-- A Neon Auth account is only a login. Workspace access comes from a row in
-- this table. Accounts created by a self-service signup therefore have no
-- profile and cannot read or write any business data.
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  full_name text not null default 'Staff',
  role public.app_role not null default 'staff',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role);
create index profiles_user_idx on public.profiles (user_id);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- The workspace must always retain at least one admin. The UI checks this too,
-- but the database enforces it for direct SQL access and account deletion.
create or replace function public.protect_last_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role = 'admin'
     and (tg_op = 'DELETE' or new.role <> 'admin')
     and not exists (
       select 1 from public.profiles
       where role = 'admin' and id <> old.id
     ) then
    raise exception 'At least one admin must remain.' using errcode = '22023';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_last_admin
  before update or delete on public.profiles
  for each row execute function public.protect_last_admin();

-- ---------------------------------------------------------------------------
-- Business settings (single row)
-- ---------------------------------------------------------------------------

create table public.business_settings (
  id smallint primary key default 1 check (id = 1),
  business_name text not null default 'Jagruti Foods',
  tagline text not null default 'Fresh & Pure · Homemade Taste',
  mobile text not null default '9860224208',
  whatsapp text not null default '7391875898',
  address text not null default 'Sai Vishal Co. Soc., Room No. 03, Kattrap Vidyalaya Javal, Kattrap Village, Badlapur (E)',
  logo_url text,
  receipt_note text not null default 'Thank you for choosing Jagruti Foods. Homemade with love, made fresh for your celebration.',
  receipt_terms text not null default 'Please store in an airtight container. Best enjoyed fresh.',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.business_settings (id)
values (1)
on conflict (id) do nothing;

create trigger business_settings_updated_at
  before update on public.business_settings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price_per_kg numeric(12,2) not null check (price_per_kg >= 0),
  description text,
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index products_name_unique_idx on public.products (lower(trim(name)));
create index products_active_idx on public.products (active);

create trigger products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Customers (business records, never application users)
-- ---------------------------------------------------------------------------

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  mobile text not null check (length(trim(mobile)) > 0),
  whatsapp text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index customers_mobile_unique_idx on public.customers (mobile);
create index customers_name_idx on public.customers (lower(name));
create index customers_created_at_idx on public.customers (created_at desc);

create trigger customers_updated_at
  before update on public.customers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------

create sequence if not exists public.order_number_seq;

create or replace function public.next_order_number()
returns text
language sql
volatile
set search_path = public
as $$
  select 'JF-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYYMMDD') || '-' ||
         lpad(nextval('public.order_number_seq')::text, 4, '0');
$$;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default public.next_order_number(),
  customer_id uuid not null references public.customers(id) on delete restrict,
  order_date date not null default current_date,
  delivery_date date not null,
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  discount numeric(12,2) not null default 0 check (discount >= 0),
  total numeric(12,2) not null default 0 check (total >= 0),
  paid_amount numeric(12,2) not null default 0 check (paid_amount >= 0),
  remaining_amount numeric(12,2) not null default 0 check (remaining_amount >= 0),
  prepared_by text,
  notes text,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_customer_idx on public.orders (customer_id);
create index orders_order_date_idx on public.orders (order_date desc);
create index orders_delivery_date_idx on public.orders (delivery_date);
create index orders_status_idx on public.orders (status);
create index orders_payment_status_idx on public.orders (payment_status);
create index orders_created_by_idx on public.orders (created_by);
create index orders_prepared_by_idx on public.orders (lower(prepared_by));

create or replace function public.prepare_order()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  computed_total numeric(12,2);
begin
  new.subtotal := round(greatest(coalesce(new.subtotal, 0), 0), 2);
  new.discount := round(coalesce(new.discount, 0), 2);
  new.paid_amount := round(coalesce(new.paid_amount, 0), 2);

  if new.discount < 0 then
    raise exception 'Discount cannot be negative.' using errcode = '22023';
  end if;

  if new.discount > new.subtotal then
    raise exception 'Discount cannot be greater than the subtotal.' using errcode = '22023';
  end if;

  computed_total := round(new.subtotal - new.discount, 2);

  if new.paid_amount < 0 then
    raise exception 'Paid amount cannot be negative.' using errcode = '22023';
  end if;

  if new.paid_amount > computed_total then
    raise exception 'Paid amount cannot exceed the order total.' using errcode = '22023';
  end if;

  new.total := computed_total;
  new.remaining_amount := round(computed_total - new.paid_amount, 2);

  if computed_total <= 0 then
    new.payment_status := 'paid';
  elsif new.paid_amount <= 0 then
    new.payment_status := 'unpaid';
  elsif new.paid_amount >= computed_total then
    new.payment_status := 'paid';
  else
    new.payment_status := 'partially_paid';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger orders_prepare
  before insert or update on public.orders
  for each row execute function public.prepare_order();

-- ---------------------------------------------------------------------------
-- Order items (price and name snapshots are frozen after insert)
-- ---------------------------------------------------------------------------

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name text not null,
  quantity_kg numeric(10,3) not null check (quantity_kg > 0),
  price_per_kg numeric(12,2) not null check (price_per_kg >= 0),
  total_amount numeric(12,2) generated always as
    (round(quantity_kg * price_per_kg, 2)) stored,
  created_at timestamptz not null default now(),
  unique (order_id, product_id)
);

create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create or replace function public.set_order_item_snapshot()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  snapshot record;
begin
  select name, price_per_kg into snapshot
  from public.products
  where id = new.product_id;

  if not found then
    raise exception 'Product not found.' using errcode = '23503';
  end if;

  new.product_name := snapshot.name;
  new.price_per_kg := snapshot.price_per_kg;
  return new;
end;
$$;

create trigger order_items_snapshot
  before insert on public.order_items
  for each row execute function public.set_order_item_snapshot();

create or replace function public.protect_order_item_snapshot()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.order_id is distinct from old.order_id
     or new.product_id is distinct from old.product_id
     or new.product_name is distinct from old.product_name
     or new.price_per_kg is distinct from old.price_per_kg then
    raise exception 'Product, price and product name on a saved order item cannot be changed. Remove the item and add it again if needed.'
      using errcode = '22023';
  end if;
  return new;
end;
$$;

create trigger order_items_freeze_snapshot
  before update on public.order_items
  for each row execute function public.protect_order_item_snapshot();

create or replace function public.sync_order_subtotal()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_order uuid;
begin
  target_order := coalesce(new.order_id, old.order_id);

  update public.orders
  set subtotal = coalesce((
    select sum(total_amount) from public.order_items where order_id = target_order
  ), 0)
  where id = target_order;

  return null;
end;
$$;

create trigger order_items_sync_subtotal
  after insert or update or delete on public.order_items
  for each row execute function public.sync_order_subtotal();

-- ---------------------------------------------------------------------------
-- Atomic save order function
--
-- Neon's direct SQL connection has no auth.uid(), so the caller passes the
-- authenticated user id explicitly. The function verifies that the actor is
-- on the staff allowlist before touching any data.
-- ---------------------------------------------------------------------------

create or replace function public.save_order(
  p_actor_id uuid,
  p_order_id uuid,
  p_customer_id uuid,
  p_customer jsonb,
  p_order jsonb,
  p_items jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := p_actor_id;
  v_customer_id uuid;
  v_order_id uuid;
  v_order_date date;
  v_delivery_date date;
  v_status public.order_status;
  v_prepared_by text;
  v_notes text;
  v_discount numeric := 0;
  v_paid numeric := 0;
  v_subtotal numeric := 0;
  v_item jsonb;
  v_product_id uuid;
  v_quantity numeric;
  v_product record;
  v_existing public.order_items%rowtype;
  v_seen uuid[] := '{}';
begin
  if v_user is null or not exists (
    select 1 from public.profiles where user_id = v_user
  ) then
    raise exception 'You must be signed in to save an order.' using errcode = '42501';
  end if;

  if p_customer is null or jsonb_typeof(p_customer) <> 'object' then
    raise exception 'Customer details are required.' using errcode = '22023';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one product to the order.' using errcode = '22023';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'An order cannot contain more than 50 items.' using errcode = '22023';
  end if;

  if nullif(trim(p_customer->>'name'), '') is null then
    raise exception 'Customer name is required.' using errcode = '22023';
  end if;

  if nullif(trim(p_customer->>'mobile'), '') is null then
    raise exception 'Customer mobile number is required.' using errcode = '22023';
  end if;

  v_order_date := coalesce(nullif(p_order->>'order_date', '')::date, current_date);
  v_delivery_date := nullif(p_order->>'delivery_date', '')::date;
  if v_delivery_date is null then
    raise exception 'Delivery date is required.' using errcode = '22023';
  end if;

  v_status := coalesce(nullif(p_order->>'status', ''), 'pending')::public.order_status;
  v_prepared_by := nullif(trim(p_order->>'prepared_by'), '');
  v_notes := nullif(trim(p_order->>'notes'), '');
  v_discount := round(coalesce((p_order->>'discount')::numeric, 0), 2);
  v_paid := round(coalesce((p_order->>'paid_amount')::numeric, 0), 2);

  if v_discount < 0 then
    raise exception 'Discount cannot be negative.' using errcode = '22023';
  end if;

  if v_paid < 0 then
    raise exception 'Paid amount cannot be negative.' using errcode = '22023';
  end if;

  -- Resolve the customer record.
  if p_customer_id is not null then
    select id into v_customer_id
    from public.customers
    where id = p_customer_id;

    if v_customer_id is null then
      raise exception 'Customer not found.' using errcode = 'P0002';
    end if;

    update public.customers
    set
      name = trim(p_customer->>'name'),
      mobile = trim(p_customer->>'mobile'),
      whatsapp = nullif(trim(p_customer->>'whatsapp'), ''),
      address = nullif(trim(p_customer->>'address'), ''),
      notes = nullif(trim(p_customer->>'notes'), '')
    where id = v_customer_id;
  else
    insert into public.customers (name, mobile, whatsapp, address, notes)
    values (
      trim(p_customer->>'name'),
      trim(p_customer->>'mobile'),
      nullif(trim(p_customer->>'whatsapp'), ''),
      nullif(trim(p_customer->>'address'), ''),
      nullif(trim(p_customer->>'notes'), '')
    )
    returning id into v_customer_id;
  end if;

  if p_order_id is null then
    insert into public.orders (
      customer_id, order_date, delivery_date, status, subtotal,
      discount, paid_amount, prepared_by, notes, created_by
    )
    values (
      v_customer_id, v_order_date, v_delivery_date, v_status, 0,
      0, 0, v_prepared_by, v_notes, v_user
    )
    returning id into v_order_id;
  else
    select id into v_order_id
    from public.orders
    where id = p_order_id
    for update;

    if v_order_id is null then
      raise exception 'Order not found.' using errcode = 'P0002';
    end if;

    update public.orders
    set
      customer_id = v_customer_id,
      order_date = v_order_date,
      delivery_date = v_delivery_date,
      status = v_status,
      subtotal = v_subtotal,
      discount = 0,
      paid_amount = 0,
      prepared_by = v_prepared_by,
      notes = v_notes
    where id = v_order_id;
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'Invalid order item.' using errcode = '22023';
    end if;

    v_product_id := nullif(v_item->>'product_id', '')::uuid;
    if v_product_id is null then
      raise exception 'A product is required for every order item.' using errcode = '22023';
    end if;

    if v_product_id = any(v_seen) then
      raise exception 'The same product cannot appear twice in one order.' using errcode = '22023';
    end if;

    v_quantity := round(coalesce((v_item->>'quantity_kg')::numeric, 0), 3);
    if v_quantity <= 0 then
      raise exception 'Quantity must be greater than zero.' using errcode = '22023';
    end if;

    if v_quantity > 10000 then
      raise exception 'Quantity is too large.' using errcode = '22023';
    end if;

    v_seen := array_append(v_seen, v_product_id);

    if p_order_id is not null then
      select * into v_existing
      from public.order_items
      where order_id = v_order_id and product_id = v_product_id;

      if found then
        update public.order_items
        set quantity_kg = v_quantity
        where id = v_existing.id;
        continue;
      end if;
    end if;

    select id, name, price_per_kg, active into v_product
    from public.products
    where id = v_product_id;

    if not found then
      raise exception 'Product not found.' using errcode = 'P0002';
    end if;

    if not v_product.active then
      raise exception 'Product "%" is inactive and cannot be added to an order.', v_product.name
        using errcode = '22023';
    end if;

    insert into public.order_items (order_id, product_id, product_name, quantity_kg, price_per_kg)
    values (v_order_id, v_product_id, v_product.name, v_quantity, v_product.price_per_kg);
  end loop;

  if p_order_id is not null then
    delete from public.order_items
    where order_id = v_order_id
      and not (product_id = any(v_seen));
  end if;

  select coalesce(sum(total_amount), 0) into v_subtotal
  from public.order_items
  where order_id = v_order_id;

  if v_discount > v_subtotal then
    raise exception 'Discount cannot be greater than the subtotal.' using errcode = '22023';
  end if;

  if v_paid > (v_subtotal - v_discount) then
    raise exception 'Paid amount cannot exceed the order total.' using errcode = '22023';
  end if;

  update public.orders
  set
    subtotal = v_subtotal,
    discount = v_discount,
    paid_amount = v_paid
  where id = v_order_id;

  return v_order_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reporting functions
-- ---------------------------------------------------------------------------

create or replace function public.get_dashboard_metrics(
  p_from date default null,
  p_to date default null
)
returns table (
  total_orders bigint,
  orders_today bigint,
  pending_orders bigint,
  confirmed_orders bigint,
  preparing_orders bigint,
  ready_orders bigint,
  delivered_orders bigint,
  cancelled_orders bigint,
  total_kg numeric,
  total_order_value numeric,
  total_paid numeric,
  total_remaining numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  with filtered as (
    select *
    from public.orders o
    where (p_from is null or o.order_date >= p_from)
      and (p_to is null or o.order_date <= p_to)
  ),
  active_orders as (
    select * from filtered where status <> 'cancelled'
  )
  select
    (select count(*) from filtered)::bigint,
    (select count(*) from public.orders where order_date = (now() at time zone 'Asia/Kolkata')::date)::bigint,
    (select count(*) from filtered where status = 'pending')::bigint,
    (select count(*) from filtered where status = 'confirmed')::bigint,
    (select count(*) from filtered where status = 'preparing')::bigint,
    (select count(*) from filtered where status = 'ready')::bigint,
    (select count(*) from filtered where status = 'delivered')::bigint,
    (select count(*) from filtered where status = 'cancelled')::bigint,
    coalesce((
      select round(sum(oi.quantity_kg), 3)
      from public.order_items oi
      join active_orders a on a.id = oi.order_id
    ), 0)::numeric,
    coalesce((select round(sum(total), 2) from active_orders), 0)::numeric,
    coalesce((select round(sum(paid_amount), 2) from active_orders), 0)::numeric,
    coalesce((select round(sum(remaining_amount), 2) from active_orders), 0)::numeric;
$$;

create or replace function public.get_product_report(
  p_from date default null,
  p_to date default null
)
returns table (
  product_id uuid,
  product_name text,
  image_url text,
  active boolean,
  order_count bigint,
  total_kg numeric,
  total_sales numeric,
  pending_kg numeric,
  confirmed_kg numeric,
  preparing_kg numeric,
  ready_kg numeric,
  delivered_kg numeric,
  cancelled_kg numeric
)
language sql
stable
security invoker
set search_path = public
as $$
  with filtered as (
    select o.id, o.status
    from public.orders o
    where (p_from is null or o.order_date >= p_from)
      and (p_to is null or o.order_date <= p_to)
  ),
  item_totals as (
    select
      oi.product_id,
      count(distinct oi.order_id) filter (where f.status <> 'cancelled')::bigint as order_count,
      coalesce(round(sum(oi.quantity_kg) filter (where f.status <> 'cancelled'), 3), 0) as total_kg,
      coalesce(round(sum(oi.total_amount) filter (where f.status <> 'cancelled'), 2), 0) as total_sales,
      coalesce(round(sum(oi.quantity_kg) filter (where f.status = 'pending'), 3), 0) as pending_kg,
      coalesce(round(sum(oi.quantity_kg) filter (where f.status = 'confirmed'), 3), 0) as confirmed_kg,
      coalesce(round(sum(oi.quantity_kg) filter (where f.status = 'preparing'), 3), 0) as preparing_kg,
      coalesce(round(sum(oi.quantity_kg) filter (where f.status = 'ready'), 3), 0) as ready_kg,
      coalesce(round(sum(oi.quantity_kg) filter (where f.status = 'delivered'), 3), 0) as delivered_kg,
      coalesce(round(sum(oi.quantity_kg) filter (where f.status = 'cancelled'), 3), 0) as cancelled_kg
    from public.order_items oi
    join filtered f on f.id = oi.order_id
    group by oi.product_id
  )
  select
    p.id,
    p.name,
    p.image_url,
    p.active,
    coalesce(t.order_count, 0)::bigint,
    coalesce(t.total_kg, 0)::numeric,
    coalesce(t.total_sales, 0)::numeric,
    coalesce(t.pending_kg, 0)::numeric,
    coalesce(t.confirmed_kg, 0)::numeric,
    coalesce(t.preparing_kg, 0)::numeric,
    coalesce(t.ready_kg, 0)::numeric,
    coalesce(t.delivered_kg, 0)::numeric,
    coalesce(t.cancelled_kg, 0)::numeric
  from public.products p
  left join item_totals t on t.product_id = p.id
  order by p.active desc, p.name asc;
$$;

-- ---------------------------------------------------------------------------
-- Read models for lists
-- ---------------------------------------------------------------------------

create or replace view public.order_list_view
with (security_invoker = true)
as
select
  o.id,
  o.order_number,
  o.order_date,
  o.delivery_date,
  o.status,
  o.payment_status,
  o.subtotal::float8 as subtotal,
  o.discount::float8 as discount,
  o.total::float8 as total,
  o.paid_amount::float8 as paid_amount,
  o.remaining_amount::float8 as remaining_amount,
  o.prepared_by,
  o.notes,
  o.created_at,
  o.updated_at,
  o.customer_id,
  c.name as customer_name,
  c.mobile as customer_mobile,
  c.whatsapp as customer_whatsapp,
  c.address as customer_address,
  coalesce(round(sum(oi.quantity_kg), 3), 0)::float8 as total_kg,
  count(oi.id)::int as item_count,
  coalesce(array_agg(distinct oi.product_id) filter (where oi.product_id is not null), '{}') as product_ids,
  coalesce(string_agg(oi.product_name, ', ' order by oi.created_at, oi.product_name), '') as product_names,
  coalesce(
    jsonb_agg(
      jsonb_build_object(
        'product_name', oi.product_name,
        'quantity_kg', oi.quantity_kg,
        'price_per_kg', oi.price_per_kg,
        'total_amount', oi.total_amount
      )
      order by oi.created_at, oi.product_name
    ) filter (where oi.id is not null),
    '[]'::jsonb
  ) as items
from public.orders o
join public.customers c on c.id = o.customer_id
left join public.order_items oi on oi.order_id = o.id
group by o.id, c.id;

create or replace view public.customer_stats_view
with (security_invoker = true)
as
select
  c.id,
  c.name,
  c.mobile,
  c.whatsapp,
  c.address,
  c.notes,
  c.created_at,
  c.updated_at,
  coalesce(o.total_orders, 0)::int as total_orders,
  coalesce(o.active_orders, 0)::int as active_orders,
  coalesce(o.delivered_orders, 0)::int as delivered_orders,
  coalesce(o.cancelled_orders, 0)::int as cancelled_orders,
  o.last_order_date,
  coalesce(k.total_kg, 0)::float8 as total_kg,
  coalesce(o.total_spent, 0)::float8 as total_spent,
  coalesce(o.total_paid, 0)::float8 as total_paid,
  coalesce(o.total_remaining, 0)::float8 as total_remaining
from public.customers c
left join (
  select
    customer_id,
    count(*) as total_orders,
    count(*) filter (where status in ('pending', 'confirmed', 'preparing', 'ready')) as active_orders,
    count(*) filter (where status = 'delivered') as delivered_orders,
    count(*) filter (where status = 'cancelled') as cancelled_orders,
    max(order_date) as last_order_date,
    coalesce(round(sum(total) filter (where status <> 'cancelled'), 2), 0) as total_spent,
    coalesce(round(sum(paid_amount) filter (where status <> 'cancelled'), 2), 0) as total_paid,
    coalesce(round(sum(remaining_amount) filter (where status <> 'cancelled'), 2), 0) as total_remaining
  from public.orders
  group by customer_id
) o on o.customer_id = c.id
left join (
  select o.customer_id, round(sum(oi.quantity_kg), 3) as total_kg
  from public.orders o
  join public.order_items oi on oi.order_id = o.id
  where o.status <> 'cancelled'
  group by o.customer_id
) k on k.customer_id = c.id;

-- ---------------------------------------------------------------------------
-- Neon Auth links
--
-- Added only when the branch has Managed Better Auth enabled. Order authors
-- and staff profiles go away with the auth user; order history does not.
-- ---------------------------------------------------------------------------

do $$
begin
  if to_regclass('neon_auth."user"') is not null then
    if not exists (
      select 1 from pg_constraint where conname = 'profiles_user_id_fkey'
    ) then
      alter table public.profiles
        add constraint profiles_user_id_fkey
        foreign key (user_id) references neon_auth."user"(id) on delete cascade;
    end if;

    if not exists (
      select 1 from pg_constraint where conname = 'orders_created_by_fkey'
    ) then
      alter table public.orders
        add constraint orders_created_by_fkey
        foreign key (created_by) references neon_auth."user"(id) on delete set null;
    end if;
  end if;
end $$;
