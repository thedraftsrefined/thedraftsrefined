-- =========================================================
-- The Drafts Refined – Database Schema
-- Run this ONCE in Supabase → SQL Editor → New query → Run
-- =========================================================

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  avatar_url text,
  is_creator boolean default false,
  created_at timestamptz default now()
);

-- 2. Posts (poems, notes, thoughts, stories)
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('poem', 'note', 'thought', 'story')),
  title text not null,
  excerpt text,
  body text not null,
  image_url text,
  views integer default 0,
  likes integer default 0,
  favorites integer default 0,
  status text not null default 'published' check (status in ('draft', 'scheduled', 'published')),
  scheduled_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. Comments (public + realtime)
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references public.posts(id) on delete cascade, -- null = general contact comment
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  body text not null,
  created_at timestamptz default now()
);

-- 4. Bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz default now(),
  unique(user_id, post_id)
);

create table if not exists public.user_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz default now(),
  unique(user_id, post_id)
);

-- 5. Reading progress
create table if not exists public.reading_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  progress integer default 0, -- 0-100
  completed boolean default false,
  updated_at timestamptz default now(),
  unique(user_id, post_id)
);

-- =========================================================
-- Indexes
-- =========================================================
create index if not exists idx_posts_type on public.posts(type);
create index if not exists idx_posts_status on public.posts(status);
create index if not exists idx_posts_created on public.posts(created_at desc);
create index if not exists idx_comments_created on public.comments(created_at desc);
create index if not exists idx_bookmarks_user on public.bookmarks(user_id);
create index if not exists idx_progress_user on public.reading_progress(user_id);

-- =========================================================
-- Row Level Security
-- =========================================================
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.bookmarks enable row level security;
alter table public.reading_progress enable row level security;

-- Profiles
create policy "Public profiles are viewable by everyone"
  on public.profiles for select using (true);

create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

-- Posts (everyone can read, only creator can write)
create policy "Anyone can read posts"
  on public.posts for select using (true);

create policy "Creator can insert posts"
  on public.posts for insert
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_creator = true
    )
  );

create policy "Creator can update posts"
  on public.posts for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_creator = true
    )
  );

create policy "Creator can delete posts"
  on public.posts for delete
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_creator = true
    )
  );

-- Comments (anyone can read, logged-in users can insert)
create policy "Anyone can read comments"
  on public.comments for select using (true);

create policy "Authenticated users can insert comments"
  on public.comments for insert
  with check (auth.uid() is not null);

create policy "Users can delete own comments"
  on public.comments for delete
  using (auth.uid() = user_id);

-- Bookmarks
create policy "Users can manage own bookmarks"
  on public.bookmarks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.user_favorites enable row level security;

create policy "Users can manage own favorites"
  on public.user_favorites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Reading progress
create policy "Users can manage own reading progress"
  on public.reading_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =========================================================
-- Auto-create profile when a new user signs up
-- =========================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, is_creator)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    -- Automatically mark the creator email as creator
    (new.email = 'thedraftsrefined@gmail.com')
  );
  return new;
end;
$$;

-- Drop old trigger if it exists, then create
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- =========================================================
-- Enable Realtime for comments (so new comments appear live)
-- =========================================================
-- Note: if this fails with "already member of publication", ignore it
do $$
begin
  alter publication supabase_realtime add table public.comments;
exception
  when others then null;
end $$;

-- =========================================================
-- Done
-- =========================================================


-- =========================================================
-- Contact form messages
-- =========================================================
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text,
  body text not null,
  is_read boolean default false,
  created_at timestamptz default now()
);

alter table public.contact_messages enable row level security;

create policy "Anyone can insert contact messages"
  on public.contact_messages for insert
  with check (true);

create policy "Creator can read contact messages"
  on public.contact_messages for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_creator = true
    )
  );

create policy "Creator can update contact messages"
  on public.contact_messages for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_creator = true
    )
  );

create policy "Creator can delete contact messages"
  on public.contact_messages for delete
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and is_creator = true
    )
  );
