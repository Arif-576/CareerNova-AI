-- Ensure career_memories supports pinned ordering in existing Supabase databases.
alter table if exists public.career_memories
  add column if not exists pinned boolean not null default false;
