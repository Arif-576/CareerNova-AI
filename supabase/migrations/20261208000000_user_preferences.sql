create table if not exists public.user_preferences (
  user_id text primary key,
  preferred_language text not null default 'en',
  privacy_settings jsonb not null default '{"aiTrainingOptOut":true,"publicProfile":false}'::jsonb,
  notification_settings jsonb not null default '{"dailyMentorEmail":true,"followUpReminders":true,"weeklyReport":true}'::jsonb,
  updated_at timestamptz not null default now()
);
