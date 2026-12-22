-- Persist individual CareerNova floating-island roadmap task completions with DB-level duplicate XP protection.
create table if not exists public.roadmap_task_completions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  level smallint not null check (level between 1 and 5),
  task_key text not null check (char_length(task_key) between 2 and 120),
  xp_awarded integer not null default 0 check (xp_awarded between 0 and 500),
  completed_at timestamptz not null default now(),
  unique (user_id, task_key)
);

create index if not exists roadmap_task_completions_user_level_idx
  on public.roadmap_task_completions(user_id, level, completed_at desc);

alter table public.roadmap_task_completions enable row level security;
