# Final Pre-Launch QA Report — CareerNova

**Review date:** 2026-12-05  
**Scope:** First-time user journey, route/page compilation, major workflows, API error/validation behavior, navigation semantics, loading and empty states, keyboard accessibility, production route behavior, and launch-critical reliability. No product features were added.

## Summary

This pass found and fixed several concrete usability and reliability issues: profile load/save failures were silent or unhandled, career record and goal pages lacked dependable retry/loading behavior, interview intelligence rendered duplicate controls, AI results could crash on malformed array fields, and the onboarding tour did not contain keyboard focus. The resume upload limit was also reduced to fit the default Vercel request limit.

The workspace now has Node 22 pinned, a GitHub Actions typecheck/build workflow, baseline HTTP security headers, a first versioned Supabase schema migration, and sanitized request-ID logging on selected sensitive API routes.

## Issues found and fixed

| Area | Issue and user impact | Fix |
|---|---|---|
| Profile page | Initial profile fetch had no loading/retry state; failed saves could leave an unhandled request rejection. Age/hours fields lacked browser validation. | Added loading and retry feedback, request error handling, accessible status/alert messaging, required name/career fields, and numeric ranges. |
| Goal tracker | Initial loading failure looked like an empty account; users could not retry loading. | Added a loading state, explicit alert, retry button, and save state while progress is being updated. |
| Career OS records | Load errors could expose raw service messages and offered no retry. | Added generic load feedback, retry controls, and sanitized request-ID server logging for read/write errors. |
| Interview intelligence | Each interview record rendered duplicate stage and role selectors, making updates confusing and taking extra mobile space. | Removed duplicate controls; retained one stage selector and one role link selector. |
| AI guidance and resume results | Unexpected/missing arrays from generated results could cause `.map` runtime exceptions; invalid numbers could display as `NaN`. | Guarded result collections and normalized displayed scores. |
| Onboarding | Whitespace-only name/career values passed the client gate; first step could advance without a name; errors were not announced to assistive tech. | Trimmed validation, added a first-step name check, cleared stale errors on navigation, and marked errors as alerts. |
| Application tracker | Add-role and detail expansion controls did not expose expanded state to assistive technology. | Added `aria-expanded` and `aria-controls` relationships. |
| Product tour | The modal advertised `aria-modal` but keyboard focus could leave the dialog; Escape did not close it. | Added Escape handling and Tab/Shift+Tab focus containment. |
| Resume upload | The endpoint accepted 5 MB, which could exceed Vercel's default function payload cap after multipart encoding. | Reduced both server acceptance and UI copy to 4 MiB. Vercel documents a 4.5 MB default request/response cap; confirm maximum-size uploads on Preview. |
| API errors/logging | Several API routes returned provider/database error messages directly or had no useful support correlation. | Added a small structured logger with request IDs and safe error code/name fields; sensitive API routes now return generic messages with request IDs. |
| Production setup | No pinned Node runtime, repository CI workflow, baseline response headers, or versioned schema baseline existed. | Added Node 22 pin, GitHub Actions typecheck/build workflow, baseline headers, and `supabase/migrations/20261205000000_initial_schema.sql`. |

## Route and workflow review

The production build compiled all application and API routes. The first-time and primary workflow routes reviewed were:

- Public/account: `/`, `/sign-in`, `/sign-up`, `/auth-setup`, `/invite/[code]`
- Setup and workspace: `/onboarding`, `/dashboard`, `/profile`
- Job search: `/applications`, `/insights`, `/network`, `/outcomes`
- Career tools: `/career`, `/roadmap`, `/resume`, `/interview`, `/interview-intelligence`, `/goals`, `/learning`, `/career-os`
- Admin: `/admin`

The API route manifest compiled profile, dashboard, applications/fit/copilot, career OS, career guidance, resume review, goals, missions, analytics, referrals, product events, weekly reports, success, and admin metrics endpoints. A static internal-link scan found no unresolved page destinations.

## Verification results

- `npm run typecheck` — **passed** after the final UI/accessibility edits. Local Node is v24.19.0; the project now pins Node 22, so verify the added Node 22 GitHub Actions job after connecting the intended repository.
- `npm run build` — **passed on the final run** (Next.js 15.5.29; 38 static pages generated; all dynamic UI/API routes compiled; no warnings reported). One earlier run failed with `Invariant: no direct app page entry found for /_not-found`; the immediate clean rerun passed. Track this if it recurs in GitHub CI.
- Production route smoke on port 3010: public landing, sign-in, sign-up, auth-setup, and invite returned **200**; protected workspace/admin routes returned **307 to `/auth-setup`** with Clerk unconfigured; `/api/profile` returned **503** as expected without Clerk credentials.
- Response headers on the production smoke instance included `X-Frame-Options: DENY` and `X-Content-Type-Options: nosniff`.
- GitHub Actions workflow has been added but could not be run in GitHub because this workspace has no Git remote.

## Remaining checks and release blockers

- **Build:** Final clean production build passes. Watch for recurrence of the earlier transient `/_not-found` invariant in GitHub CI.
- **Authentication and persistence:** Clerk and Supabase credentials are unavailable; sign-in, account isolation, database writes, and RLS/service-role ownership were not exercised end-to-end.
- **AI:** OpenAI credentials are unavailable; provider errors, quotas, model output variation, and cost behavior were not exercised live.
- **Rate limiting:** No distributed limiter is configured. Add a shared user/IP limiter and provider spending caps before public launch; do not use per-instance memory on serverless functions.
- **Database rollout:** The initial migration is a repository artifact only; it has not been applied to staging, reconciled with an existing database, or restore-tested.
- **Monitoring:** Selected routes now log sanitized errors to platform logs, but no external error-monitoring integration or alerts are configured.
- **Visual/mobile:** Responsive CSS was reviewed, but real mobile viewport, screen-reader, and cross-browser interaction checks were not available in this pass.
- **CSP:** Baseline headers are configured; Content Security Policy still needs a Clerk-compatible report-only test and staged enforcement.

## QA disposition

**Not ready for public launch yet.** The clean production build passes, but the earlier transient build error should be watched in CI. Complete staging checks for auth, database ownership, rate limiting/cost caps, resume upload at 4 MiB, monitoring, and mobile/accessibility behavior. The current production readiness score is **50/100**; see [SECURITY_REVIEW.md](SECURITY_REVIEW.md) for the scoring breakdown and deployment gates.
