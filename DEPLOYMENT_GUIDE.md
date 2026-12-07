# CareerNova Production Deployment Guide

**Last reviewed:** 2026-12-05  
**Target:** Next.js 15 App Router on Vercel, Clerk authentication, Supabase Postgres, OpenAI API.

## 1. Current deployment posture

The repository builds as a Next.js app and includes a Vercel-compatible project layout. There is no `vercel.json`, `.vercel` project link, or Git remote in this workspace. A GitHub Actions CI workflow and Node 22 pin are now present, but the connected repository, Vercel project, production branch, domains, env values, and branch protections could not be verified. The Vercel account lookup returned no project named “CareerNova”; confirm the actual Vercel project name before configuring anything.

The app expects these providers at runtime:

- Clerk for identity and protected routes.
- Supabase Postgres for durable user data. Server routes use the Supabase **service role** client.
- OpenAI for career guidance, role fit, application copilot, and resume analysis.

Do not deploy with missing provider keys. The app shows an auth setup notice when Clerk is missing, but Supabase and AI calls fail when invoked without their server secrets.

## 2. Environment variables

Set values in Vercel **Project → Settings → Environment Variables**. Use separate values for Production, Preview, and Development where appropriate. Keep secrets out of Git, build logs, screenshots, support tickets, and `NEXT_PUBLIC_` variables. Redeploy after changing a variable that is read during build or runtime.

| Variable | Required | Visibility | Purpose / notes |
|---|---:|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Public | Clerk publishable key for the production Clerk instance. |
| `CLERK_SECRET_KEY` | Yes | Secret | Clerk server authentication. Never expose to browser code. |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Yes | Public | Set to `/sign-in`. |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Yes | Public | Set to `/sign-up`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Public | Supabase project URL. This is an identifier, not a credential. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Secret | Privileged server-only key; bypasses RLS. Restrict to server runtime and rotate if exposed. |
| `OPENAI_API_KEY` | Yes for AI workflows | Secret | Server-only model API key. Set provider-side spend and usage alerts. |
| `OPENAI_MODEL` | No | Config | Defaults to `gpt-4.1-mini`; set only to a model enabled for the configured key. |
| `CAREERNOVA_ADMIN_USER_IDS` | Yes if admin dashboard is used | Config / restricted | Comma-separated Clerk user IDs allowed to access admin metrics. Keep empty if no admin operator is approved. |
| `NEXT_PUBLIC_APP_URL` | No (currently unused in app code) | Public | `.env.example` includes this, but current source does not read it. Keep it accurate if future URL generation uses it; do not rely on it for canonical redirects today. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | No (currently unused by app runtime) | Public | `.env.example` includes this for the unused browser-client helper. Do not use it as a replacement for service role credentials. |

### Setup sequence

1. Create separate Production and Preview environments in Clerk and Supabase, or deliberately approve sharing non-production data. Never point public Preview deployments at production user data by default.
2. Configure the production app domain and callback/redirect URLs in Clerk. Add the preview hostnames only if preview sign-in is required.
3. Add the environment variables above to the matching Vercel targets. Keep `CAREERNOVA_ADMIN_USER_IDS` empty until the designated operator's Clerk user ID is confirmed.
4. Validate variable **names and target environments** through the Vercel dashboard or `vercel env ls`; do not print or paste decrypted values into logs.
5. For local setup, copy `.env.example` to `.env.local`, fill local-only values, and keep `.env.local` untracked. `.gitignore` already ignores `.env*` while allowing `.env.example`.
6. Ensure every public variable is safe to ship in browser JavaScript. Any name beginning `NEXT_PUBLIC_` is public.

