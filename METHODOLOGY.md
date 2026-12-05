# Sutra — Methodology Document
*Prepared for Proofr | Founding Full-Stack Tech. Internship Assignment*  
*(Ready to copy-paste into Google Docs — headings match the exact required order)*

---

## Approach

Cold outreach fails for two predictable reasons: either candidates send generic mass templates that founders delete in two seconds, or they use LLM wrappers that hallucinate flattery ("I've been an avid fan of your groundbreaking synergy...") and still sound robotic.

After studying **Mapped (`mpped.com`)** and its end-to-end outreach workflow, three core product insights stood out:
1. **Glass-box extraction builds trust:** Showing users *what* the tool extracted from their resume and free-text answers ("What Mapped read") prevents black-box anxiety and nudges them to add higher-signal details.
2. **Constrained personalization beats full-LLM generation:** Mapped locks the email structure into a short, human template (~100 words) and restricts AI to writing **one verifiable connection sentence** (`ai.connection`) highlighted inline right beside the recipient's dossier.
3. **Batch review + safe pacing:** Users should be able to verify facts side-by-side without switching tabs, schedule human-paced send windows, and never accidentally cold-email someone they already spoke with.

**What I built (Sutra):**  
I adapted Mapped's end-to-end workflow from US investment banking to **early-stage & growth startups in India**:
- **Landing & Workspace Shell** with an editorial/SaaS visual hierarchy (`EB Garamond` display + `Plus Jakarta Sans` UI on `#F3F5F8` with `#0032FF` accents), separated **Real Profile** (`sutra_state_real_v2`) vs. **Demo Mode** (`sutra_state_demo_v2`), and an **Overview** dashboard powered strictly by live application state.
- **Background & Staged CV Extraction** (`/api/parse-cv` using local `unpdf` extraction + size/type/corrupted/scanned-PDF checks) with an interactive **Review Extracted Facts** screen and fact provenance (`Confirmed / Resume` vs `Inferred from Answers`).
- **Ranked Founders Pool** (Table, Mobile Cards & Dossier views, multi-facet filters, sorting, active filter chips, filter-scoped batch selection, and per-axis score breakdowns).
- **Non-Destructive Email Composer & Calendar Scheduler** with Undo draft history, session-only preview attachments (max 2 MB with third-party Ethereal consent), a real date/timezone (`Asia/Kolkata`) simulated scheduler, and a **Safe Test-Send Sandbox** (Ethereal SMTP / Sandbox Sim with strict startup-domain blocklist, completely isolated from real `Contacted` status).
- **Outreach Tracker** with Table and Kanban Board views, manual status transitions, Day 7/14/21 follow-up due dates auto-suppressed on reply/completion, activity history, and a two-step **"Add Past Chats"** safeguard.
- **Live Email & DNS MX Verification Lab** (`/api/verify-email`) inspecting MX, SPF, and DMARC records alongside unverified address syntax conventions.

---

## Data sourcing

Instead of blindly scraping LinkedIn or violating site terms of service, I sourced a high-precision, human-verified dataset (`src/data/startups.json`) of **44 founder records across 38 Indian startups** that an ambitious full-stack/AI intern or founding engineer would genuinely want to work at.

**How the startups were sourced:**
1. **Recent Y Combinator India cohorts (S20–W26 & F26):** Bolna AI (YC F25), Cardboard (YC W26), RamAIn (YC W26), Ressl AI (YC W26), Redapto (YC F25), Efficient Computation (YC F25), Paasa (YC S24), Adalat AI (YC F26), SigNoz (YC W21), Decentro (YC S20), Kodo (YC W21), Razorpay (YC W15), Groww (YC W18).
2. **Bengaluru, Mumbai, Chennai & Delhi-NCR AI/DevTools/SaaS breakouts:** Sarvam AI, Composio, Portkey AI, TrueFoundry, Appsmith, Hasura, Postman, BrowserStack, SuprSend, Hevo Data, LambdaTest, Sprinto, Scrut Automation, Atomicwork, Rocketlane, Murf AI, InVideo, Topmate.
3. **High-craft Indian Consumer & Fintech teams:** Smallcase, Slice, Plum, Zolve, Ultrahuman, Zepto, Jar.

