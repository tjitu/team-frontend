# TEAM FRONTEND REPOSITORY MAP

> Quick reference for LLM agents. Consult before reading Team Frontend components. This file is mutable — update it when adding routes, components, or design patterns.

---

## 1. Directory Structure

```
team-frontend/
├── src/
│   ├── app/                  # Next.js 16 App Router (port 3100)
│   │   ├── login/, auth/     # Supabase Auth login & OAuth/session callback
│   │   ├── invitations/      # Team invitation acceptance
│   │   ├── workspaces/       # Workspace slug switcher
│   │   ├── control-center/   # Bank Soal, curriculum gap analysis, QC & auto-balance workflows
│   │   ├── projects/         # Project board, archived projects, project detail & activity
│   │   ├── tasks/            # Cross-project task views
│   │   ├── departments/      # Department views & management
│   │   ├── team/             # Team directory & role management
│   │   ├── activity/         # Global workspace activity feed
│   │   ├── marketing/        # Marketing operations & partnership sheets
│   │   ├── monitoring/       # Health & DB monitoring dashboard (+ /api/monitoring/*)
│   │   ├── settings/         # Workspace/user settings
│   │   ├── globals.css       # Operational dashboard tokens (light & .dark)
│   │   └── layout.tsx        # Root layout & Supabase session provider
│   ├── components/           # Workspace shell, DataTable, Auto-Balance modals, Practice/Soal Asli tables, Timeline
│   │   └── ui/               # Base UI + TanStack Table primitives (`data-table.tsx`, `table.tsx`, `combobox.tsx`, `breadcrumb.tsx`, `avatar.tsx`)
│   ├── lib/                  # Supabase browser/server client, API fetchers, session helpers
│   └── types/                # TypeScript definitions for Projects, Tasks, Members
├── design.md                 # Team Ops visual tokens & element guardrails
├── writing.md                # Team Ops operational copy & microcopy rules
└── AGENTS.md                 # Next.js 16 version & generated docs notice
```

---

## 2. Key Architecture Patterns

* **Affiliate routes**: `/affiliate` with `/referrals`, `/boosts`, `/earnings` and `/agreement` provides the session-scoped affiliate workspace. `/affiliates`, `/affiliates/[id]` and `/affiliates/agreements` integrate administration into the existing Team shell.
* **Affiliate components**: `src/components/affiliate/` separates reports, chart/table views, safe Markdown agreement rendering/editor, quota activation confirmation, admin configuration and manual payouts. Scoped semantic-token CSS supports mobile and dark mode.
* **Server access enforcement**: `src/proxy.ts` (beside `src/app`, as required by Next) and `src/lib/affiliate-route-access.ts` verify membership and route agreement gates. Backend authorization independently protects data and mutations. Team/Referral forms add the role, optional username and searchable assigned-affiliate picker.
* **Affiliate verification**: `test/affiliate-ui.test.cjs` verifies escaped agreement content and effective-rate display; `docs/affiliate-program.md` documents routes and rollout.

