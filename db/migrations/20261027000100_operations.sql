-- Jagruti Foods — operations layer
--
-- Adds the kitchen capacity model, festival cut-offs, an order event history,
-- and the public order-request inbox. Existing orders, customers and the
-- order-number sequence are left untouched.

-- ---------------------------------------------------------------------------
-- Kitchen capacity
-- ---------------------------------------------------------------------------

alter table public.business_settings
  add column if not exists daily_capacity_kg numeric(10,2) not null default 25;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'business_settings_daily_capacity_check'
  ) then
    alter table public.business_settings
      add constraint business_settings_daily_capacity_check
      check (daily_capacity_kg >= 0);
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Festival cut-offs
--
-- A cut-off says: orders for deliveries inside [delivery_from, delivery_to]
-- must be placed by order_by. The kitchen board and order form surface it.
-- ---------------------------------------------------------------------------

create table if not exists public.festival_cutoffs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  order_by date not null,
  delivery_from date not null,
  delivery_to date not null,
  note text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (delivery_to >= delivery_from)
);

create index if not exists festival_cutoffs_window_idx
  on public.festival_cutoffs (delivery_from, delivery_to);
create index if not exists festival_cutoffs_active_idx
  on public.festival_cutoffs (active);

drop trigger if exists festival_cutoffs_updated_at on public.festival_cutoffs;
create trigger festival_cutoffs_updated_at
  before update on public.festival_cutoffs
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Order events
--
-- Written by the order actions (booked, status changed, payment updated,
-- delivery changed, details edited). Backfilled with the original booking
-- event so every existing order has an honest starting point.
-- ---------------------------------------------------------------------------

create table if not exists public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  event_type text not null check (
    event_type in ('created', 'status', 'payment', 'delivery', 'updated')
  ),
  summary text not null,
  detail text,
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists order_events_order_idx
  on public.order_events (order_id, created_at desc);
create index if not exists order_events_type_idx
  on public.order_events (event_type, created_at desc);

insert into public.order_events (order_id, event_type, summary, created_at)
select o.id, 'created', 'Order booked', o.created_at
from public.orders o
where not exists (
  select 1 from public.order_events e where e.order_id = o.id
);

-- ---------------------------------------------------------------------------
-- Online order requests
--
-- Customers submit a request from the public /request page. Nothing becomes
-- an order until a staff member reviews it. The request keeps its own number
-- so it can be referenced on WhatsApp without touching the order sequence.
-- ---------------------------------------------------------------------------

create sequence if not exists public.order_request_seq;

create or replace function public.next_order_request_number()
returns text
language sql
volatile
set search_path = public
as $$
  select 'RQ-' || to_char(now() at time zone 'Asia/Kolkata', 'YYYYMMDD') || '-' ||
         lpad(nextval('public.order_request_seq')::text, 4, '0');
$$;

create table if not exists public.order_requests (
  id uuid primary key default gen_random_uuid(),
  request_number text not null unique default public.next_order_request_number(),
  customer_name text not null check (length(trim(customer_name)) > 0),
  customer_mobile text not null check (length(trim(customer_mobile)) > 0),
  customer_whatsapp text,
  customer_address text,
  delivery_date date,
  note text,
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  status text not null default 'new' check (
    status in ('new', 'contacted', 'converted', 'dismissed')
  ),
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists order_requests_status_idx
  on public.order_requests (status, created_at desc);
create index if not exists order_requests_mobile_idx
  on public.order_requests (customer_mobile, created_at desc);

drop trigger if exists order_requests_updated_at on public.order_requests;
create trigger order_requests_updated_at
  before update on public.order_requests
  for each row execute function public.set_updated_at();
