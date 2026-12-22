create extension if not exists pgcrypto;
-- Clerk IDs are opaque text. RLS is enabled with no client policies; server API validates Clerk identity and uses service role only server-side.
create table if not exists public.profiles (
 user_id text primary key, display_name text not null, age smallint check(age between 13 and 120), country text not null default '', education text not null default '', "current_role" text not null default '', experience text not null default '', dream_career text not null default '', skills jsonb not null default '[]'::jsonb, interests jsonb not null default '[]'::jsonb, weekly_hours smallint not null default 5 check (weekly_hours between 1 and 60), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
-- Repair databases where profiles existed from an older/partial schema.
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
  add column if not exists avatar_url text not null default '',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();
create table if not exists public.goals (
 id uuid primary key default gen_random_uuid(), user_id text not null, title text not null check(char_length(title) between 2 and 200), category text not null default 'Other' check(category in ('Get a job','Career switch','Promotion','Start a company','Other')), description text not null default '', target_date date, progress smallint not null default 0 check(progress between 0 and 100), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists goals_user_created_idx on public.goals(user_id,created_at desc);
create table if not exists public.resume_reviews (
 id uuid primary key default gen_random_uuid(), user_id text not null, target_role text not null default '', filename text not null, ats_score smallint not null check(ats_score between 0 and 100), readability_score smallint not null check(readability_score between 0 and 100), recruiter_score smallint not null check(recruiter_score between 0 and 100), report jsonb not null, created_at timestamptz not null default now()
);
create index if not exists resume_reviews_user_created_idx on public.resume_reviews(user_id,created_at desc);
create table if not exists public.roadmaps (
 id uuid primary key default gen_random_uuid(), user_id text not null, goal text not null, horizon text not null check(horizon in ('30 days','90 days','6 months','1 year')), roadmap jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists roadmaps_user_created_idx on public.roadmaps(user_id,created_at desc);
create table if not exists public.interview_sessions (
 id uuid primary key default gen_random_uuid(), user_id text not null, role text not null default '', question text not null, answer text not null, evaluation jsonb not null, created_at timestamptz not null default now()
);
create index if not exists interview_sessions_user_created_idx on public.interview_sessions(user_id,created_at desc);
alter table public.profiles enable row level security;
alter table public.goals enable row level security;
alter table public.resume_reviews enable row level security;
alter table public.roadmaps enable row level security;
alter table public.interview_sessions enable row level security;

create table if not exists public.career_assessments (id uuid primary key default gen_random_uuid(), user_id text not null, kind text not null check(kind in ('analysis','matches')), result jsonb not null, created_at timestamptz not null default now());
create index if not exists career_assessments_user_created_idx on public.career_assessments(user_id,created_at desc);
alter table public.career_assessments enable row level security;

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  company text not null check (char_length(company) between 1 and 120),
  role_title text not null check (char_length(role_title) between 1 and 160),
  job_url text not null default '',
  location text not null default '',
  status text not null default 'researching' check (status in ('researching','ready','applied','interview','offer','rejected','withdrawn')),
  job_description text not null default '',
  notes text not null default '',
  next_action text not null default '',
  follow_up_date date,
  fit_report jsonb,
  copilot_drafts jsonb,
  applied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists job_applications_user_status_idx on public.job_applications(user_id,status,updated_at desc);
alter table public.job_applications enable row level security;
alter table public.job_applications add column if not exists copilot_drafts jsonb;

create table if not exists public.job_application_events (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  application_id uuid references public.job_applications(id) on delete set null,
  event_type text not null check (event_type in ('role_added','stage_changed','fit_reviewed','copilot_generated','mission_completed','next_action_changed')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists job_application_events_user_created_idx on public.job_application_events(user_id,created_at desc);
alter table public.job_application_events enable row level security;

create table if not exists public.daily_missions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  mission_date date not null,
  mission_key text not null,
  application_id uuid references public.job_applications(id) on delete set null,
  title text not null,
  rationale text not null,
  action_type text not null,
  action_href text not null default '/applications',
  estimated_minutes smallint not null default 10 check (estimated_minutes between 1 and 180),
  status text not null default 'pending' check (status in ('pending','completed','skipped')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(user_id,mission_date,mission_key)
);
create index if not exists daily_missions_user_date_idx on public.daily_missions(user_id,mission_date desc);
alter table public.daily_missions enable row level security;

create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  week_start date not null,
  report jsonb not null,
  updated_at timestamptz not null default now(),
  unique(user_id,week_start)
);
create index if not exists weekly_reports_user_week_idx on public.weekly_reports(user_id,week_start desc);
alter table public.weekly_reports enable row level security;

create table if not exists public.referral_codes (
  user_id text primary key,
  code text not null unique,
  created_at timestamptz not null default now()
);
alter table public.referral_codes enable row level security;

create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  inviter_user_id text not null,
  invitee_user_id text not null unique,
  code text not null,
  status text not null default 'joined' check (status in ('joined')),
  created_at timestamptz not null default now(),
  check (inviter_user_id <> invitee_user_id)
);
create index if not exists referrals_inviter_created_idx on public.referrals(inviter_user_id,created_at desc);
alter table public.referrals enable row level security;

-- Career operating system: durable, user-owned history across roles, interviews, and relationships.
create table if not exists public.career_memories (
  id uuid primary key default gen_random_uuid(), user_id text not null,
  category text not null check (category in ('achievement','strength','preference','story','constraint','feedback')),
  title text not null check (char_length(title) between 2 and 160), detail text not null check (char_length(detail) between 2 and 4000),
  evidence text not null default '', source text not null default 'user', tags text[] not null default '{}',
  pinned boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.career_memories add column if not exists pinned boolean not null default false;
create index if not exists career_memories_user_updated_idx on public.career_memories(user_id,updated_at desc);
alter table public.career_memories enable row level security;

create table if not exists public.career_contacts (
  id uuid primary key default gen_random_uuid(), user_id text not null,
  full_name text not null check (char_length(full_name) between 1 and 160), company text not null default '', role_title text not null default '',
  email text not null default '', linkedin_url text not null default '', relationship text not null default 'Other',
  referral_status text not null default 'none' check (referral_status in ('none','requested','offered','submitted','declined')),
  notes text not null default '', next_follow_up date, last_contacted_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists career_contacts_user_followup_idx on public.career_contacts(user_id,next_follow_up);
alter table public.career_contacts enable row level security;

create table if not exists public.contact_interactions (
  id uuid primary key default gen_random_uuid(), user_id text not null,
  contact_id uuid not null references public.career_contacts(id) on delete cascade,
  interaction_type text not null check (interaction_type in ('message','meeting','referral','thank_you','follow_up','note')),
  summary text not null check (char_length(summary) between 2 and 2000), occurred_at timestamptz not null default now(), created_at timestamptz not null default now()
);
create index if not exists contact_interactions_user_date_idx on public.contact_interactions(user_id,occurred_at desc);
alter table public.contact_interactions enable row level security;

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(), user_id text not null,
  application_id uuid references public.job_applications(id) on delete set null,
  company text not null check (char_length(company) between 1 and 120), role_title text not null check (char_length(role_title) between 1 and 160),
  status text not null default 'considering' check (status in ('considering','negotiating','accepted','declined','expired')),
  base_salary numeric(12,2), bonus numeric(12,2), currency char(3) not null default 'USD', equity text not null default '', location text not null default '',
  deadline date, decision_date date, notes text not null default '', created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.offers add column if not exists currency char(3) not null default 'USD';
create index if not exists offers_user_status_idx on public.offers(user_id,status,updated_at desc);
alter table public.offers enable row level security;

alter table public.interview_sessions add column if not exists application_id uuid references public.job_applications(id) on delete set null;
alter table public.interview_sessions add column if not exists interview_stage text not null default 'practice';
alter table public.interview_sessions add column if not exists outcome text not null default 'unreported';
alter table public.interview_sessions add column if not exists outcome_notes text not null default '';
alter table public.interview_sessions add column if not exists feedback_used boolean not null default false;
create index if not exists interview_sessions_user_outcome_idx on public.interview_sessions(user_id,created_at desc,outcome);

-- First-party product analytics contain only a user ID, event key, feature route, and timestamp.
create table if not exists public.product_events (
  id uuid primary key default gen_random_uuid(), user_id text not null,
  event_name text not null check(event_name in ('page_view','feature_used','onboarding_step_completed','onboarding_completed','application_created','goal_completed','feedback_submitted')),
  route text not null default '', feature text not null default '', step smallint,
  created_at timestamptz not null default now()
);
create index if not exists product_events_user_created_idx on public.product_events(user_id,created_at desc);
create index if not exists product_events_created_event_idx on public.product_events(created_at,event_name);
alter table public.product_events enable row level security;

create table if not exists public.product_feedback (
  id uuid primary key default gen_random_uuid(), user_id text not null,
  rating smallint not null check(rating between 1 and 5), category text not null check(category in ('onboarding','job_search','interview','networking','other')),
  message text not null default '' check(char_length(message)<=2000), route text not null default '', created_at timestamptz not null default now()
);
create index if not exists product_feedback_created_idx on public.product_feedback(created_at desc);
alter table public.product_feedback enable row level security;

-- Persisted interactive Career Journey Map task completions (unique constraint prevents duplicate XP awards).
create table if not exists public.roadmap_task_completions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  level smallint not null check (level between 1 and 5),
  task_key text not null check (char_length(task_key) between 2 and 120),
  xp_awarded integer not null default 0 check (xp_awarded between 0 and 500),
  completed_at timestamptz not null default now(),
  unique (user_id, task_key)
);
create index if not exists roadmap_task_completions_user_level_idx on public.roadmap_task_completions(user_id,level,completed_at desc);
alter table public.roadmap_task_completions enable row level security;

