-- Match notification bookkeeping.
-- Run in the Supabase SQL Editor (safe to re-run).

-- Stamped once a match email goes out, so re-running the matcher (or a retry)
-- can never email the same person about the same pair twice.
alter table public.matches
  add column if not exists notified_at timestamptz;

-- The app marks a match as notified from the server after a successful send.
-- The existing UPDATE path is owner-scoped and matches has no UPDATE policy,
-- so grant one narrowly: an involved reporter may stamp their own match rows.
drop policy if exists "involved reporters can update their matches" on public.matches;
create policy "involved reporters can update their matches"
  on public.matches for update
  to authenticated
  using (
    exists (
      select 1 from public.items
      where items.id in (matches.lost_item_id, matches.found_item_id)
        and items.reporter_id = auth.uid()
    )
  );

create index if not exists matches_unnotified_idx
  on public.matches (notified_at)
  where notified_at is null;
