-- FinderLead: run this once in Supabase → SQL Editor.
create table if not exists public.users (
  id uuid primary key,
  name text not null,
  email text not null unique,
  salt text not null,
  hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  user_id uuid not null references public.users(id) on delete cascade,
  id text not null,
  data jsonb not null,
  status text not null default 'new',
  note text not null default '',
  saved_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Only the server (service role key) may read or write. No public access.
alter table public.users enable row level security;
alter table public.leads enable row level security;

-- Make the API see the new tables right away.
notify pgrst, 'reload schema';
