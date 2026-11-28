-- Run once in Supabase SQL Editor
-- Adds draft / published status for posts

alter table public.posts
  add column if not exists status text not null default 'published'
  check (status in ('draft', 'published'));

create index if not exists idx_posts_status on public.posts(status);

-- Existing rows stay published (default)
update public.posts set status = 'published' where status is null;
