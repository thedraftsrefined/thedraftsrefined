-- Allow authenticated users to increment favorites / views / likes on posts
-- Run once in Supabase SQL Editor

create policy "Authenticated users can update engagement counts"
  on public.posts for update
  using (auth.uid() is not null)
  with check (auth.uid() is not null);
