-- Ensure every column written by PUT /api/profile exists on older/partial schemas.
-- Existing values and column types are preserved; only missing columns are added.

alter table public.profiles
  add column if not exists display_name text not null default '',
  add column if not exists age smallint,
  add column if not exists country text not null default '',
  add column if not exists education text not null default '',
  add column if not exists "current_role" text not null default '',
  add column if not exists experience text not null default '',
  add column if not exists dream_career text not null default '',
  add column if not exists skills jsonb not null default '[]'::jsonb,
  add column if not exists interests jsonb not null default '[]'::jsonb,
  add column if not exists weekly_hours smallint not null default 5,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();
