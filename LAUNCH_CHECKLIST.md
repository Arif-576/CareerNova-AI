# CareerNova Launch Checklist

Use this as a release gate. Mark an item complete only after checking the production-like configuration or recording evidence in the release ticket.

## Release ownership and repositories

- [ ] Confirm the intended GitHub repository. The local workspace has no Git remote, and the GitHub search found multiple repositories named CareerNova.
- [ ] Confirm the correct Vercel project and team. The connected lookup returned no project named “CareerNova”; verify the actual project name/slug.
- [ ] Confirm the production branch, deployment owner, on-call contact, and rollback owner.
- [ ] Enable protected production branch rules, required CI checks, PR review, and least-privilege GitHub/Vercel permissions.
- [ ] Verify build, typecheck, dependency/security review are required before production deployment.

## Environment and identity

- [ ] Configure Production and Preview environment variables from `DEPLOYMENT_GUIDE.md`; verify names and scopes without printing values.
- [ ] Confirm Clerk production instance keys and production domain/callback URLs; Preview uses a separate instance or an explicitly approved isolated configuration.
- [ ] Confirm Supabase Production URL and server-only `SUPABASE_SERVICE_ROLE_KEY`; never expose the service key as `NEXT_PUBLIC_*`.
- [ ] Confirm OpenAI key is production scoped, model access works, and usage budgets/alerts are enabled.
- [ ] Set and review `CAREERNOVA_ADMIN_USER_IDS`; test an allowed operator and a normal user.
- [ ] Confirm `.env.local`, provider credential files, and `.vercel` environment pulls are ignored and absent from tracked files/build artifacts.
- [ ] Confirm the production app URL/canonical domain. `NEXT_PUBLIC_APP_URL` is currently unused by source code; do not treat it as a security redirect without implementing/validating that use.

## Database and personal data

- [ ] Review `supabase/migrations/20261205000000_initial_schema.sql` and reconcile it with the intended staging/production database.
- [ ] Apply the baseline to a clean staging project; inspect SQL and verify expected tables, indexes, constraints, and RLS. Reconcile migration history safely if the DB already contains this schema.
- [ ] Verify each table has RLS enabled; verify each API query enforces authenticated `user_id` ownership because the server uses a service-role client.
- [ ] Test cross-user read/update/delete attempts for profiles, applications, goals, resumes, interviews, referrals, contacts, offers, reports, and analytics.
- [ ] Enable production backups/PITR at the selected plan level and complete a restore drill.
- [ ] Verify retention/deletion expectations for resumes, interview answers, career memories, and feedback. Confirm provider data handling and privacy language match actual model/data flows.

## Security and abuse protection

- [ ] Inspect configured HTTPS security headers on Production and Preview; verify CSP report-only findings before enforcement.
- [ ] Configure distributed rate limiting for model-backed endpoints, resume uploads, and writes. Verify `429` and `Retry-After` responses.
- [ ] Set AI provider spend caps/alerts and request/token limits; test exhausted quota and upstream timeout handling.
- [ ] Verify the 4 MiB maximum resume upload fits the Vercel request cap with multipart overhead on Preview; do not raise it without separately validating the larger-body platform path.
- [ ] Confirm errors returned to clients do not include SQL/provider stack details. Confirm logs/errors redact tokens, resume text, prompts, and personal information.
- [ ] Review dependency advisories for the committed lockfile and document accepted exceptions.

## Deployment and smoke tests

- [ ] Confirm Vercel framework/root settings and a supported, pinned Node.js LTS runtime.
- [ ] Run `npm ci`, `npm run typecheck`, and `npm run build` on the exact commit being released with the target environment configuration.
- [ ] Deploy the commit to Preview and verify page rendering and responsive/keyboard access.
- [ ] Test sign-up, sign-in, sign-out, protected-route redirect, onboarding save, profile update, and account isolation.
- [ ] Test dashboard, create/update/delete application, role-fit/copilot, goals, daily missions, career analysis, resume upload at max supported size, interview feedback, referral acceptance, and admin denial for non-admin.
- [ ] Test missing provider configuration, malformed inputs, too-large upload, rate-limit exceeded, database unavailable, and AI provider timeout/quota responses.
- [ ] Verify public pages and all protected API routes have expected auth behavior; confirm no internal data is cached publicly.
- [ ] Promote the reviewed Preview commit to Production using the configured CI/deployment process; do not rebuild a different revision after smoke approval.

## Monitoring, rollout, rollback

- [ ] Confirm Vercel build/runtime logs are accessible to the on-call owner.
- [ ] Configure an error-monitoring service and alerts for 5xx, timeout, elevated latency, AI failures/spend, database errors, and rate-limit spikes.
- [ ] Verify alert notifications reach the owner; record first-response and escalation instructions.
- [ ] Record baseline function duration, error rate, AI spend, database health, and request volume.
- [ ] Keep the prior known-good deployment ID/URL and rollback instructions in the release record.
- [ ] Confirm database rollback strategy is documented separately from application rollback; do not assume reverting code undoes schema changes.
- [ ] Monitor logs/provider dashboards closely after release and have a named person able to disable the affected endpoints or rotate credentials.

## Go / no-go decision

**Do not open public access** while any of these remain unresolved: production identity/domain configuration; service-role data ownership verification; AI/API rate limiting and spend caps; resume payload mismatch; production backups and restore plan; safe error handling/monitoring; or unreviewed production migrations.