**Selection criteria ("startups I would want to work at"):**
- **Technical & product density:** Engineering-led founding teams (former founders, open-source maintainers, ex-AI4Bharat/Microsoft/Meta/Flipkart/BrowserStack builders) shipping developer tools, foundation/agentic AI, or high-craft fintech.
- **Geographic spread across Indian hubs:** Bengaluru, Mumbai, Gurugram, New Delhi, Noida, and Chennai.
- **Verifiable founder background:** Every record captures real founder education (e.g., IIT Delhi, IIT Bombay, IIT Madras, IIT Roorkee, IIT Kharagpur, BITS Pilani, IIIT Hyderabad, NIT Surathkal, IIMs, Stanford, UC Berkeley), past companies, tech stack, and stage so matching is grounded in public fact.

---

## Email-finding method

Commercial B2B enrichment tools (Apollo, Hunter, Lusha) cost **$49–$149 per 1,000 contacts**, which violates our frugal zero-API-key goal. Here is the 4-stage pipeline Sutra uses (and demonstrates live in the **Email & MX Lab** tab):

1. **Public Web & Developer Signal Extraction ($0 / 1k):**
   - Check public GitHub organization commits (`git log` / public commit patches on open-source startups like Composio, SigNoz, Appsmith, Hasura, Portkey), YC Launch posts, company `/security` or `/team` pages, and WHOIS/blog author metadata. Yields ~25–35% exact founder emails legally and for free.
2. **Domain Pattern Conventions + Live DNS MX/SPF/DMARC Lookup ($0 / 1k):**
   - Generate candidate address conventions prioritized heuristically by startup stage (`Common early-stage` e.g. `first@domain`, vs `Standard corporate` e.g. `first.last@domain` and `Secondary` / `Role alias` options)—explicitly labeled as unverified syntax candidates rather than fabricated confidence percentages.
   - Run free DNS `resolveMx` and `resolveTxt` lookups (built directly into Sutra via `/api/verify-email`) handling priority `0` records cleanly, detecting RFC 7505 null MX (`0 .`), separating `mx_configured` / `no_mx` / `dns_timeout`, and identifying Workspace/M365/Zoho mail hosts. DNS confirms domain mail routing rather than individual mailbox existence.
3. **Self-Hosted Open-Source SMTP Handshake (~$0.50–$1.50 / 1k):**
   - Run an open-source SMTP verifier like **Reacher** (`reacherhq/check-if-email-exists`) on a single ₹400/month ($5) VPS with clean reverse DNS. It opens an SMTP `EHLO` → `MAIL FROM` → `RCPT TO` check without sending any email.
   - **Important nuance:** Cloud providers (especially Google Workspace and M365) often configure **catch-all** or rate-limited SMTP responses that report `250 OK` for every address. Our DNS lab flags Google Workspace / M365 domains automatically so you don't blindly trust `RCPT TO` on catch-alls.
4. **Targeted Bulk Credit Fallback (~$2.00–$4.00 / 1k):**
   - Only for ambiguous catch-all domains where no public signal exists, route that subset (~30–40% of the list) through low-cost bulk verification (e.g., MillionVerifier at ~$0.003–$0.004/check).

**Total blended cost per 1,000 founders:**
- **Zero-budget DIY tier (Stages 1 + 2):** **$0.00 / 1,000 founders**
- **Production verified tier (Stages 1–4):** **$2.00 – $4.00 / 1,000 founders** (a ~95% cost reduction versus commercial SaaS enrichment).

---

## Matching and personalisation

