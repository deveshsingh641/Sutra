# Sutra — Technical Audit & Remediation Report

**Audit Date:** 2026-12-05  
**Scope:** Full-stack audit of Sutra (`src/`, `tests/`, `package.json`, `next.config.ts`) and live browser E2E + responsive verification (`360px`–`1920px`).

---

## 1. Original Findings & Implemented Fixes

| ID | Priority | Original Location | Root Cause | Fix Implemented | Before vs After |
|---|---|---|---|---|---|
| **AUD-01** | **P0** | `src/context/OutreachContext.tsx`, `src/components/OnboardingPanel.tsx` | App initialized directly with fictional `SAMPLE_PROFILES["fullstack-ai"]` ("Aarav Mehta", "IIT Delhi", "BrowserStack") and merged parsed CV fields on top of it (`ext.colleges[0] || profile.college`). | Split `AppMode` (`"real"` vs `"demo"`) with isolated `localStorage` keys (`sutra_state_real_v2`, `sutra_state_demo_v2`), clean empty initial real profile, and a staged CV Review panel (`PendingCvExtraction`) before applying facts. | **Before:** Real CV uploads mixed with Aarav/BrowserStack sample claims. **After:** Real mode starts blank; CV facts require review before applying. |
| **AUD-02** | **P0** | `src/components/MessagesView.tsx`, `src/context/OutreachContext.tsx` | `markDraftSentTest` set `draft.status = "contacted"` after an Ethereal test preview to the user's own email, inflating pipeline metrics. | Separated `previewStatus` (`none`, `preview_created`, `sandbox_simulated`, `preview_failed`) from real `status` (`draft`, `scheduled`, `contacted`, `replied`, `completed`, `archived`). | **Before:** Test previews marked founders Contacted. **After:** Previews log separately; Contacted requires explicit manual recording. |
| **AUD-03** | **P0** | `src/context/OutreachContext.tsx`, `src/lib/emailComposer.ts`, `src/components/MessagesView.tsx` | Tone switching, regeneration, and template re-apply overwrote manually edited subject/body and lacked version history or async Ollama race guards. | Moved state transitions into pure `outreachReducer` (`src/lib/outreachReducer.ts`) with `manuallyEdited` flags, `versions` Undo stack, `updateDraftTonePreservingEdits()`, and sequence + edit-state checks on Ollama responses + `validateOllamaSentence()`. | **Before:** Tone change wiped manual edits. **After:** Tone switch swaps only `aiConnectionSentence`; Undo restores prior versions. |
| **AUD-04** | **P0** | `src/components/MessagesView.tsx`, `src/app/api/send-test/route.ts` | `attachResume` toggle was a visual-only boolean not sent to `/api/send-test` and persisted no real attachment controls or third-party transfer consent. | Added session-memory `SessionAttachment` upload/replace/remove (`.pdf`/`.txt`/`.md`, max 2 MB), size/format validation, explicit third-party Ethereal consent checkbox, and real `nodemailer` MIME attachment delivery. | **Before:** Placeholder attach pill did nothing. **After:** Genuine session attachment with consent and size checks. |
| **AUD-05** | **P0** | `src/components/SchedulerModal.tsx`, `src/context/OutreachContext.tsx` | Scheduling stored weekday-only strings (`"Mon · 10:15 AM (IST)"`), used `weekStartIso: "current"`, lacked end-time editing, and allowed past windows. | Built `src/lib/schedule.ts` with `Asia/Kolkata` default, real `YYYY-MM-DD` week navigation, editable start & end times, `<30m` and past-window validation, real ISO `scheduledForIso` timestamps, rescheduling, and cancellation. | **Before:** Ambiguous weekday string only. **After:** Real calendar dates, ISO timestamps, reschedule & cancel. |
| **AUD-06** | **P0** | `src/lib/emailFinder.ts`, `src/app/api/verify-email/route.ts`, `src/components/EmailLabView.tsx` | `Number(parts[0]) || 10` turned MX priority `0` into `10`; lacked RFC 7505 null MX (`0 .`) detection; showed unsupported numerical confidence (`0.62`) and assumed catch-all from Google/M365 MX. | Extracted `src/lib/dnsVerify.ts`: preserves priority `0`, detects `null_mx` vs `mx_configured` vs `no_mx` vs `dns_timeout`, displays timestamp/source/limitations, and replaces fake confidence % with honest unverified syntax tiers. | **Before:** Priority 0 corrupted; arbitrary confidence numbers shown. **After:** Accurate DNS state machine and unverified labels. |
| **AUD-07** | **P1** | `src/app/api/parse-cv/route.ts`, `src/components/OnboardingPanel.tsx` | Missing empty/corrupted PDF checks, no scanned PDF detection, no concurrent upload sequence guard, and persisted `resumeRawText` in `localStorage`. | Extracted `src/lib/cvParser.ts`: checks 0-byte, >5 MB, `%PDF-` magic header, scanned PDF (`<30` chars), dropped stale uploads via `uploadSeqRef`, and stopped persisting `resumeRawText`. | **Before:** Scanned/corrupted PDFs failed silently or merged blindly. **After:** Clear validation errors, scanned PDF warning, no raw CV stored. |
| **AUD-08** | **P1** | `src/lib/matcher.ts` | Substring matching (`includes`) caused false positives (e.g., `"IT"` matching `"IIT"`), lacked stop-word filtering, lacked deterministic tie-breaking, and scored empty profiles with baseline points. | Added canonical maps, word-boundary matching, `STOP_WORDS` set, `isUserProfileEmpty` handling (`0` points when empty), evidence deduplication, `scoreBreakdown`, and deterministic sorting. | **Before:** Substring false matches and opaque single number. **After:** Word-boundary canonical matching with full breakdown. |
| **AUD-09** | **P1** | `src/components/DirectoryView.tsx`, `src/data/startups.json` | Missing sort options, active filter chips, filter-scoped selection (`selectTopN` ignored filters), mobile cards at `<md`, and freshness timestamps. | Added sorting, active filter chips, `selectTopNFiltered`, mobile cards (`md:hidden`), `min-w-0` responsive table containment, and `curatedAt: "2026-12-05"` across all 44 records. | **Before:** Selection ignored filters; 768px table overflowed. **After:** Filter-scoped selection and responsive containment. |
| **AUD-10** | **P1** | `src/components/PipelineView.tsx`, `src/components/TemplateView.tsx`, `src/components/OverviewPanel.tsx` | Pipeline lacked Board view, activity history, due dates, follow-up suppression on reply, and ambiguous `Add Past Chats` confirmation; `"Open Draft"` did not sync message bucket; no Overview dashboard existed; Templates lacked invalid `{{tag}}` checks. | Built Kanban Board + Table view, `activityHistory`, `dueAtIso` reminders suppressed on reply/complete, two-step Past Chats confirmation, bucket-synced navigation, `validateTemplate()`, and new `OverviewPanel`. | **Before:** Bucket mismatch on Open Draft; silent past-chat overwrites. **After:** Full state machine, Overview home, and safe confirmations. |
| **AUD-11** | **P1** | `src/components/ModalDialog.tsx`, `src/app/globals.css` | Inline `onClose` prop in `ModalDialog` dependency array caused focus to jump to Close button on every keystroke inside `Add Past Chats`; lacked focus trapping and `prefers-reduced-motion`. | Stored `onClose` in `onCloseRef` (`[open]` dependency only), added Tab focus trap + focus restoration + `Escape` close, and added global `prefers-reduced-motion` media query. | **Before:** Typing in Past Chats modal stole focus after 1 char. **After:** Smooth typing, focus trap, and focus restoration. |
| **AUD-12** | **P2** | `src/app/api/*`, `src/lib/rateLimit.ts`, `src/components/*` | API endpoints lacked IP rate limiting and size limits; `OverviewPanel`, `MessagesView`, `EmailLabView`, and `DirectoryView` grids lacked `min-w-0`, causing horizontal overflow at `360px`/`390px`/`768px`. | Added sliding-window rate limiting (`src/lib/rateLimit.ts`), subject/body size limits (`src/lib/safety.ts`), and `min-w-0` + wrapping fixes on all grid columns. | **Before:** Overflow at 360/390/768px. **After:** Clean responsive layouts verified across viewports. |

