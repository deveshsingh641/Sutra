# Sutra — Local-First Indian Startup Discovery & Outreach Preparation

Sutra is a local-first startup discovery and cold-outreach preparation workspace built for the **Proofr Founding Full-Stack Tech. Internship** assignment, inspired by [mpped.com](https://mpped.com) and tailored to **startups in India**.

**Zero paid API keys required.** Sutra runs locally or on serverless hosting using deterministic NLP/matching, Node.js DNS lookups, Ethereal test previews (explicit user-initiated only), and optional local Ollama inference.

---

## Core Features

1. **Separated Demo Mode & Clean Real-Profile Mode**
   - Starts in **Real Profile** mode with an empty candidate profile (`sutra_state_real_v2` in browser `localStorage`) so sample data never contaminates real drafts.
   - **Demo Mode** (`sutra_state_demo_v2`) can be toggled explicitly from the Landing page or Workspace sidebar to explore pre-populated profiles (`Aarav Mehta` / `Diya Nair`).
   - Includes one-click **Reset Profile** and **Delete All Local Data** confirmation dialogs.
2. **Workspace Overview Dashboard**
   - Displays live state-derived counts (Profile Completion %, Ranked Founders, Active Drafts, Scheduled Sandbox Actions, Test Previews Created, Real Replies), a Recommended Next Action banner, Top Relevance Matches, Upcoming Manual Follow-Up Reminders, and Recent Activity.
3. **Background & Staged CV Extraction**
   - Parses `.pdf`, `.txt`, and `.md` files (`POST /api/parse-cv` via `unpdf`) with validation for empty, oversized (>5 MB), unsupported, corrupted, and scanned/image-only PDFs, plus concurrency protection against stale uploads.
   - Presents an interactive **Review Extracted Facts** panel before applying changes, and labels fact provenance (`Confirmed / Resume` vs `Inferred from Answers`).
4. **Curated Indian Startups Database & Transparent Matching**
   - **44 curated founder records across 38 Indian startups** (`src/data/startups.json`, curated `2026-12-05`) spanning Foundation AI, Agentic & Voice AI, Developer Tools, B2B SaaS, Fintech, and Consumer Tech.
   - Canonical normalization (`IIT Bombay`, `Next.js`, `Bengaluru`, `Meta`) with word-boundary matching, stop-word filtering, exact-school vs broader-network distinction, deterministic tie-breaking, and a per-axis **Score Breakdown** (heuristic overlap points 0–100, never presented as a reply probability).
   - Search, multi-facet filters, sorting (`Overlap Score`, `Startup A–Z`, `City`, `Stage`, `Sector`), active filter chips, filter-scoped batch selection, desktop table + mobile card layout, and slide-over/modal Dossiers.
5. **Non-Destructive Email Drafting & Optional Local Ollama**
   - Constrained ~100-word structure with one highlighted `ai.connection` sentence beside the founder's dossier.
   - Switching tones (`Builder`, `Alumni`, `Curious`) updates only the connection sentence while preserving manual edits to subject and body, backed by **Undo** version history.
   - Optional local **Ollama** polishing (`POST /api/ollama`) validates returned text against confirmed facts and protects against stale async responses overwriting newer manual edits.
   - Template editor validates unsupported `{{tokens}}` and defaults to preserving manually edited drafts.
6. **Assignment-Safe Previews, Attachments & Simulated Scheduling**
   - **Strict Separation:** Creating an Ethereal Preview (`POST /api/send-test`) or logging a Sandbox Simulation updates `previewStatus` **without** marking the founder as `Contacted` or inflating real pipeline counts. Real startup domains and subdomains are blocked (`403`).
   - **Genuine Session Attachments:** Supports attaching a `.pdf`/`.txt`/`.md` file (max 2 MB, held in session memory only, never persisted to `localStorage`) with explicit third-party consent before sending to Ethereal SMTP.
   - **Calendar Scheduler (`Asia/Kolkata` default):** Uses real calendar dates, ISO timestamps, editable start and end times, past-window blocking, rescheduling, and cancellation. All scheduled items remain simulated planning records; Sutra never sends real emails automatically.
7. **Outreach Pipeline & Email / DNS Lab**
   - Table & Kanban Board views, real status transitions (`Draft`, `Scheduled (Sim)`, `Contacted`, `Replied`, `Completed`, `Archived`), activity history, notes, manual follow-up reminders with due dates suppressed upon reply/completion, and two-step confirmation for ambiguous Past Chats imports.
   - **Email & DNS Lab** (`POST /api/verify-email`) inspects real MX, SPF, and DMARC records (handling RFC 7505 null MX `0 .`, priority `0`, and DNS timeouts), reports lookup source/timestamp/limitations, and displays unverified address syntax conventions without fake verification probabilities.

---

## Architecture Overview

- **Framework:** Next.js 16.5 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4.
- **State Store:** Reducer-driven React Context (`src/lib/outreachReducer.ts` + `src/context/OutreachContext.tsx`) with versioned `localStorage` persistence (`src/lib/storage.ts`), v1 migration, and corruption recovery.
- **API Routes (`src/app/api/`):**
  - `POST /api/parse-cv` → `src/lib/cvParser.ts` (`unpdf`, rate-limited)
  - `POST /api/verify-email` → `src/lib/dnsVerify.ts` (Node `dns.promises` + `dns.google` DoH fallback, rate-limited)
  - `POST /api/send-test` → `src/lib/testMailer.ts` (`nodemailer` Ethereal / Sandbox / Mock, rate-limited, protected-domain guard)
  - `POST /api/ollama` → local `127.0.0.1:11434` bridge (rate-limited, strict timeout + prompt grounding)

---

## Installation & Running Locally

No `.env` file or API keys are required.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run build
npm run start
```

### Demo Walkthrough

1. Open [http://localhost:3000](http://localhost:3000) and click **Explore Demo Workspace** (isolated Demo Mode) or **Start With Your Profile** (clean Real Profile).
2. In **Background & CV**, upload a `.pdf`/`.txt` resume, review extracted facts, and click **Confirm & Apply to Profile**.
3. In **Founders Pool**, filter/sort founders, inspect the **Score breakdown** inside a Dossier, select rows, and click **Generate drafts**.
4. In **Messages**, edit the body, toggle tones (`Builder`/`Alumni`/`Curious`) to verify manual edits remain intact, optionally attach a CV with consent, run **Create Ethereal Preview** or **Run Sandbox Sim**, and test **Schedule (Sim)** with real dates.
5. In **Outreach Tracker**, switch between **Table** and **Board**, test **Add Past Chats** with confirmation, or manually mark a founder **Contacted** / **Replied**.
6. In **Email & MX Lab**, test `sarvam.ai` to inspect real MX/SPF/DMARC records alongside unverified address pattern conventions.

---

## Testing

```bash
# Lint, TypeScript check, automated unit/regression tests, and production build
npm run lint
npx tsc --noEmit
npm test
npm run build
```

Automated regression coverage in `tests/core.test.ts` uses Node's built-in `node:test` runner with mocked PDF, DNS, and SMTP dependencies.

---

## Privacy & Assignment-Safe Behavior

- **Local-First Storage:** Profile details, drafts, and pipeline logs stay in browser `localStorage` (`sutra_state_real_v2` / `sutra_state_demo_v2`). Raw resume text and binary attachments are **never** persisted to `localStorage`.
- **Safe Previews Only:** Sutra blocks every domain and subdomain in `src/data/startups.json` from preview delivery. Ethereal Previews transfer only the single preview payload to Ethereal's third-party test SMTP server upon explicit user action (and require explicit checkbox consent if a resume attachment is included).
- **Simulated Scheduling:** Scheduling sets calendar planning timestamps locally and never triggers automated background emailing.

---

## Known Limitations

- **Curated Snapshot Dataset:** The 44 founder / 38 startup dataset is a static curated snapshot (`curatedAt: 2026-12-05`) rather than a live-crawled database.
- **No Multi-Device Sync / Real Mailbox OAuth:** Persistence is per-browser (`localStorage`), and actual cold emails must be copied or opened via `mailto:` from your own email client.
- **DNS Cannot Confirm Mailboxes:** `Email & DNS Lab` verifies domain mail routing (`MX`, `SPF`, `DMARC`), not whether an individual founder inbox exists or rejects catch-all mail.
- **Optional Ollama:** Requires a local Ollama instance on `127.0.0.1:11434` (`llama3.2`); unavailable in serverless deployments like Vercel.
