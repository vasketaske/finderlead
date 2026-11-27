-- FinderLead update: plans + published sites. Run once in Supabase → SQL Editor (safe to run again).
alter table public.users add column if not exists plan text not null default 'free';

create table if not exists public.sites (
  slug text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  place_id text not null,
  name text not null,
  html text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sites_user_idx on public.sites(user_id);
alter table public.sites enable row level security;

notify pgrst, 'reload schema';