---

## 2. Files Modified / Added

- **Core Logic & State:** `src/types/index.ts`, `src/lib/safety.ts`, `src/lib/rateLimit.ts`, `src/lib/storage.ts`, `src/lib/schedule.ts`, `src/lib/extractor.ts`, `src/lib/matcher.ts`, `src/lib/emailComposer.ts`, `src/lib/emailFinder.ts`, `src/lib/cvParser.ts`, `src/lib/dnsVerify.ts`, `src/lib/testMailer.ts`, `src/lib/outreachReducer.ts`, `src/context/OutreachContext.tsx`, `src/data/startups.json`.
- **API Routes:** `src/app/api/parse-cv/route.ts`, `src/app/api/verify-email/route.ts`, `src/app/api/send-test/route.ts`, `src/app/api/ollama/route.ts`.
- **UI Components:** `src/app/globals.css`, `src/components/ModalDialog.tsx`, `src/components/OverviewPanel.tsx`, `src/components/LandingView.tsx`, `src/components/WorkspaceShell.tsx`, `src/components/OnboardingPanel.tsx`, `src/components/DirectoryView.tsx`, `src/components/FounderDossier.tsx`, `src/components/MessagesView.tsx`, `src/components/SchedulerModal.tsx`, `src/components/PipelineView.tsx`, `src/components/TemplateView.tsx`, `src/components/EmailLabView.tsx`.
- **Tests & Docs:** `tests/core.test.ts`, `README.md`, `AUDIT_REPORT.md`, `CHANGELOG.md`.

