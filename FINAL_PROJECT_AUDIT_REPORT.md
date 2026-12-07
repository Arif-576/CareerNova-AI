# CareerNova AI — Final Project Audit Report

**Audit date:** December 5, 2026  
**Scope:** TypeScript, production build, dependency security, route handling, runtime smoke checks, UI code review, API authorization, and database schema review.

## Result

The project typechecks and completes an optimized production build. The final build emitted no warnings. `npm audit` reports **0 vulnerabilities**.

## Findings fixed

1. **TypeScript and syntax errors:** Fixed a dangling conditional JSX expression in the sidebar, malformed Tailwind config syntax, and missing `pdf-parse` declarations. `npm run typecheck` passes.
2. **Dependency vulnerabilities and deprecations:** Updated Clerk and OpenAI SDKs, moved to a patched Zod release, and constrained PostCSS to a patched version. The resulting dependency audit reports no advisories.
3. **Missing Clerk configuration caused public-page 500s:** The app now renders public pages without Clerk credentials, displays an actionable setup screen on sign-in/sign-up routes, redirects protected pages to `/auth-setup`, and returns 503 from protected APIs until authentication is configured. This keeps data routes fail-closed.
4. **Onboarding route was not protected:** Added it to the protected route matcher.
5. **Production-build cache warning:** Disabled the local persistent webpack cache for production builds, removing the large-string serialization warning. This trades some build time for a warning-free build.

## Verification

- `npm run typecheck` — passed.
- `npm run build` — passed; 22 routes generated, no warnings.
- `npm audit --audit-level=low` — passed; 0 vulnerabilities.
- Production HTTP smoke check without Clerk keys:
  - `/`, `/sign-in`, `/sign-up`, `/auth-setup` — HTTP 200.
  - Protected workspace routes, including `/dashboard` and `/onboarding` — HTTP 307 to `/auth-setup`.
  - Protected API routes, including `/api/profile` and `/api/coach` — HTTP 503 until auth is configured.

## Security and database review

- API routes require Clerk identity and scope Supabase reads/writes by the authenticated Clerk user ID.
- Supabase tables enable row-level security without public client policies. The service-role key is used only in server-side code and must remain secret.
- Resume uploads are size-limited and restricted to PDF or plain text. Extracted text is sent to the configured AI provider; the uploaded file itself is not retained.
- Schema includes ownership IDs, field constraints, score bounds, and user/time indexes. Job postings accept only HTTP(S) URLs, and role fit prompts omit age and other unused profile fields. The schema is in [supabase/schema.sql](</D:/Career%20Coach/supabase/schema.sql>).

## External setup still required

This workspace does not contain live Clerk, Supabase, or OpenAI credentials. Apply the SQL schema to the target Supabase project and configure the values in `.env.local` before testing authenticated flows, database operations, or AI calls end to end. Without those credentials, protected routes intentionally remain unavailable; this is not a build failure.

## Build-time tradeoff

The production webpack cache is disabled to eliminate its serialization warning. This can make subsequent production builds slower. Runtime application behavior is unaffected.

## Product improvement follow-up

Added the /applications role pipeline and persisted per-role fit reports; see [PRODUCT_STRATEGY.md](</D:/Career%20Coach/PRODUCT_STRATEGY.md>) for positioning, monetization, differentiation, missing PMF work, and a staged distribution plan. The latest typecheck and production build passed after this addition.