### 1. Explainable Multi-Factor Ranking (`src/lib/matcher.ts`)
Rather than opaque similarity alone, Sutra computes a deterministic heuristic overlap score (`0–100` pts; returning `0` with an onboarding prompt when the candidate profile is empty) across five transparent axes using canonical college/skill/company aliases, word-boundary matching, and stop-word filtering:
- **Education / Network Overlap (max +28 pts):** Exact campus match (`+28` confirmed), broader IIT network (`+12` inferred), or shared engineering degree background (`+5` inferred).
- **Past Companies (max +22 pts):** Shared prior employer/alumni ecosystem (`+22` confirmed).
- **Tech Stack (max +24 pts):** `+7` pts per confirmed resume/profile skill and `+4` pts per stack skill inferred from Q&A answers.
- **Sector & Interests (max +20 pts):** Target sector alignment (`+12`) plus shared domain interests (`+4` each, capped at `+8`).
- **Hub, Stage & Bio Context (max +16 pts):** Startup hub / hometown overlap (`+8`, normalizing aliases like `Bangalore`/`Bengaluru` and Delhi-NCR), early-stage role fit (`+4`), and stop-word-filtered bio token overlap (`+2` per match, up to `+4`).
- **Deterministic Tie-Breaking:** Ties break reliably by `score` descending, then `startupName` and `founderName` ascending.

### 2. Constrained Personalization (`src/lib/emailComposer.ts`)
- **Zero-hallucination rule:** Every claim inside the generated `ai.connection` sentence must originate strictly from the matched `SharedConnection` objects, `UserProfile`, and `FounderRecord`.
- **Template + 1 Dynamic Slot:** Keeping the opening/ask/sign-off crisp (~95–115 words) and isolating personalization to one highlighted sentence ensures high review speed and authentic voice.
- **Optional Local LLM Polish (`/api/ollama`):** Works 100% deterministically with **zero API keys**. If a user runs Ollama locally (`llama3.2` on port `11434`), they can click "Polish Hook via Local Ollama" to paraphrase the single connection sentence using only the verified facts passed in the prompt.

---

## Tools and AI used

- **AI Coding Assistant:** Used Google Antigravity to plan the architecture, verify startup/founder facts via web search, scaffold Next.js 16 + TypeScript + Tailwind CSS, and verify builds/UI.
- **Zero-Cost / Open-Source Stack inside the App:**
  - `unpdf` (serverless PDF.js text extraction — zero native binaries, zero external APIs)
  - Node.js `node:dns/promises` with free DNS-over-HTTPS (`dns.google`) fallback (real-time MX, SPF, and DMARC verification)
  - `nodemailer` + Ethereal Email (`createTestAccount()` — free live SMTP test inbox previews)
  - Optional local **Ollama** (`http://127.0.0.1:11434`) for local open-weight LLM sentence polishing
  - `lucide-react` + Google Fonts (`EB Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`)

---

## Tech stack and architecture

- **Framework:** Next.js 16.5 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4.
- **Client State & Persistence:** Reducer-driven React Context (`outreachReducer` + `OutreachContext`) backed by isolated `localStorage` keys (`sutra_state_real_v2` and `sutra_state_demo_v2`, with v1 migration and corruption recovery; raw resume binaries/text are never persisted). Evaluators can test every flow immediately with zero database setup or external secrets.
- **API Routes (Stateless, Rate-Limited, Zero-Key):**
  - `POST /api/parse-cv`: Validates and parses PDF/TXT/MD resumes up to 5 MB (`unpdf`), flagging corrupted or scanned/image-only PDFs (`<30` chars).
  - `POST /api/verify-email`: Runs live DNS MX/SPF/DMARC checks (with priority `0` & RFC 7505 null-MX handling) and returns unverified address conventions with source/timestamp/limitations.
  - `POST /api/send-test`: Enforces a strict startup domain/subdomain blocklist (`403`) and creates Ethereal SMTP test previews (supporting optional 2 MB session attachments with explicit consent) or Sandbox Simulations without touching `Contacted` status.
  - `POST /api/ollama`: Optional local Ollama bridge with fast timeout, grounding validation against confirmed facts, and stale-edit protection.

**Why this architecture:** It clones cleanly, runs with `npm install && npm run dev` with **zero `.env` variables**, deploys to Vercel in one click, and guarantees zero accidental outreach to real founders.

