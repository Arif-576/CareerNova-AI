-- Read-only checks for the tables and columns CareerNova uses.
-- Run in Supabase SQL Editor after applying schema.sql (or the migrations).

-- 1) Every application table used by Supabase queries must exist.
with expected(table_name) as (
  values
    ('profiles'),
    ('goals'),
    ('resume_reviews'),
    ('roadmaps'),
    ('interview_sessions'),
    ('career_assessments'),
    ('job_applications'),
    ('job_application_events'),
    ('daily_missions'),
    ('weekly_reports'),
    ('referral_codes'),
    ('referrals'),
    ('career_memories'),
    ('career_contacts'),
    ('contact_interactions'),
    ('offers'),
    ('product_events'),
    ('product_feedback')
)
select
  e.table_name,
  to_regclass('public.' || quote_ident(e.table_name)) is not null as exists
from expected e
order by e.table_name;

-- 2) Columns required by onboarding/profile writes and product event/feedback writes.
with expected(table_name, column_name) as (
  values
    ('profiles', 'user_id'),
    ('profiles', 'display_name'),
    ('profiles', 'age'),
    ('profiles', 'country'),
    ('profiles', 'education'),
    ('profiles', 'current_role'),
    ('profiles', 'experience'),
    ('profiles', 'dream_career'),
    ('profiles', 'skills'),
    ('profiles', 'interests'),
    ('profiles', 'weekly_hours'),
    ('profiles', 'updated_at'),
    ('product_events', 'user_id'),
    ('product_events', 'event_name'),
    ('product_events', 'route'),
    ('product_events', 'feature'),
    ('product_events', 'step'),
    ('product_events', 'created_at'),
    ('product_feedback', 'user_id'),
    ('product_feedback', 'rating'),
    ('product_feedback', 'category'),
    ('product_feedback', 'message'),
    ('product_feedback', 'route'),
    ('product_feedback', 'created_at'),
    ('career_memories', 'pinned')
)
select e.table_name, e.column_name as missing_column
from expected e
left join information_schema.columns c
  on c.table_schema = 'public'
 and c.table_name = e.table_name
 and c.column_name = e.column_name
where c.column_name is null
order by e.table_name, e.column_name;

-- 3) Every application table is expected to have RLS enabled.
with expected(table_name) as (
  values
    ('profiles'), ('goals'), ('resume_reviews'), ('roadmaps'),
    ('interview_sessions'), ('career_assessments'), ('job_applications'),
    ('job_application_events'), ('daily_missions'), ('weekly_reports'),
    ('referral_codes'), ('referrals'), ('career_memories'), ('career_contacts'),
    ('contact_interactions'), ('offers'), ('product_events'), ('product_feedback')
)
select
  e.table_name,
  coalesce(pc.relrowsecurity, false) as rls_enabled
from expected e
left join pg_class pc on pc.oid = to_regclass('public.' || quote_ident(e.table_name))
order by e.table_name;

-- 4) The server key is intended to use Supabase's service_role, which bypasses RLS.
select rolname, rolsuper, rolbypassrls
from pg_roles
where rolname = 'service_role';

-- 5) Confirm the server role can perform the operations used by these routes.
select
  table_name,
  case when to_regclass(format('public.%I', table_name)) is not null then
    has_table_privilege('service_role', format('public.%I', table_name), 'SELECT') else false end as can_select,
  case when to_regclass(format('public.%I', table_name)) is not null then
    has_table_privilege('service_role', format('public.%I', table_name), 'INSERT') else false end as can_insert,
  case when to_regclass(format('public.%I', table_name)) is not null then
    has_table_privilege('service_role', format('public.%I', table_name), 'UPDATE') else false end as can_update,
  case when to_regclass(format('public.%I', table_name)) is not null then
    has_table_privilege('service_role', format('public.%I', table_name), 'DELETE') else false end as can_delete
from (values ('profiles'), ('product_events'), ('product_feedback')) as required(table_name)
order by table_name;
