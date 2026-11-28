-- Schedule to publish (run once in Supabase SQL Editor)

alter table public.posts
  add column if not exists scheduled_at timestamptz;

-- Expand allowed status values
alter table public.posts drop constraint if exists posts_status_check;
alter table public.posts
  add constraint posts_status_check
  check (status in ('draft', 'scheduled', 'published'));

create index if not exists idx_posts_scheduled_at on public.posts(scheduled_at);