Vercel environment workflow references: [Environment variables](https://vercel.com/docs/environment-variables) and [Deployment environments](https://vercel.com/docs/deployments/environments).

## 3. Production configuration and release flow

The repository now pins Node 22 in `.nvmrc` and `package.json`, runs typecheck/build in `.github/workflows/ci.yml`, and configures baseline response security headers in `next.config.ts`. The resume API and upload copy now cap files at 4 MiB to leave room for multipart overhead under Vercel's default 4.5 MB function request/response payload limit. Verify the final request limit on Preview.

The larger Vercel request body beta is not needed for the current 4 MiB cap. If the product later changes the cap, re-check the current platform limit before raising it.

Source: [Vercel Functions limits](https://vercel.com/docs/functions/limitations).

Recommended release flow:

1. Link the repository to the **confirmed** Vercel project and team. This workspace has no `.git` metadata or remote, so confirm the intended GitHub repository rather than linking by a guessed name.
2. Select the app root as the Vercel project root. Use the framework preset for Next.js and `npm run build` / `npm run start` defaults. Keep the lockfile and install with `npm ci` in CI.
3. Pin the Vercel Node.js runtime to a supported current LTS version and validate the exact version against the Vercel project settings and lockfile. Do not rely on an implicit runtime default.
4. Enable Preview deployments and require review for production branch changes. Protect the production branch in GitHub and require successful build, typecheck, and security checks before merge.
5. Add production secrets only to Production. Keep Preview keys/data isolated. Do not put secrets in GitHub repository variables if Vercel can own the runtime variables; CI deploy credentials belong in protected GitHub Actions secrets.
6. Run the full migration procedure against staging and restore-test before production migration.
7. Deploy a Preview commit, complete the checklist in `LAUNCH_CHECKLIST.md`, then deploy the reviewed commit to Production.
8. Smoke-test sign-in, onboarding, dashboard, job tracking, resume upload at the configured size, AI actions, admin denial for non-admin accounts, and API auth failures.
9. Monitor function logs and provider dashboards during rollout. Keep the previous known-good deployment identified for rollback.

## 4. Rate limiting and abuse controls

No distributed rate limiter was found in the app. This remains a production launch blocker for public AI or upload routes. Do not deploy those routes without a cost/abuse plan. Serverless in-memory counters are not reliable across instances and cold starts.

Before launch, add or configure a shared rate-limit store (for example, a managed Redis/Upstash integration) and enforce limits after authentication using the Clerk user ID, with IP-based fallback for unauthenticated surfaces. Protect especially `/api/coach`, `/api/applications/fit`, `/api/applications/copilot`, `/api/resume`, and write endpoints. Return `429` with a `Retry-After` header. Set provider spending limits/alerts and caps on request size, input length, token output, and execution duration. Tune limits from expected use and provider quotas rather than copying arbitrary values.

Use the Vercel Firewall/WAF for broad IP/automation protection as a second layer; it does not replace per-user application limits or provider budget controls.

## 5. Headers, errors, and monitoring

- Configure HTTPS and the canonical production domain in Vercel; redirect alternate hostnames to one canonical host.
- Add and test security headers (see `SECURITY_REVIEW.md`). Roll out Content Security Policy in report-only mode first because Clerk and Next.js may require explicit script/connect origins and nonces.
- Keep production stack traces and provider/database errors out of API responses. Several handlers currently return caught exception messages; standardize generic client errors and log structured server-side context without resume text, prompts, tokens, auth headers, or personal data.
- Vercel runtime logs exist at the platform layer. A small structured logger now emits request IDs and sanitized error codes from selected API routes, but the repository still has no external error-monitoring SDK or alert configuration. Configure an error tracker and alert on elevated 5xx, 429, timeout, and provider failures. Add deployment/build notifications and database/provider health checks.
- Use a request/correlation ID, route, status, latency, and sanitized error code in logs. Set a retention period and restrict log access.
- Record a baseline for function duration, AI spend per active user, and database errors before inviting users.

## 6. Database migration and recovery

The repository now has a versioned baseline at `supabase/migrations/20261205000000_initial_schema.sql`, copied from the existing `supabase/schema.sql` bootstrap script. The migration has not been executed against staging or production, and Supabase CLI project linking is not configured. Treat it as a candidate baseline until a clean staging apply and existing-database reconciliation are verified.

Before production:

1. Review the new baseline migration and commit it with the deployment code. Preserve a clean staging clone and verify the baseline applies to an empty project. For an existing database, compare schema first and reconcile migration history using the Supabase CLI; do not blindly replay production DDL.
2. Do not blindly re-run the schema against production. Review every `CREATE`, `ALTER`, constraint, index, and extension requirement first; back up before DDL.
3. Apply migrations to a staging project using Supabase CLI linked to the correct project. Review `supabase migration list`/diff and manually inspect generated SQL before production use.
4. Confirm RLS is enabled on every user-data table. Since the app uses a service-role client, RLS does not protect those requests: every server query/mutation must filter by the authenticated `user_id`, and admin routes need explicit allowlist checks.
5. Keep the service role key server-only. Do not add user-facing browser policies unless the app is deliberately migrated to user-scoped Supabase access.
6. Enable and verify automated backups/PITR appropriate to the selected Supabase plan. Perform a restore drill before launch and document the recovery owner and target time/data loss objectives.
7. Apply production migrations in a controlled maintenance window, then smoke-test profile, applications, goals, referrals, reports, and admin analytics.

References: [Supabase CLI migrations](https://supabase.com/docs/guides/cli/local-development#database-migrations) and [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security).

## 7. Rollback and incident procedure

- For a bad application deployment, revert/promote the last known-good production deployment in Vercel and verify the canonical domain. Remember that rollback behavior can affect automatic production assignments; check the platform's current workflow before acting.
- Application rollback does not reverse database changes. Prefer additive, backward-compatible migrations; handle destructive schema changes in a later release after old code is no longer running.
- For exposed credentials, revoke/rotate at the issuing provider, update Vercel values, redeploy, and audit recent provider usage. Never paste secrets into a support ticket.
- For unexpected AI spend, disable or revoke the provider key and pause affected routes while investigating request logs with PII removed.
