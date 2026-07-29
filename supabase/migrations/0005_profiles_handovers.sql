-- Contact details + handover tracking.
-- Run in the Supabase SQL Editor (safe to re-run).

-- ------------------------------------------------------------
-- Profiles
-- ------------------------------------------------------------
-- Phone numbers live here rather than on items, so a number is stored once and
-- never copied into a public row.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "users read their own profile" on public.profiles;
drop policy if exists "users upsert their own profile" on public.profiles;
drop policy if exists "users update their own profile" on public.profiles;

-- Deliberately NO policy that lets one user read another's profile. Contact
-- details are only ever released by the server, after a claim is approved,
-- using the service role. Exposing phone numbers to any signed-in user would
-- turn the item list into a directory.
create policy "users read their own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

create policy "users upsert their own profile"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "users update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid());

-- Keep a profile row in step with every account.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill anyone who signed up before this migration.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- Handovers
-- ------------------------------------------------------------
-- The audit trail. One row per approved claim; both sides confirm the physical
-- handover actually happened, which is what finally marks the item returned.
create table if not exists public.handovers (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid not null unique references public.claims (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  finder_id uuid not null references auth.users (id) on delete cascade,
  claimant_id uuid not null references auth.users (id) on delete cascade,
  finder_confirmed_at timestamptz,
  claimant_confirmed_at timestamptz,
  completed_at timestamptz,
  location text,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists handovers_item_idx on public.handovers (item_id);

alter table public.handovers enable row level security;

drop policy if exists "parties read their handover" on public.handovers;
drop policy if exists "parties update their handover" on public.handovers;

create policy "parties read their handover"
  on public.handovers for select
  to authenticated
  using (finder_id = auth.uid() or claimant_id = auth.uid());

create policy "parties update their handover"
  on public.handovers for update
  to authenticated
  using (finder_id = auth.uid() or claimant_id = auth.uid());

-- Rows are created server-side when a claim is approved, so no INSERT policy
-- is granted to end users.

-- ------------------------------------------------------------
-- Item lifecycle
-- ------------------------------------------------------------
-- open -> claimed (a claim was approved) -> returned (both sides confirmed the
-- handover). Previously approval jumped straight to 'returned', which recorded
-- a return that hadn't physically happened yet.
