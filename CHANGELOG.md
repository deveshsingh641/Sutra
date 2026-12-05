# Changelog

## Unreleased — Production-Quality Transformation

### Added
- **Workspace Overview Dashboard (`OverviewPanel`)**: Live metrics derived strictly from application state (profile completion, ranked founders, drafts, simulated schedules, test previews, real replies), recommended next action, top matches, recent activity, and manual follow-up reminders.
- **Explicit Demo vs. Real Profile Isolation**: Separate `localStorage` keys (`sutra_state_real_v2`, `sutra_state_demo_v2`), clean empty initial real profile, v1 state migration, corruption recovery, and reset/delete-all controls.
- **Staged CV Extraction Review**: Confirmation panel for parsed resume fields with scanned-PDF warnings, `%PDF-` header checks, empty/oversized guards, and concurrent upload cancellation.
- **Calendar & Timezone Scheduling (`src/lib/schedule.ts`)**: `Asia/Kolkata` default, real `YYYY-MM-DD` week navigation, editable start & end times, past-window blocking, ISO timestamps, rescheduling, and cancellation.
- **Genuine Session Preview Attachments**: Optional 2 MB `.pdf`/`.txt`/`.md` attachment in session memory with explicit third-party Ethereal transfer consent.
- **Pipeline Board & Activity History**: Kanban + Table views, follow-up due dates (`contactedAt + 7/14/21d`) auto-suppressed on reply/completion, and two-step Past Chats confirmation.
- **Accessible `ModalDialog`**: Focus trapping, focus restoration, and `Escape` dismissal.
- **Rate Limiting & Automated Regression Suite**: Sliding-window API rate limits and 15 comprehensive unit/integration tests in `tests/core.test.ts`.

### Changed
- Separated `previewStatus` (`preview_created`, `sandbox_simulated`, `preview_failed`) from real outreach `status` (`contacted`, `replied`, `completed`) so test previews never inflate conversion metrics.
- Upgraded `matcher.ts` with canonical normalization, word-boundary checks, stop-word filtering, score breakdowns, and empty-profile handling.
- Upgraded `emailComposer.ts` to preserve manual edits across tone switches, support Undo version history, validate unsupported `{{tokens}}`, and guard against stale/hallucinated Ollama output.
- Upgraded `dnsVerify.ts` & `EmailLabView` to handle MX priority `0` and RFC 7505 null MX (`0 .`), show lookup source/timestamp/limitations, and remove unsupported verification percentages.
- Fixed responsive grid layouts (`min-w-0` and mobile card views) across `360px`–`1920px`.
