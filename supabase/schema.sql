-- FinderLead: run this once in Supabase → SQL Editor.
create table if not exists public.users (
  id uuid primary key,
  name text not null,
  email text not null unique,
  salt text not null,
  hash text not null,
  plan text not null default 'free',
  role text not null default 'user',
  plan_expires_at timestamptz,
  plan_source text,
  scans integer not null default 0,
  billing_subscription_id text,
  billing_portal_url text,
  billing_customer_id text,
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

-- Only the server (service role key) may read or write. No public access.
alter table public.users enable row level security;
alter table public.leads enable row level security;
alter table public.sites enable row level security;
alter table public.gifts enable row level security;

-- Promo codes (free trials).
create table if not exists public.promo_codes (
  code text primary key,                -- stored upper-case, e.g. ULTRA24
  plan text not null,                   -- 'pro' | 'ultra'
  days integer not null,                -- 1 = 24h
  max_uses integer,                     -- null = unlimited
  uses integer not null default 0,
  expires_at timestamptz,               -- null = never
  active boolean not null default true,
  note text not null default '',
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.promo_codes enable row level security;

create table if not exists public.promo_redemptions (
  code text not null references public.promo_codes(code) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  primary key (code, user_id)
);
alter table public.promo_redemptions enable row level security;

-- Redeems a code in one transaction: checks it is active, not expired, not used up and not already
-- used by this person, then records the use. Returns the code row, or raises an error naming the reason.
create or replace function public.redeem_promo(p_code text, p_user uuid)
returns public.promo_codes
language plpgsql
security definer
set search_path = public
as $$
declare c public.promo_codes;
begin
  select * into c from public.promo_codes where code = upper(p_code) for update;
  if not found or not c.active then raise exception 'promo_invalid'; end if;
  if c.expires_at is not null and c.expires_at < now() then raise exception 'promo_expired'; end if;
  if c.max_uses is not null and c.uses >= c.max_uses then raise exception 'promo_used_up'; end if;
  insert into public.promo_redemptions(code, user_id) values (c.code, p_user);
  update public.promo_codes set uses = uses + 1 where code = c.code returning * into c;
  return c;
exception when unique_violation then raise exception 'promo_already_used';
end $$;
revoke all on function public.redeem_promo(text, uuid) from public, anon, authenticated;
grant execute on function public.redeem_promo(text, uuid) to service_role;

-- Make the API see the new tables right away.
notify pgrst, 'reload schema';
