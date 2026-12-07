-- Repair/ensure the tables used by profile onboarding and product-event writes.
-- Safe to apply whether the initial schema migration ran or not.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id text primary key,
  display_name text not null,
  age smallint check (age between 13 and 120),
  country text not null default '',
  education text not null default '',
  "current_role" text not null default '',
  experience text not null default '',
  dream_career text not null default '',
  skills jsonb not null default '[]'::jsonb,
  interests jsonb not null default '[]'::jsonb,
  weekly_hours smallint not null default 5 check (weekly_hours between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists "current_role" text not null default '';

create table if not exists public.product_events (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  event_name text not null check (event_name in (
    'page_view', 'feature_used', 'onboarding_step_completed',
    'onboarding_completed', 'application_created', 'goal_completed',
    'feedback_submitted'
  )),
  route text not null default '',
  feature text not null default '',
  step smallint,
  created_at timestamptz not null default now()
);

create table if not exists public.product_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  rating smallint not null check (rating between 1 and 5),
  category text not null check (category in (
    'onboarding', 'job_search', 'interview', 'networking', 'other'
  )),
  message text not null default '' check (char_length(message) <= 2000),
  route text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists product_events_user_created_idx
  on public.product_events(user_id, created_at desc);
create index if not exists product_events_created_event_idx
  on public.product_events(created_at, event_name);
create index if not exists product_feedback_created_idx
  on public.product_feedback(created_at desc);

alter table public.profiles enable row level security;
alter table public.product_events enable row level security;
alter table public.product_feedback enable row level security;
