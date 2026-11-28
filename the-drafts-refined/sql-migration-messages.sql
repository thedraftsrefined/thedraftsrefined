-- Contact form messages (run once in Supabase SQL Editor)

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

-- Anyone (even logged out) can submit a message
create policy "Anyone can insert contact messages"
  on public.contact_messages for insert
  with check (true);

-- Only creator can read / update / delete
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
