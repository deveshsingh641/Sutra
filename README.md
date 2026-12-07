# Sutra

**Production URL:** [https://sutra-weld.vercel.app/](https://sutra-weld.vercel.app/)  
**Repository:** [https://github.com/deveshsingh641/Sutra](https://github.com/deveshsingh641/Sutra)

Sutra is a local-first Indian startup discovery and cold-outreach preparation platform built for the Proofr Founding Full-Stack Tech. Internship assignment, inspired by [mpped.com](https://mpped.com).

## Project Overview

Candidates often send unverified generic outreach or AI-generated flattery that founders discard immediately. Sutra enforces a structured, fact-checked workflow:

1. **Separated Real and Demo Workspaces:** Real Profile (`sutra_state_real_v2`) starts blank; Demo Mode (`sutra_state_demo_v2`) provides pre-populated student presets (`Aarav Mehta` and `Diya Nair`) without contaminating real user drafts.
2. **Staged CV Extraction:** Parses `.pdf`, `.txt`, and `.md` resumes (`POST /api/parse-cv` via `unpdf`), validates empty/oversized (>5 MB)/corrupted/scanned PDFs, prevents stale concurrent uploads, and stages extracted facts for explicit confirmation before updating profile state. Includes a one-click sample text CV test flow (`Test with Sample CV (.txt)`).
3. **Curated Indian Startup Database & Deterministic Ranking:** Ranks **44 founder records across 38 Indian startups** (`src/data/startups.json`, curated `2026-12-05`) on canonical education, past company, tech stack, sector, interest, and hub overlap (0–100 heuristic points, never presented as a reply probability) with per-axis breakdowns.
4. **Non-Destructive Drafting & Safe Preview Dispatch:** Constrained ~90–115 word emails with one highlighted grounded hook sentence. Tone toggles (`Builder`, `Alumni`, `Curious`) swap only the connection sentence while preserving manual edits, backed by Undo snapshots, session-memory resume attachments (max 2 MB with explicit third-party consent), calendar/timezone scheduling (`Asia/Kolkata` default, simulated only), and strict separation between preview status (`preview_created` / `sandbox_simulated` / `preview_failed`) and manual outreach status (`draft` / `scheduled` / `contacted` / `replied` / `completed` / `archived`).
5. **Outreach Pipeline & DNS Verification Lab:** Table and 6-column Kanban views, follow-up due dates (`+7`, `+14`, `+21` days) suppressed upon reply or completion, two-step confirmation for ambiguous Past Chats imports, URL query state persistence (`?view=workspace&tab=...`), quick-jump command palette (`Cmd/Ctrl + K`), and live MX/SPF/DMARC inspection (`POST /api/verify-email`).

## Architecture

- **Framework:** Next.js `16.5.0` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`), React `19.3.1`, TypeScript 5, Tailwind CSS `4.3.3`.
- **State Management:** Pure reducer (`src/lib/outreachReducer.ts`) inside `OutreachContext` (`src/context/OutreachContext.tsx`) with versioned `localStorage` persistence (`src/lib/storage.ts`), v1 migration, corruption recovery, and URL route sync (`src/lib/routing.ts`). Raw resume binaries and full resume text are never written to `localStorage`.
- **Metadata Routes:** Dynamic build-time OpenGraph PNG (`src/app/opengraph-image.tsx`) and SVG icon (`src/app/icon.svg`).
- **API Endpoints (`src/app/api/`, rate-limited via `src/lib/rateLimit.ts`):**
  - `POST /api/parse-cv`: Resume validation and extraction (`src/lib/cvParser.ts` + `unpdf`).
  - `POST /api/verify-email`: Live UDP DNS + Google DoH (`dns.google`) MX, SPF, and DMARC checks handling MX priority `0` and RFC 7505 null MX (`0 .`) (`src/lib/dnsVerify.ts`).
  - `POST /api/send-test`: Personal-email preview dispatch via Ethereal SMTP (`nodemailer`), local Sandbox simulation, or mock mode (`src/lib/testMailer.ts`), rejecting all startup domains/subdomains in `src/data/startups.json` with HTTP `403`.
  - `POST /api/ollama`: Optional Open-weight sentence paraphrasing against verified shared facts when `OLLAMA_BASE_URL` is configured.

## Setup

Use the hosted deployment directly at [https://sutra-weld.vercel.app/](https://sutra-weld.vercel.app/), or clone and build from source:

```bash
git clone https://github.com/deveshsingh641/Sutra.git
cd Sutra
npm ci
npm run build
npm run start
```

For active development, run `npm run dev`.

## Configuration

Sutra operates with zero required environment variables or paid API keys. Two optional variables control deployment URLs and LLM paraphrasing:

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | No | `VERCEL_URL` or `https://sutra-weld.vercel.app` | Sets `metadataBase` for OpenGraph and social share tags. |
| `OLLAMA_BASE_URL` | No | Unset (disabled) | Optional base URL (`https://...` or `http://...`) for an Ollama instance serving `/api/generate`. When unset, Sutra returns deterministic hooks without network delay. |

## Deployment

Sutra is deployed to production on Vercel at [https://sutra-weld.vercel.app/](https://sutra-weld.vercel.app/).

- Import the GitHub repository into Vercel using the default Next.js framework preset (build command `npm run build`, output `.next`).
- No database provisioning, secret manager keys, or third-party email OAuth credentials are required.
- Static routes (`/`, `/icon.svg`, `/opengraph-image`, `/_not-found`) prerender at build time; API handlers (`/api/parse-cv`, `/api/verify-email`, `/api/send-test`, `/api/ollama`) execute as serverless Node.js functions.

## Testing

Run static checks, the unit/integration suite, and the production build:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

- Automated tests in `tests/core.test.ts` execute with Node's native `node:test` runner using deterministic dependency injection for PDF parsing, DNS resolution, and SMTP transport.
- End-to-end UI, API route, and responsive layout verification (`360x800` and `1440x900`) runs directly against the deployed production instance at [https://sutra-weld.vercel.app/](https://sutra-weld.vercel.app/).

## Privacy & Safety Constraints

- **No Live Founder Emails:** All startup domains and subdomains listed in `src/data/startups.json` are blocked server-side (`403`) in `src/lib/safety.ts`. Ethereal previews route strictly to the user's own personal address with explicit consent if attaching a resume binary.
- **Session-Only Attachments:** Uploaded `.pdf`/`.txt`/`.md` attachments for previews stay strictly in React memory for the current tab session.
- **Simulated Schedules:** Scheduled timestamps are local planning records; Sutra runs zero automated email senders or background jobs.

## Known Limitations

- **Curated Snapshot Dataset:** Contains 44 founders across 38 Indian startups (`curatedAt: 2026-12-05`) rather than a live-crawled feed.
- **Per-Browser Persistence:** Profiles, drafts, and pipeline logs persist per browser via `localStorage` without multi-device cloud sync or Gmail/Outlook OAuth.
- **DNS Verification Scope:** `/api/verify-email` checks domain-level routing (`MX`, `SPF`, `DMARC`), not individual mailbox existence or catch-all SMTP acceptance.

## Contribution Guidelines

1. Branch from `main` with focused, single-concern changes.
2. Keep the zero-paid-API-key design, assignment safety domain blocklist, and strict Real vs. Demo profile isolation intact.
3. Add or update unit tests in `tests/core.test.ts` for any domain logic, parser, scheduler, or security changes.
4. Confirm `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build` pass before opening a pull request.
