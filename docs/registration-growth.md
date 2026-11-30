# Registration & Growth in Team

## Current campaign requirement

?Like dan repost campaign? replaces Instagram Story sharing and mention. Follow and the configured Like/tag task remain available. Participant `checklist.repost` attests to both liking and reposting the campaign. Administrators independently confirm Like and Repost; a Like check is required if either enabled task requires it, and is shown once. The mention control, requirement and rejection option are retired.

The shared config uses `items.repost`; disabled legacy `items.story` and `mentionRequired=false` are retained only for older clients. They never grant repost eligibility. Existing pending Story attestations/checks are not converted into evidence: the transition clears the changed action, increments revisions and archives the original state. Approved participants retain their access and original history. Existing per-tryout enabled/required choices carry over to the replacement action.

Apply Main DB `20261130000200_campaign_repost_config`, `20261130000300_campaign_repost_rules`, then `20261130000400_campaign_repost_transition` in **one PostgreSQL transaction**, before deploying the applications. These replace shared functions and normalize private configuration; use reviewed SQL on the current unbaselined database, not Prisma reset/deploy. `jitu-backend/test/campaign-repost.test.cjs` covers the old-to-new transition and independent verification; student and Team growth tests cover the visible controls and registration flow.


Open Control Center ? Create/Edit Tryout ? **Registration & Growth**. Free registration always requires WhatsApp, contact email, school and Instagram username. **Follow @jituptn** is mandatory.

- Leave campaign URL empty for the default follow + join-community requirements.
- Provide a campaign URL for follow + configured like/tag/Story/mention requirements.
- Manual review, prize announcement and post-campaign community invitation retain their settings.

**Link Komunitas JITU (global)** controls one destination for every tryout. Edit the URL and press **Simpan link global**. This save is independent of the tryout form and applies globally without redeployment. Owner/Admin authorization, URL validation and revision conflicts are enforced by the API. There is no per-tryout community URL override.

Open the existing participants dialog ? **Verifikasi pendaftaran** for counts, search, status/WIB date filters, oldest-first ordering, Story priority and pagination. Review shows participant WhatsApp/contact email/school, social declarations and an independent admin checklist. Default community mode requires confirming community membership against the WhatsApp number in the bio. Campaign checks reflect the submission snapshot. Participant checkboxes never pre-confirm admin checks.

**Simpan progres** retains partial work. Approval requires all mandatory checks. Rejection requires predefined/custom reasons, including missing community membership or mismatching WhatsApp. **Simpan & berikutnya** moves to the next pending submission. History preserves actor/time, submission, correction and decisions. Expired Stories/private accounts require manual judgment; elapsed time never rejects automatically.

The review dialog uses native modal focus isolation/Escape, mobile scrolling and existing light/dark tokens. Analytics distinguishes declarations/clicks from verified engagement/membership.

For several approvals, open **Peserta > Verifikasi pendaftaran**, select pending rows (or select all pending rows on the current page), then press **Verifikasi pilihan**. Review contact details, external links and each participant's independent administrator checklist in one dialog. Press **Setujui N pendaftaran** after all required checks are complete. Up to 50 submissions can be selected per page; changing filters or pages clears selection. Only pending submissions can be selected.

Approvals reuse the authorized, version-checked review endpoint for each submission. Successful saves leave the selection immediately; individual failures remain with their error and a reload action, so retrying does not resubmit successful approvals. Single-participant rejection and **Simpan & berikutnya** remain available. Refreshing catalog counts preserves the participants dialog and current review. The **Pendaftar** column shows **Menunggu verifikasi** from pending registration records separately from participants with tryout access; sandbox users are excluded.

`npm run test:growth` also covers independent bulk approval requirements and partial success/retry. Browser verification uses actual table/dialog components with synthetic API responses in desktop light and mobile dark layouts, including scroll containment, nested Escape, progress saving and continuation after catalog refresh.

Deploy updated Main DB migrations and APIs before using these settings. No new frontend environment variable or browser secret is needed. `npm run test:growth` covers independent admin requirements, optional/disabled tasks, community checks, rejection options and WIB dates. Existing account/affiliate regressions remain available. Isolated Chromium also passed actual components/services through both participant flows, global link saving, manual decisions, Save & Next, search, mobile/dark mode and keyboard behavior. Real identity was substituted only in the local browser harness; external activity remains manually checked.

See `registration-growth-files.md` for source inventory.

## Remove registration

The participant results table and verification queue both offer **Hapus pendaftaran** for each student. The shared confirmation names the student, explains irreversible enrollment/progress removal and confirms that purchased discussion access remains without a coin refund. Cancellation sends no request; duplicate clicks are suppressed; failures remain visible in the dialog. Success reloads rows, summaries, selections and tryout participant counts.

The request uses the stable student userId and the attemptId or verificationId/version currently displayed. A stale registration or finalized ranking/prize dependency is rejected by the backend. No database migration is required. `npm run test:registration-removal` exercises the shared component behavior; existing growth tests also cover Instagram-only checklist/bulk review after resolving upstream conflict markers.

## Leaderboard highlights

Siklus Tryout ? Leaderboard configures how many national top ranks are highlighted. Set 5 or 10, use another integer up to 100, or set 0 to disable. This setting does not enable prizes, change prize winners or alter rankings. It remains editable after final result publication and uses the existing revision/audit rules. Requires Main DB `20261130000100_leaderboard_highlight` before deploying the apps.
