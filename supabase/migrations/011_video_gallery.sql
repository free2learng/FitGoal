-- Video gallery management: publish/hide, display order and credits for each clip.
-- Safe to run more than once.
alter table public.video_library
  add column if not exists is_published boolean not null default true,
  add column if not exists sort_order integer not null default 100,
  add column if not exists credit_text text,
  add column if not exists source_url text;

create index if not exists video_library_feed_idx on public.video_library (is_published, sort_order);

-- Visitors can only read published clips; admins can still see everything.
drop policy if exists "Anyone can read videos" on public.video_library;
drop policy if exists "Anyone can read published videos" on public.video_library;
create policy "Anyone can read published videos" on public.video_library
  for select using (is_published or public.is_admin());
