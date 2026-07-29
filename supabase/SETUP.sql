-- ============================================================
-- TrackIt Campus — ONE-SHOT DATABASE SETUP
--
-- Paste this whole file into the Supabase SQL Editor and hit Run:
--   https://supabase.com/dashboard/project/pxpnpuadzhfwyhlihuzp/sql/new
--
-- Safe to run more than once (policies are dropped before recreating).
-- This is migrations 0001 + 0002 combined.
-- ============================================================

create extension if not exists vector;

-- ------------------------------------------------------------
-- Tables
-- ------------------------------------------------------------

-- Jina CLIP v2 outputs 1024-dim embeddings by default (Matryoshka, truncatable
-- down to 64 if you need smaller/faster vectors later).
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('lost', 'found')),
  title text not null,
  description text not null,
  category text,
  color text,
  location text,
  item_date date not null default current_date,
  image_url text,
  image_embedding vector(1024),
  text_embedding vector(1024),
  status text not null default 'open' check (status in ('open', 'matched', 'claimed', 'returned', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists items_image_embedding_idx
  on public.items using hnsw (image_embedding vector_cosine_ops);

create index if not exists items_text_embedding_idx
  on public.items using hnsw (text_embedding vector_cosine_ops);

create index if not exists items_type_status_idx on public.items (type, status);

create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  lost_item_id uuid not null references public.items (id) on delete cascade,
  found_item_id uuid not null references public.items (id) on delete cascade,
  similarity_score float not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  created_at timestamptz not null default now(),
  unique (lost_item_id, found_item_id)
);

alter table public.items enable row level security;
alter table public.matches enable row level security;

-- ------------------------------------------------------------
-- Row level security
-- ------------------------------------------------------------

drop policy if exists "items are viewable by authenticated users" on public.items;
drop policy if exists "users can insert their own items" on public.items;
drop policy if exists "users can update their own items" on public.items;
drop policy if exists "users can delete their own items" on public.items;
drop policy if exists "matches are viewable by involved reporters" on public.matches;
drop policy if exists "reporters can record matches for their own items" on public.matches;

-- Anyone signed in can browse open reports (needed for search/matching).
create policy "items are viewable by authenticated users"
  on public.items for select
  to authenticated
  using (true);

create policy "users can insert their own items"
  on public.items for insert
  to authenticated
  with check (auth.uid() = reporter_id);

create policy "users can update their own items"
  on public.items for update
  to authenticated
  using (auth.uid() = reporter_id);

create policy "users can delete their own items"
  on public.items for delete
  to authenticated
  using (auth.uid() = reporter_id);

create policy "matches are viewable by involved reporters"
  on public.matches for select
  to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id in (matches.lost_item_id, matches.found_item_id)
        and items.reporter_id = auth.uid()
    )
  );

-- Matches are written by the app right after a report is filed, on behalf of
-- the reporter. Without this policy RLS silently rejects every insert and no
-- match is ever persisted.
create policy "reporters can record matches for their own items"
  on public.matches for insert
  to authenticated
  with check (
    exists (
      select 1 from public.items
      where items.id in (matches.lost_item_id, matches.found_item_id)
        and items.reporter_id = auth.uid()
    )
  );

-- ------------------------------------------------------------
-- Matching function
-- ------------------------------------------------------------

-- Cross-modal similarity search. Jina CLIP v2 puts image and text embeddings
-- in one space, so a text query can match a photo and vice versa.
--
-- Scores against BOTH embeddings and keeps the stronger: a report with a photo
-- scores on the photo, a text-only report (photo is optional) still scores on
-- its description. Ranking on one column alone would make every photo-less
-- report invisible.
--
-- CRITICAL: raw cosines from the two modalities are NOT comparable. Measured
-- against this model:
--     text vs text    unrelated 0.46   strong 0.84
--     text vs image   unrelated 0.09   strong 0.36
-- So an unrelated text report (0.46) outscores a perfect photo match (0.36).
-- Each modality is therefore rescaled from its own [noise floor, strong match]
-- range onto a shared 0-1 score before comparing. This also makes the "% match"
-- shown in the UI mean something.
--
-- The anchors below come from a small sample — retune them once there is real
-- report data. GREATEST ignores NULLs in Postgres, so a missing embedding
-- simply drops out.
--
-- Note: scoring an expression means the HNSW indexes aren't used here; fine at
-- campus scale (thousands of rows), revisit if the table grows large.
create or replace function public.match_items(
  query_embedding vector(1024),
  match_type text,
  match_threshold float default 0.35,
  match_count int default 10
)
returns table (
  id uuid,
  title text,
  description text,
  location text,
  image_url text,
  similarity float
)
language sql stable
as $$
  with scored as (
    select
      items.id,
      items.title,
      items.description,
      items.location,
      items.image_url,
      greatest(
        case when items.text_embedding is not null then
          ((1 - (items.text_embedding <=> query_embedding)) - 0.45) / (0.90 - 0.45)
        end,
        case when items.image_embedding is not null then
          ((1 - (items.image_embedding <=> query_embedding)) - 0.10) / (0.40 - 0.10)
        end
      ) as similarity
    from public.items
    where items.type = match_type
      and items.status = 'open'
      and (items.image_embedding is not null or items.text_embedding is not null)
  )
  select scored.id, scored.title, scored.description, scored.location,
         scored.image_url,
         least(greatest(scored.similarity, 0), 1) as similarity
  from scored
  where scored.similarity > match_threshold
  order by scored.similarity desc
  limit match_count;
$$;

-- ------------------------------------------------------------
-- Storage bucket for item photos
-- ------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', true)
on conflict (id) do nothing;

drop policy if exists "public read of item images" on storage.objects;
drop policy if exists "authenticated users can upload item images" on storage.objects;
drop policy if exists "users can delete their own item images" on storage.objects;

create policy "public read of item images"
  on storage.objects for select
  to public
  using (bucket_id = 'item-images');

create policy "authenticated users can upload item images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'item-images');

create policy "users can delete their own item images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'item-images' and owner = auth.uid());

-- ------------------------------------------------------------
-- Verify (should return: items, matches, match_items, item-images)
-- ------------------------------------------------------------

select 'table: ' || table_name as created
from information_schema.tables
where table_schema = 'public' and table_name in ('items', 'matches')
union all
select 'function: ' || routine_name
from information_schema.routines
where routine_schema = 'public' and routine_name = 'match_items'
union all
select 'bucket: ' || id from storage.buckets where id = 'item-images';
