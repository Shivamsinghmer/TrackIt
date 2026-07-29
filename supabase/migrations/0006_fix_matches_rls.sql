-- Fix matches RLS: let any authenticated user see matches (no sensitive data).
-- Also ensures status badge works on the items list page.

-- Matches only contain item IDs + similarity score — no contact info,
-- no private fields. Restricting visibility to reporters was overly
-- cautious and breaks the item detail page for anyone who isn't the
-- original reporter.
drop policy if exists "matches are viewable by involved reporters" on public.matches;
create policy "matches are viewable by authenticated users"
  on public.matches for select
  to authenticated
  using (true);