---

## 3. Verification & Test Execution Results

All checks below were executed after the final `ModalDialog` focus-fix and responsive `min-w-0` edits:

- **ESLint (`npm run lint`):** Passed (exit code `0`, zero warnings or errors).
- **TypeScript (`npx tsc --noEmit`):** Passed (exit code `0`).
- **Unit & Integration Regression Suite (`npm test`):** Passed **`15/15` tests across `5` suites** in `216.81ms` via `node --test` (`tsconfig.test.json`), using deterministic mocks for `unpdf` PDF extraction, DNS lookups, and SMTP transport:
  - Dataset integrity & safety validators (`4/4` tests)
  - Onboarding, CV parsing validation & sample contamination prevention (`2/2` tests)
  - Canonicalization, word-boundary extraction & matching engine (`3/3` tests)
  - Drafting, manual edit preservation, template validation & Ollama guardrails (`2/2` tests)
  - Scheduling (`Asia/Kolkata` ISO timestamps), pipeline state machine, preview outcome isolation, DNS state machine (`null_mx` / priority `0` / timeouts), and `localStorage` migration/recovery (`4/4` tests)
- **Production Build (`npm run build`):** Passed (`Next.js 16.5.0` Turbopack, Cache Components & Partial Prefetching enabled; routes generated cleanly: `/` static, `/api/ollama`, `/api/parse-cv`, `/api/send-test`, `/api/verify-email` dynamic).
- **Live Browser E2E & Multi-Viewport QA (`http://localhost:3000`):** Passed end-to-end across Landing, Demo vs. Real isolation, staged CV upload/review, Founders Pool filtering/sorting/Dossier score breakdown, Messages tone switching/Undo/Sandbox Sim, real calendar Scheduler, Outreach Tracker Table/Board + `Add Past Chats` continuous typing (focus preserved in `<textarea>`), Template validation, Email & MX Lab (`sarvam.ai` live DNS lookup), and responsive layout checks (`document.documentElement.scrollWidth <= window.innerWidth`, zero console errors or hydration warnings):
  - `360x800`: Overview, Messages, Email & MX Lab post-DNS (`scrollWidth = 354 <= 360`)
  - `390x844`: Overview, Messages (`scrollWidth = 385 <= 390`)
  - `768x1024`: Overview, Founders Pool (`scrollWidth = 762 <= 768`)
  - `1024px`, `1440px`, `1920px`: Verified clean layout and navigation.

### Remaining Unverified / External Dependencies

- Live local **Ollama** inference (`http://127.0.0.1:11434`) was not running during headless CI checks; route validation and stale-edit protection were verified in code and automated tests, while fallback error handling was verified cleanly in the UI.
- Real third-party **Ethereal SMTP** transmission requires outbound SMTP connectivity to `smtp.ethereal.email`; mock transport mode (`POST /api/send-test`) and Sandbox Simulation mode were verified end-to-end.
- No changes have been committed or pushed to `main`.
