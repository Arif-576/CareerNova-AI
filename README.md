# CareerNova AI

CareerNova AI is a Next.js App Router career guidance platform. It includes a responsive marketing site and authenticated workspace, onboarding/profile management, career analysis and matching, roadmap generation, resume review, interview coaching, goal tracking, and a curated learning library.

## Stack

- Next.js 15, React 19, TypeScript
- Clerk authentication (email/password, email verification, Google provider enabled in Clerk dashboard)
- Supabase Postgres for profile, goals, roadmap, resume, and interview data
- OpenAI chat completions with JSON response mode
- Tailwind CSS utilities with a bespoke responsive CSS design system

## Local setup

1. Install Node.js 20.9+ and npm.
2. Create a Clerk application and enable email/password, email verification, and Google sign-in in its dashboard. Set sign-up redirect to `/onboarding` and sign-in redirect to `/dashboard`.
3. Create a Supabase project. Run `supabase/schema.sql` in its SQL editor. Copy the project URL, anon key, and service role key.
4. Create an OpenAI API key with access to the configured model.
5. Copy `.env.example` to `.env.local` and populate every Clerk, Supabase, and OpenAI value. Keep service role and model keys server-only; never expose them with `NEXT_PUBLIC_`.
6. Run `npm install`, then `npm run dev` and open `http://localhost:3000`.

## Production deployment

Deploy the repository as a Next.js project on Vercel. Add all `.env.example` values to the production environment. Configure Clerk's production domain and redirect URLs. Apply the SQL schema to the production Supabase project, restrict service-role key access to server environment only, and configure the production app URL. Deploy and verify signup, onboarding persistence, profile edits, AI calls, resume upload, application tracking, daily missions, and goal updates before opening access.

## Product routes

- `/` responsive product landing page
- `/sign-up`, `/sign-in` Clerk hosted UI
- `/onboarding` three-step career profile flow
- `/dashboard` career snapshot and weekly action surface
- `/applications` persistent job search pipeline, transparent opportunity scores, and an AI application kit
- `/insights` stage funnel, recurring skill gaps, and 30-day activity
- `/career-os` private career memory and transparent career health score
- `/interview-intelligence` practice trends, real interview stages, and self-reported outcomes
- `/network` relationship CRM, follow-up queue, and referral conversation history
- `/outcomes` offer terms, decision deadlines, and hiring funnel analytics
- `/admin` aggregate PMF dashboard (enabled only for Clerk user IDs listed in `CAREERNOVA_ADMIN_USER_IDS`)
- `/invite/[code]` privacy-safe referral landing page
- `/career` SWOT analysis and career-match generation
- `/roadmap` horizon-based plan generator
- `/resume` PDF/text resume review (5 MB limit; extracted text is sent to the configured model and not retained as a file)
- `/interview` answer feedback and follow-up question
- `/goals` create goals and track progress
- `/learning` learning library
- `/profile` profile editor

## API

- `GET, PUT /api/profile`
- `GET, POST, PATCH, DELETE /api/applications`
- `POST /api/applications/fit` role-specific evidence comparison
- `POST /api/applications/copilot` evidence-grounded application drafts
- `GET /api/missions`, `PATCH /api/missions` personalized daily missions
- `GET /api/weekly-report` persisted weekly progress summary
- `GET /api/insights` job-search analytics and cross-role skill gaps
- `GET, POST /api/career-os` career memory, contacts, interactions, interview outcomes, offers, and health analytics
- `POST /api/product-events` first-party page/feature events and explicit user feedback
- `GET /api/success` private first-week activation checklist and recent-use indicator
- `GET /api/admin/metrics` allowlisted aggregate-only growth metrics
- `GET /api/referrals`, `POST /api/referrals/accept` invite links and attribution
- `POST /api/coach` modes: `analysis`, `matches`, `roadmap`, `interview`, `coach`
- `POST /api/resume` multipart PDF/plain text upload
- `GET, POST, PATCH /api/goals`

All API routes require Clerk authentication. The API scopes Supabase reads/writes by Clerk user ID. Tables have row level security enabled without anon policies; only the server service role can access rows. This project uses Clerk identity, so Supabase Auth is not enabled.

The career health score is a transparent activity and readiness composite, not a hiring-probability estimate. Interview outcomes are user-reported; practice sessions and real interview stages are tracked separately. Apply the current `supabase/schema.sql` to add the Career Operating System tables and interview columns to an existing database.

Set `CAREERNOVA_ADMIN_USER_IDS` to a comma-separated list of Clerk user IDs to enable `/admin`; the dashboard returns aggregate metrics and anonymous feedback comments, never individual member records. Product events store only user ID, event key, feature route, step (for onboarding), and timestamp. DAU/WAU count distinct users with tracked page views in UTC. Retention uses exact day 1/7/30 returns among users first seen by this instrumentation. Activation is the first saved application within seven days of onboarding. Churn bands use time since last event and are prompts for investigation, not predictions. Run `supabase/schema.sql` to add product event and feedback tables.

## Operational notes

- Never commit `.env.local` or service credentials.
- Add provider-side request budgets and abuse monitoring before broad public launch. Resume extraction and model calls have bounded input sizes; tune these limits to your deployment plan.
- Configure Clerk webhook synchronization if you later need an internal user directory or deletion cascade. Current app data is keyed directly by Clerk user ID.
- Dashboard career readiness and skills scores come from the latest saved AI assessment; resume and interview scores use the latest saved review/session. Missing data is shown as not yet assessed. Career path cards use saved match results. Opportunity priority scores weight role-fit evidence, assessment readiness, recent activity, and a recorded next action; they are not hiring predictions.
- Salary estimates from a model are directional only and require local validation; the UX asks the model to state geographic caveats.
