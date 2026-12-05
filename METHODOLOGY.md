# Sutra — Methodology Document
*Proofr Founding Full-Stack Tech. Internship Assignment*

---

## Approach

Most cold outreach to startup founders fails in one of two ways: either candidates blast generic templates that get ignored, or they let AI write the whole email and end up with fake-sounding flattery.

After testing **Mapped** (`mpped.com`), three product ideas stood out as the reason its workflow actually works:
1. **Transparency builds trust:** Users see the exact skills, colleges, and past companies pulled from their CV before anything is used.
2. **Keep emails short and grounded:** Lock the email structure to ~100 words and personalize only **one opening connection sentence**, shown side-by-side next to the founder's profile so the user can verify every fact at a glance.
3. **Safe pacing before sending:** Give users a simple way to review drafts, run safe test previews, plan follow-ups, and make sure they never accidentally message someone they have already spoken to.

**What I built (Sutra):**  
I adapted Mapped's end-to-end flow from US investment banking to **startups in India**:
- **Quick Overview & Clean Separation:** A workspace home screen showing profile readiness, top matches, and pipeline progress, with an isolated **Demo Mode** so sample data never mixes into a real candidate's drafts.
- **CV Upload & Fact Review:** Upload a PDF, text, or Markdown resume, review the extracted education, past companies, and skills, and confirm them before they enter any email.
- **Ranked Founders Directory:** Search, filter, and sort **44 founders across 38 Indian startups**, with side-by-side background dossiers explaining *why* each founder is a match.
- **Side-by-Side Email Composer & Safe Preview:** Edit drafts without losing manual changes when switching tones (`Builder`, `Alumni`, `Curious`), attach a resume in-session, simulate send schedules, and send test previews strictly to your own inbox—never to real founders.
- **Outreach Pipeline & Follow-Up Reminders:** Track conversations across Table or Kanban Board views, plan Day 7/14/21 follow-ups, and mark past conversations completed with confirmation.
- **Live Email & DNS Checker:** Check whether a startup's domain can receive email and see standard email address patterns used by startups at different stages.

---

## Data sourcing

Rather than scraping LinkedIn or violating any site's terms of service, I curated a verified starter database of **44 founders across 38 high-craft Indian startups** that an ambitious tech intern would genuinely want to join.

**Where the companies came from:**
1. **Y Combinator India startups (2015–2026 cohorts):** Razorpay, Groww, SigNoz, Decentro, Kodo, Paasa, Bolna AI, Cardboard, RamAIn, Ressl AI, Redapto, Efficient Computation, Adalat AI.
2. **AI, Developer Tools & B2B SaaS teams:** Sarvam AI, Composio, Portkey AI, TrueFoundry, Appsmith, Hasura, Postman, BrowserStack, SuprSend, Hevo Data, LambdaTest, Sprinto, Scrut Automation, Atomicwork, Rocketlane, Murf AI, InVideo, Topmate.
3. **Consumer & Fintech teams:** Smallcase, Slice, Plum, Zolve, Ultrahuman, Zepto, Jar.

**How companies were chosen:**
- **Strong engineering culture:** Product- and founder-led teams building real infrastructure, AI tools, fintech, or developer products across Bengaluru, Delhi-NCR, Mumbai, and Chennai.
- **Publicly verifiable backgrounds:** Each profile includes publicly known education, past companies, tech stack, and stage so every match is based on real, checkable background overlap.

---

## Email-finding method

Paid contact-finding tools (like Apollo or Hunter) typically cost **$49–$149 per 1,000 leads**, which does not fit a zero-API-key, frugal build. In production, Sutra uses a simple four-step waterfall built on free tools first:

1. **Free Public Signals ($0 / 1,000):**
   Check public GitHub contributions (especially for open-source developer-tool startups), YC Launch pages, company team/security pages, and engineering blog posts. This finds ~25–35% of founder emails accurately at zero cost.
2. **Common Pattern Suggestions + Live DNS Checks ($0 / 1,000):**
   Most early-stage startups use simple formats like `first@domain`, while larger Series B+ teams shift toward `first.last@domain`. Sutra checks live domain mail records (MX, SPF, DMARC) for free inside the **Email & DNS Lab** to confirm the domain accepts mail and identify whether it runs on Google Workspace, Microsoft 365, or Zoho. *(DNS checks verify domain mail routing, not individual mailboxes, so suggested addresses are always labeled unverified.)*
3. **Low-Cost Self-Hosted Mailbox Verification (~$0.50–$1.50 / 1,000):**
   At scale, run an open-source SMTP verifier on a small ~$5/month server to check whether an inbox exists without sending an email. Because Google Workspace and Microsoft 365 domains often enable "catch-all" acceptance (reporting valid for any address), Sutra flags those providers automatically.
4. **Targeted Credit Fallback (~$2–$4 / 1,000):**
   Spend bulk verification credits *only* on the ambiguous catch-all subset (~30–40% of contacts) instead of paying per lead for the entire list.

**Cost per 1,000 founders:**
- **Zero-budget DIY workflow (Steps 1 + 2):** **$0 / 1,000 founders**
- **Verified production workflow (Steps 1–4):** **$2 – $4 / 1,000 founders** (over 95% cheaper than commercial B2B enrichment tools).

---

## Matching and personalisation

