-- Claim workflow: the missing half of the verification story.
-- Run in the Supabase SQL Editor (safe to re-run).

-- Questions are generated once per found item and reused for every claimant,
-- the way a security desk asks everyone the same questions. Storing them keeps
-- the comparison fair — a fresh LLM call per claimant would ask different
-- things and there'd be nothing to compare answers against.
alter table public.items
  add column if not exists claim_questions jsonb;

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  claimant_id uuid not null references auth.users (id) on delete cascade,
  answers jsonb not null default '[]'::jsonb,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  note text,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  -- One open claim per person per item.
  unique (item_id, claimant_id)
);

create index if not exists claims_item_idx on public.claims (item_id, status);

alter table public.claims enable row level security;

drop policy if exists "claimants see their own claims" on public.claims;
drop policy if exists "finders see claims on their items" on public.claims;
drop policy if exists "users can file their own claims" on public.claims;
drop policy if exists "finders decide claims on their items" on public.claims;

-- A claimant sees only their own claim...
create policy "claimants see their own claims"
  on public.claims for select
  to authenticated
  using (claimant_id = auth.uid());

-- ...and the finder sees every claim filed against an item they reported.
create policy "finders see claims on their items"
  on public.claims for select
  to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id = claims.item_id and items.reporter_id = auth.uid()
    )
  );

-- You may only file a claim as yourself, only on a found item, and never on
-- your own report.
create policy "users can file their own claims"
  on public.claims for insert
  to authenticated
  with check (
    claimant_id = auth.uid()
    and exists (
      select 1 from public.items
      where items.id = claims.item_id
        and items.type = 'found'
        and items.reporter_id <> auth.uid()
    )
  );

-- Only the finder can approve or reject.
create policy "finders decide claims on their items"
  on public.claims for update
  to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id = claims.item_id and items.reporter_id = auth.uid()
    )
  );
