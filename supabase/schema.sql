-- Ejecuta este script en el SQL Editor de tu proyecto en Supabase (https://supabase.com)

create extension if not exists pgcrypto;

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  service_key text not null,
  service_name text not null,
  package_name text,
  package_price text,
  client_name text not null,
  client_email text not null,
  client_phone text,
  project_details text not null,
  status text not null default 'nueva' check (status in ('nueva', 'en_revision', 'respondida', 'cerrada')),
  notes text default ''
);

create index if not exists quotes_created_at_idx on public.quotes (created_at desc);
create index if not exists quotes_status_idx on public.quotes (status);

-- Bloqueamos acceso público directo; las peticiones pasan por /api/* en Vercel con Service Role Key
alter table public.quotes enable row level security;