* **Auth**: Supabase Auth with SSR cookie management (`@supabase/ssr`).
* **Login recovery**: `src/lib/login-session.ts` verifies Auth identity and active Team access before resuming a cached session. Expired/access-denied login notices suppress auto-navigation; proxy redirects preserve refreshed/removed auth cookies. `npm run test:auth` covers redirect/cookie/session regressions; see `docs/auth-session.md`.
* **API Calls**: Sends Supabase JWT bearer token to `NEXT_PUBLIC_TEAM_API_URL` (`http://localhost:3200/api`). Account creation uses same-origin `POST /api/team/members` on Next.js; `src/lib/server/team-members/` verifies session and authoritative Team DB role, creates Supabase Auth accounts, writes membership/audit, and initializes Main affiliate terms. Server-only environment variables are documented in `.env.example`.
* **Control Center & Bank Soal**: Auto-balance slot planner (`auto-balance-adjuster-modal.tsx`, `tryout-workflow-balancer.tsx`), curriculum gap analysis, question type (`PG`/`Isian`) composition controls, and QC workflows (`question-lifecycle-types.ts`). Question imports and prompt examples share section grouping and answer-format conventions in `question-solution-layout.ts`.
* Auto-balance distributes difficulty and supported answer formats per subtest in `question-slot-distribution.ts`; chunk prompts include their exact per-subtest allocations.
* **Tryout Table**: `tryout-table.tsx`, `tryout-table-actions.tsx`, and `tryout-table-types.ts` own the catalog table, stacked participant counts, lifecycle badge, and explicit force-delete action. Scoped token-based styles live in `tryout-table.module.css`; the page confirms history deletion before calling `?force=true`.
* **Tryout Participants**: `tryout-table.tsx` owns the active participants dialog outside table cells so catalog refreshes preserve the current review. `tryout-participants.tsx` lists registered students, temporary IRT ranks, and separate Benar/Salah/Kosong counts for finished attempts; administrators can reset an attempt. Tryout schedule inputs and table times use WIB. The Pendaftar column separates registered participants from `pendingVerificationCount`.
* **Registration review dialogs**: `ui/operational-dialog.tsx` portals native modals to the body, isolates focus/Escape and coordinates nested scroll locks. `registration-growth/growth-bulk-review-dialog.tsx` reviews up to 50 selected pending submissions with independent administrator checklists. `growth-bulk-review.ts` gates approval and reports individual save results; successful submissions are removed before retries.
* **UI & Styling**: Base UI + TanStack Table + Tailwind CSS using semantic tokens in `src/app/globals.css`, documented in [design.md](file:///C:/JITU-ECOSYSTEM/team-frontend/design.md) and [writing.md](file:///C:/JITU-ECOSYSTEM/team-frontend/writing.md).

* Chunked question prompts freeze slots per plan. The importer detects the JSON envelope, stores progress per member and destination in browser storage, and retries with a stable key per question.

* **Registration growth**: `src/components/registration-growth/` provides persisted tryout settings, private queue, independent administrator checklist, review history and analytics. Control Center create/edit and existing participants dialog integrate these components. See `docs/registration-growth.md` and `npm run test:growth`.

* Free registration now collects WhatsApp/contact email/school first; blank campaign requires follow + community, campaign mode retains follow + campaign tasks. One mutable Main DB `TryoutGrowthSettings` destination is edited through Team `tryout-growth/settings`; contact snapshots and independent community review preserve privacy/audit. See `docs/registration-growth.md`.

* **Tryout lifecycle & prizes**: `components/tryout-lifecycle/` (lifecycle section inside the tryout editor) and `components/prize-distribution/` (Distribusi Hadiah tracker under the tryout table). Verification queue/review reuse `components/registration-growth/`.

* **Remove registration**: `remove-tryout-registration.tsx` provides the shared confirmation action in the participant results and verification queue. It sends the viewed attempt or verification revision, refreshes counts/rows after success and keeps errors in the confirmation. Purchases remain intact. `npm run test:registration-removal` covers cancellation, duplicate clicks, errors and identity/version routing.

* **Leaderboard highlights**: Siklus Tryout ? Leaderboard exposes the per-tryout highlight count (5/10 or any integer 0-100; 0 disables it). Saving uses the normal lifecycle revision and works independently from prize settings, including after final publication.

* **Top ranking ZIP**: `download-top-ranking.tsx` adds the download action to each tryout row and participant results header. `lib/api-download.ts` uses the shared authenticated `requestResponse` transport (private ZIPs bypass the JSON cache). Shared API types live in `lib/api-types.ts` and remain re-exported by `lib/api.ts`. Saved highlight count and result availability are enforced by Team Backend.

* **Campaign repost requirement**: Pendaftaran Gratis replaces Story/mention controls with ?Like dan repost Feeds?. Admin review deduplicates the Like requirement across Like/tag and repost tasks, exposes a separate Repost check, and uses repost priority/notices. Existing history remains available.
