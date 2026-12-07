# CareerNova Security Review

**Review date:** 2026-12-05  
**Scope:** Repository configuration and application code in `D:\Career Coach`. This is a launch-readiness code review, not a penetration test or provider-side audit.

## Executive assessment

**Status: Not ready for public production until the high-risk launch blockers below are resolved.** Authentication is implemented with Clerk and all data tables in the bootstrap SQL have RLS enabled. However, application APIs use a privileged Supabase service-role key, so per-user ownership checks in every server query are the effective data boundary. The repository has no distributed rate limiting or external error-monitoring integration. Baseline security headers are configured, but CSP is not. Selected API routes now return generic errors and log sanitized request IDs; remaining handlers need the same consistency. Resume files are capped at 4 MiB to fit below Vercel's default 4.5 MB request cap with multipart overhead.

No live Vercel project named “CareerNova” was returned by the connected Vercel lookup. The local workspace has no Git metadata/remote; the GitHub integration search returns several similarly named repositories, so I did not assume one is this application. A CI workflow was added locally, but its execution and branch protection settings remain unverified.

## Findings

| Severity | Finding | Evidence / impact | Required action |
|---|---|---|---|
| **High** | No application rate limiting on sensitive APIs | No distributed limiter or rate-limit package/config was found. Authenticated users can repeatedly invoke model-backed and write endpoints, risking cost abuse and service degradation. | Add a shared, atomic limiter keyed by authenticated user and IP fallback; cover AI, resume, and mutating endpoints. Add provider budgets/alerts and `429`/`Retry-After`. Do not rely on per-instance memory. |
| **Low** | Resume upload cap needs Preview confirmation | `/api/resume` now caps at 4 MiB under Vercel's default 4.5 MB request cap; multipart overhead and platform behavior still need a staging upload check. | Test a maximum-size file on Preview; keep the cap at 4 MiB unless a larger-body path is explicitly approved and validated. |
| **High** | Service-role key bypasses RLS | `src/lib/supabase-server.ts` uses `SUPABASE_SERVICE_ROLE_KEY`; `supabase/schema.sql` enables RLS but creates no client policies. The privileged key bypasses RLS. | Keep key server-only; review every server route query and prove `user_id` ownership filters on read/update/delete. Add tests for cross-user IDs before launch. Protect admin endpoints with the explicit allowlist. |
| **Medium** | CSP and header behavior need staging validation | `next.config.ts` now sends HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy`. CSP is not configured because Clerk/Next script/connect origins need a staged compatibility pass. | Verify baseline headers in Preview and roll out CSP report-only before enforcing a tested policy. |
| **Medium** | Error handling is not yet consistent across every route | A sanitized request-ID logger and generic client responses are now used in selected routes. Some routes still do not log server failures consistently. | Extend the safe logger to remaining API handlers and verify no route returns database/provider internals. Never log resume contents, prompt text, tokens, cookies, or credentials. |
| **Medium** | No external error-monitoring/alert integration | No Sentry (or equivalent) integration/config was found; current structured logs go to platform runtime logs. | Configure error capture, source maps with access control, 5xx/latency/provider alerts, and a documented on-call owner. Scrub PII and secrets before ingestion. |
| **Medium** | Migration baseline is not staged or reconciled | `supabase/migrations/20261205000000_initial_schema.sql` now tracks the current schema, but it has not been applied to staging or reconciled with any existing database. | Apply to a clean staging project, compare an existing database before marking baseline applied, and restore-test before production DDL. |
| **Low** | Provider/deployment configuration is not verifiable here | No `.vercel` link, Git remote, confirmed production domain, or production env values are available in this workspace. | Confirm the intended GitHub repository and Vercel project, branch rules, environment targets, auth callback hosts, and secret ownership directly in provider consoles. |

## Controls observed

- `src/middleware.ts` protects workspace and `/api/*` routes with Clerk when both Clerk keys exist; API routes also generally perform server-side Clerk auth checks.
- Missing Clerk configuration causes protected pages to redirect to `/auth-setup`, and API requests receive 503 rather than continuing anonymously.
- Admin access is checked against `CAREERNOVA_ADMIN_USER_IDS` in `src/lib/admin-access.ts` and the admin metrics route.
- Every table declared in `supabase/schema.sql` has RLS enabled and no public policies are declared. This is useful defense in depth for non-service-role access, not protection against an unsafe service-role route.
- `.gitignore` ignores `.env*` while permitting `.env.example`.
- Resume route caps uploads at 4 MiB, accepts PDF/text extensions, strips NULs, and truncates extracted text before model submission; confirm the maximum-size request against the deployed platform.

## Production readiness score

**50/100 — staging-ready, not production-ready.** Scoring rubric (0–10 each, equally weighted): deployment/build 7 (Node pin and CI added; provider link not verified), environment 5 (template exists; production values not verifiable), security/auth 6 (Clerk protection and baseline headers; limiter/CSP incomplete), database 5 (RLS and migration baseline exist; no staging apply/restore evidence), observability 2 (platform logs and limited structured errors; no alert integration). Total 25/50 = 50/100. This score is based on repository evidence, not a live penetration test.

## Required security checks before launch

1. Confirm there are no credentials in Git history, build artifacts, browser bundles, client errors, or logs. Rotate any credential that may have been exposed.
2. Review all `src/app/api/**/route.ts` paths for `auth()` and ownership scoping on every read/write; verify cross-account IDs return 404/403 and cannot mutate another user's data.
3. Configure rate limits and cost caps for all model-backed endpoints and upload/write endpoints.
4. Configure and inspect response headers on production and Preview. Test Clerk sign-in, sign-up, OAuth redirects, and static assets with CSP before enforcement.
5. Ensure all 5xx responses are generic. Check error tracker/log redaction with synthetic sensitive values.
6. Run dependency vulnerability review on the exact lockfile and pin/upgrade findings before release; monitor advisories after launch.
7. Confirm Supabase production backups/PITR, database network/security settings, service-role key rotation procedure, and restore drill.
8. Verify Vercel production/preview environment separation, project access controls, deployment protection, production branch restrictions, and rollback owner.

## Sources

- [Vercel Functions limits](https://vercel.com/docs/functions/limitations)
- [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

