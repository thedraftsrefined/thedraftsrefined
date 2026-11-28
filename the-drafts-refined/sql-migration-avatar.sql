-- Run this once in Supabase SQL Editor if you already ran schema.sql earlier
alter table public.profiles
  add column if not exists avatar_url text;
