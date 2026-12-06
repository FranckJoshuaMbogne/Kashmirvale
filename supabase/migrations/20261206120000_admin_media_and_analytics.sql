-- Admin dashboard: media uploads + first-party page-view analytics.

-- 1) Public "media" bucket for images and hero videos uploaded from the admin portal.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media', 'media', true, 104857600,
  array['image/jpeg','image/png','image/webp','image/avif','image/gif','video/mp4','video/webm']
)
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view media" on storage.objects;
create policy "Public can view media" on storage.objects
  for select using (bucket_id = 'media');

drop policy if exists "Admins upload media" on storage.objects;
create policy "Admins upload media" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin(auth.uid()));

drop policy if exists "Admins update media" on storage.objects;
create policy "Admins update media" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin(auth.uid()));

drop policy if exists "Admins delete media" on storage.objects;
create policy "Admins delete media" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin(auth.uid()));

-- 2) Page views (no personal data: a random per-tab session id, path, referrer host, device class).
create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  path text not null check (char_length(path) <= 300),
  referrer text check (char_length(referrer) <= 300),
  session_id text not null check (char_length(session_id) <= 64),
  device text check (device in ('mobile','tablet','desktop'))
);
create index if not exists page_views_created_at_idx on public.page_views (created_at desc);

alter table public.page_views enable row level security;

drop policy if exists "Anyone can record a page view" on public.page_views;
create policy "Anyone can record a page view" on public.page_views
  for insert to anon, authenticated with check (true);

drop policy if exists "Admins read page views" on public.page_views;
create policy "Admins read page views" on public.page_views
  for select to authenticated using (public.is_admin(auth.uid()));
