-- Storage bucket for lost/found item photos.
-- Run alongside 0001_init.sql in the Supabase SQL Editor.

insert into storage.buckets (id, name, public)
values ('item-images', 'item-images', true)
on conflict (id) do nothing;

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