---

## Costs

| Component | Current Assignment Cost | At Scale (10,000 Monthly Active Users) |
|---|---|---|
| **Hosting & Compute** | $0 (Vercel Hobby / local Node) | ~$20–$50/mo (Vercel Pro or Railway + Hetzner VPS) |
| **Database & Auth** | $0 (`localStorage` + static JSON) | ~$25/mo (Supabase Postgres + pgvector) |
| **CV Parsing & Matching** | $0 (`unpdf` + deterministic/vector matcher) | ~$0–$15/mo (CPU worker + `all-MiniLM-L6-v2` embeddings) |
| **Email Drafting (LLM)** | $0 (slot engine / local Ollama) | ~$10–$30/mo (self-hosted Llama 3.2 8B / Mistral 7B or Groq/Together batching for just 1 sentence per email) |
| **Founder Email Verification** | $0 (DNS MX/SPF/DMARC + unverified conventions) | ~$2–$4 per 1,000 new founders (Reacher VPS + bulk catch-all fallback) |
| **Email Dispatch** | $0 (Ethereal test / user's own `mailto` or OAuth) | $0 (Gmail API / Microsoft Graph OAuth from user's own mailbox) |

---

## Limitations and trade-offs

1. **Static Curated Pool (44 founder records / 38 startups) vs. Live Ingestion:** I prioritized a verified, accurate sample over scraping 2,000 noisy records. Adding a scheduled weekly ingestion job (YC directory API + RSS/product-launch feeds) would expand coverage cleanly.
2. **Client-Side Persistence (`localStorage`) vs. Multi-Device DB:** Chosen intentionally so any reviewer can run or deploy the app with zero `.env` credentials. Production needs Postgres + Row-Level Security.
3. **No Direct Gmail/Outlook OAuth Sending:** Implementing Google OAuth restricted scopes (`gmail.send`) requires Google app verification; using Ethereal SMTP test previews + `mailto:` + Sandbox Outbox keeps the assignment friction-free and completely safe against accidental founder emails.
4. **Regex/Dictionary Entity Extraction:** Fast, deterministic, and zero-cost, though it can miss obscure niche clubs or novel frameworks compared to a fine-tuned NER model or local LLM.

---

## Beyond the product (brownie points)

If I were the **founder or product owner** taking Sutra beyond Mapped:

1. **Proof-of-Work Micro-Artifacts ("Show, Don't Just Tell"):**
   Instead of just attaching a static PDF resume, automatically generate a shareable 1-page `/proof/<slug>` link tailored to each founder—highlighting the 2 repos/projects most relevant to that startup's stack (e.g., showing your WebRTC repo to Bolna AI or your OpenTelemetry project to SigNoz).
2. **Live Startup Trigger Signals:**
   Cold emails convert 3–5× better when timed to an event. A lightweight watcher over YC launch posts, GitHub release notes, Wellfound job openings, and founder X/blog posts lets the `ai.connection` sentence reference something shipped *this week* ("Saw your post yesterday on moving SigNoz ingestion to ClickHouse...").
3. **Warm Intro Pathfinding Before Cold Emailing:**
   Before sending a cold note, check if anyone in the user's alumni/college or open-source contributor graph has 1st-degree overlap with the startup's early engineers—turning cold outreach into warm referrals.
4. **Reply-Rate Telemetry & A/B Hook Learning:**
   Track which `ai.connection` angle (`alumni` vs `stack_overlap` vs `recent_launch`) earns replies per startup stage (Seed founders respond differently from Series B VPs of Engineering) and feed anonymized conversion priors back into the ranker.
5. **Engineering for Scale:**
   Move founder embeddings (`bge-small-en-v1.5`) into Postgres + `pgvector`, process CV parsing and batch drafting via an async queue (BullMQ/Inngest), isolate per-user Gmail OAuth tokens with KMS encryption, and enforce per-mailbox daily rate caps + automated bounce/unsubscribe suppression lists.
