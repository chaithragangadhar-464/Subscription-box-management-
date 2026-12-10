-- Run this entire script in Supabase Dashboard > SQL Editor.
-- This starter is for a trusted server-side admin dashboard. Do not expose the service-role key in browser code.

create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  price numeric(10,2) not null check (price >= 0),
  billing_cycle text not null default 'monthly' check (billing_cycle in ('weekly','monthly','yearly')),
  image_url text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  product_id uuid not null references public.products(id) on delete restrict,
  delivery_address text default '',
  status text not null default 'active' check (status in ('active','paused','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references public.subscribers(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  amount numeric(10,2) not null check (amount >= 0),
  status text not null default 'pending' check (status in ('paid','pending','failed')),
  payment_reference text default '',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references public.subscribers(id) on delete restrict,
  product_id uuid not null references public.products(id) on delete restrict,
  scheduled_for date not null,
  delivery_address text default '',
  status text not null default 'scheduled' check (status in ('scheduled','in_transit','delivered','delayed')),
  created_at timestamptz not null default now()
);

-- Automatically set paid_at when a payment is marked paid.
create or replace function public.set_payment_paid_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'paid' and (old.status is distinct from new.status) then
    new.paid_at = now();
  end if;
  return new;
end;
$$;

drop trigger if exists payments_paid_at_trigger on public.payments;
create trigger payments_paid_at_trigger
before update on public.payments
for each row execute function public.set_payment_paid_at();

-- Keep browser access closed by default. The Node server uses the service-role key.
alter table public.products enable row level security;
alter table public.subscribers enable row level security;
alter table public.payments enable row level security;
alter table public.deliveries enable row level security;
