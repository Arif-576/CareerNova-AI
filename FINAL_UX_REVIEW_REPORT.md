# CareerNova — Final UX Review Report

**Review date:** 2026-12-05  
**Scope:** Public landing and authentication entry, onboarding, workspace navigation, dashboard, career/job-search tools, networking/offers, analytics, admin, and shared responsive/accessibility styles.

## Executive summary

The application had a coherent visual direction, but several interaction details made it feel more like a dense feature catalogue than a focused career workspace. The largest problems were a duplicated workspace shell on onboarding, a flat 13-item navigation list, very small and low-contrast text, and a dashboard that placed secondary prompts ahead of the user's current job-search actions.

I simplified the navigation hierarchy, separated onboarding from the signed-in shell, made the dashboard lead with today's work, removed redundant dashboard shortcuts, clarified sample marketing data, improved loading and error recovery, and added responsive and keyboard-visible treatments. No major product modules were added.

## Before / after review

| Area | Before | Why it hurt | After |
|---|---|---|---|
| Onboarding shell | Onboarding lived inside the full workspace layout and could inherit the fixed sidebar and its extra navigation. | A first-time user saw workspace chrome before completing setup, competing with the form and taking space on small screens. | A pathname-aware workspace shell renders onboarding as a focused, full-page flow while retaining page analytics. |
| Onboarding effort | The form asked for age, made optional context look like required work, and offered only a generic Continue action. | Age is not needed to start a job search; optional detail can feel like a prerequisite and cause abandonment. | Removed age from the first-run form, marked context fields optional, added “Skip optional details,” and instrumented step completion. |
| Navigation | Thirteen destinations appeared in one flat list. | Users had to scan every tool on every visit; the fixed sidebar could become taller than the viewport. | Six primary destinations remain visible. Secondary career tools sit in an expandable, current-route-aware group. The sidebar scrolls, has a clear close control on mobile, and uses accessible current-page labels. |
| Dashboard priority | Referral prompt, setup checklist, readiness metrics, daily missions, shortcuts, and secondary guidance competed for attention. “Good morning” was shown at every hour. | The main action was not visually dominant; returning users kept seeing setup work and duplicated navigation shortcuts. | Daily missions now lead the working area, the setup checklist disappears after completion, referrals and feedback sit below the main work, redundant quick links are removed, and the greeting is time-neutral. |
| Dashboard loading/error | A generic spinner was followed by implementation-specific Supabase setup advice when the request failed. | Loading gave little indication of layout; backend terminology did not help a user recover. | Added a layout skeleton and a plain-language error with a retry action. |
| Marketing trust | The landing page used invented initials, a named example profile, and precise sample scores without consistently identifying them as illustrative. | Visitors could read mock numbers as customer evidence or actual product results. | Removed the avatar-style social-proof treatment and labeled the snapshot and role match as examples; replaced fictional monthly growth with “illustrative.” The mobile header keeps Sign in visible. |
| Readability | Many workspace labels and descriptions used 7–9px type and pale gray colors. | Dense screens were difficult to scan, especially on mobile and for users with low vision. | Raised minimum workspace text/control sizes, improved muted text contrast, enlarged key headings, and added responsive spacing. |
| Keyboard and motion | Focus visibility and reduced-motion behavior were inconsistent across controls and shared transitions. | Keyboard users could lose their place, and motion could not follow system accessibility preferences. | Added visible focus rings, disabled-state styling, and a reduced-motion override. Added expanded/controls/current-page semantics to navigation controls. |
| Tours and first-run guidance | Dashboard features were available, but the user had to infer the intended first sequence. | New users could see a broad set of modules without knowing what action creates useful progress. | Kept the short three-step tour and the first-week checklist, and moved them into a clearer sequence around the user's current work. |

## Page and component coverage

| Page / component | Review result |
|---|---|
| Landing page | Clear job-search positioning retained; synthetic sample content labeled; mobile Sign in restored. |
| Sign in / sign up / auth setup | Entry and configuration routes compile; workspace-only layout is not applied to the auth setup screen. |
| Onboarding | Removed unnecessary age question, clarified optional fields, added skip affordance, preserved progress and back navigation, and removed the duplicate sidebar shell. |
| Dashboard | Reordered toward daily action, removed duplicate quick links, hid completed setup work, deferred referral/feedback prompts, made greeting time-neutral, added skeleton and retry. |
| Job search and search analytics | Existing role pipeline, explainable scores, saved actions, charts, and empty states retained; global type and responsive improvements apply. |
| Career memory and health | Evidence capture and health breakdown retained; improved text sizing and contrast through shared workspace styles. |
| Interview practice and interview intelligence | Practice and outcome flows retained; headings, inputs, loading feedback, and controls inherit improved sizing and focus states. |
| Network CRM and offers/outcomes | CRM history, referral status, follow-ups, offer terms, and empty states retained; responsive and text contrast improvements apply. |
| Career explorer, roadmap, resume, goals, learning, profile | Existing flows and contextual empty states retained; shared form controls, readable type scale, focus styling, and mobile spacing apply. |
| Referral invite | Existing privacy-focused invite flow retained; no new sharing surface added. |
| Admin dashboard | Aggregate metrics and feedback view retained; typography raised for internal reporting. |
| Shared navigation and shell | Flat nav consolidated; onboarding rendered outside the shell; mobile menu state and close actions labeled. |

## Verification

- `npm run typecheck` — passed.
- `npm run build` — passed; Next.js generated 38 routes with no warnings reported.

## Review limits

This review covered route/component source and responsive/accessibility styling, followed by the production build. I did not verify signed-in screens against a live Clerk and Supabase environment or capture real-device screenshots. Apply the current Supabase schema and use configured credentials for final interactive QA; layout behavior can then be checked against real user data and device viewports.
