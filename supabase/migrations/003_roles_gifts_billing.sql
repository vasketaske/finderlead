-- FinderLead update: roles (dev/admin), gifted memberships, billing, usage. Run once in Supabase → SQL Editor (safe to run again).
alter table public.users add column if not exists role text not null default 'user';
alter table public.users add column if not exists plan_expires_at timestamptz;
alter table public.users add column if not exists plan_source text;
alter table public.users add column if not exists scans integer not null default 0;
alter table public.users add column if not exists billing_subscription_id text;
alter table public.users add column if not exists billing_portal_url text;

create table if not exists public.gifts (
  id uuid primary key,
  to_user uuid not null references public.users(id) on delete cascade,
  from_user uuid references public.users(id) on delete set null,
  from_name text not null,
  plan text not null,
  days integer,
  message text not null default '',
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
create index if not exists gifts_to_user_idx on public.gifts(to_user);
alter table public.gifts enable row level security;

-- Give the VaskeDev account the Dev role (everything unlocked + admin page).
update public.users set role = 'dev' where name = 'VaskeDev';

notify pgrst, 'reload schema';
