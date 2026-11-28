# Registration & Growth in Team

Open Control Center ? Create/Edit Tryout ? **Registration & Growth**. Free registration always requires WhatsApp, contact email, school and Instagram username. **Follow @jituptn** is mandatory.

- Leave campaign URL empty for the default follow + join-community requirements.
- Provide a campaign URL for follow + configured like/tag/Story/mention requirements.
- Manual review, prize announcement and post-campaign community invitation retain their settings.

**Link Komunitas JITU (global)** controls one destination for every tryout. Edit the URL and press **Simpan link global**. This save is independent of the tryout form and applies globally without redeployment. Owner/Admin authorization, URL validation and revision conflicts are enforced by the API. There is no per-tryout community URL override.

Open the existing participants dialog ? **Verifikasi pendaftaran** for counts, search, status/WIB date filters, oldest-first ordering, Story priority and pagination. Review shows participant WhatsApp/contact email/school, social declarations and an independent admin checklist. Default community mode requires confirming community membership against the WhatsApp number in the bio. Campaign checks reflect the submission snapshot. Participant checkboxes never pre-confirm admin checks.

**Simpan progres** retains partial work. Approval requires all mandatory checks. Rejection requires predefined/custom reasons, including missing community membership or mismatching WhatsApp. **Simpan & berikutnya** moves to the next pending submission. History preserves actor/time, submission, correction and decisions. Expired Stories/private accounts require manual judgment; elapsed time never rejects automatically.

The review dialog uses native modal focus isolation/Escape, mobile scrolling and existing light/dark tokens. Analytics distinguishes declarations/clicks from verified engagement/membership.

Deploy updated Main DB migrations and APIs before using these settings. No new frontend environment variable or browser secret is needed. `npm run test:growth` covers independent admin requirements, optional/disabled tasks, community checks, rejection options and WIB dates. Existing account/affiliate regressions remain available. Isolated Chromium also passed actual components/services through both participant flows, global link saving, manual decisions, Save & Next, search, mobile/dark mode and keyboard behavior. Real identity was substituted only in the local browser harness; external activity remains manually checked.

See `registration-growth-files.md` for source inventory.