### How founders are ranked
Sutra ranks startups on a clear **0–100 overlap score** across five straightforward signals—never presented as a fake reply probability:
- **Education & Campus Network:** Highest weight for exact campus overlap (e.g., IIT Delhi ↔ IIT Delhi), with smaller points for shared IIT or engineering roots.
- **Shared Past Companies:** Boosts founders who previously worked at the same company (such as BrowserStack or Flipkart).
- **Tech Stack Overlap:** Matches confirmed candidate skills (TypeScript, Next.js, Python, Go, PyTorch, etc.) against what the startup uses.
- **Sector & Interests:** Aligns target industries (AI, DevTools, Fintech, SaaS) and stated interests.
- **Startup Hub & Stage Fit:** Normalizes Indian cities (`Bangalore` = `Bengaluru`, `Gurgaon` = `Gurugram`, Delhi-NCR) and aligns early-stage teams with founding-engineer interest. If a user's profile is still empty, scores stay at zero until they add details.

### Keeping every email honest and personal
- **Facts before prose:** The personalized opening sentence can only reference real shared connections shown in the founder's dossier. No invented companies, credentials, or fake familiarity.
- **Short & editable:** Emails stay ~95–115 words. Switching writing tones (`Builder`, `Alumni`, `Curious`) updates only the opening connection sentence while preserving any manual edits the user made, backed by Undo history.
- **Zero-key by default, local AI optional:** Works 100% offline/server-side with zero LLM keys, with an optional button to polish the opening line locally via **Ollama** on the user's own laptop.

---

## Tools and AI used

- **AI Coding Assistant:** **Google Antigravity** was used to plan the architecture, verify startup/founder details, build the Next.js/TypeScript interface, and test all user flows across desktop and mobile.
- **Free & Open-Source Tools Used Inside Sutra:**
  - **Local PDF parsing (`unpdf`):** Reads uploaded PDF resumes directly without paid OCR or AI APIs.
  - **Built-in DNS lookup + Google Public DNS:** Verifies live startup mail configuration (MX, SPF, DMARC) for free.
  - **Nodemailer + Ethereal Email:** Creates safe test-send preview links in a disposable inbox so reviewers can test email previews without touching real founders.
  - **Optional Local Ollama:** Allows local open-weight phrasing refinement on port `11434` if installed.

---

## Tech stack and architecture

- **Frontend & Backend:** Next.js 16, React 19, TypeScript, and Tailwind CSS — fast, single-repo deployment with clean API routes for CV parsing, DNS lookups, safe test previews, and optional local Ollama.
- **Storage:** Browser `localStorage` with separate storage spaces for **Real Profile** and **Demo Mode**. Raw resume files and attachments stay in temporary session memory only and are never saved permanently.
- **Built-in Safety Guards:**
  - All startup domains in the database are strictly blocked from test-send delivery.
  - Running a test preview never marks a founder as "Contacted" in the outreach tracker.
  - Scheduled sends are local planning timelines only — the app never sends unsolicited background emails.

**Why this stack:** Anyone can clone the repo or open the live link and test the entire workflow immediately with **zero `.env` keys, zero database setup, and zero risk of emailing real people**.

---

## Costs

| Area | Current Assignment Cost | At Scale (10,000 Monthly Users) |
|---|---|---|
| **Web Hosting** | $0 (Free hosting / local) | ~$20–$50/month |
| **Database & Accounts** | $0 (Browser storage + static JSON) | ~$25/month (Managed Postgres) |
| **CV Parsing & Matching** | $0 (Local parser + rule-based scoring) | ~$0–$15/month (Embeddings worker) |
| **Email Drafting** | $0 (Template engine / local Ollama) | ~$10–$30/month (Small open-weight model for 1 hook line) |
| **Email Verification** | $0 (Live DNS + pattern suggestions) | ~$2–$4 per 1,000 new founders |
| **Sending Emails** | $0 (Test preview inbox / `mailto:`) | $0 (User's own Gmail/Outlook OAuth) |

---

## Limitations and trade-offs

1. **Curated 38-Startup Database vs. Massive Scrape:** I chose 44 well-verified founder records over thousands of noisy unverified entries. A live app would add an automated weekly ingestion pipeline from YC directories and launch feeds.
2. **Browser Storage vs. User Accounts:** Browser-only storage lets evaluators test everything immediately without signing up, though real multi-device sync requires user accounts and a database.
3. **Test Previews vs. Direct Gmail Sending:** Full Gmail sending OAuth requires formal Google app verification; using Ethereal test previews and `mailto:` keeps testing instant and assignment-safe.
4. **Rule-Based Extraction vs. Heavy NLP:** Fast, free, and deterministic, though less flexible on unusual resume layouts or brand-new skills than a dedicated local model.

---

## Beyond the product (brownie points)

If I were building Sutra into a real company for job-seekers and early-stage hiring:

1. **Auto-Generated "Proof of Work" Links:** Instead of attaching just a PDF resume, generate a clean 1-page `/proof` link tailored to each founder showing the two projects or repos most relevant to that startup's stack.
2. **Timely Startup Triggers:** Watch YC launches, engineering blogs, GitHub releases, and new job openings so outreach is timed to something the team shipped *this week*.
3. **Warm Intro Discovery First:** Check whether a candidate shares a college alumni, hackathon, or open-source contributor connection with an early engineer at the startup before cold-emailing the founder.
4. **Hook Performance Feedback:** Track which angle (alumni overlap, shared stack, or recent launch) earns replies at Seed vs. Series B startups and feed that learning back into ranking.
5. **Production Scale Architecture:** Move startup profiles into a vector database for semantic matching, encrypt user Gmail/Outlook OAuth tokens with per-mailbox daily send limits, and run automated bounce/unsubscribe protection.
