# Sutra — Cold Outreach for Indian Startups

A full-stack cold-emailing tool built for the **Proofr Founding Full-Stack Tech. Internship** assignment, inspired by [mpped.com](https://mpped.com) and reimagined for **startups in India**.

**Zero API keys required.** Runs completely locally or on serverless hosting using open-source libraries, deterministic NLP/matching, Node.js DNS MX lookups, and free Ethereal SMTP test previews (with optional local Ollama support).

---

## Key Features

1. **Add Your Background (Glass-Box Extraction)**
   - Upload a `.pdf`, `.txt`, or `.md` resume (`POST /api/parse-cv` via `unpdf`), or load one of two sample candidate profiles.
   - Answer open-ended prompts with live inline phrase highlighting and a real-time **"What Sutra read"** structured extraction card.
2. **Curated Indian Startups & Founders Database**
   - **44 verified founder records across 38 Indian startups** (`src/data/startups.json`) spanning Foundation AI, Agentic & Voice AI, Developer Tools, B2B SaaS, Fintech, and Consumer Tech (Sarvam AI, Composio, Bolna AI, Cardboard, RamAIn, Ressl AI, SigNoz, Appsmith, Hasura, Razorpay, Groww, Sprinto, etc.).
   - Transparent multi-factor ranking (`src/lib/matcher.ts`) scoring alma mater, past orgs, tech stack, sector, hub city, and stage.
   - Both **Table** and **Dossier** views, multi-facet filters, and batch row selection.
3. **Constrained Personalization & Side-by-Side Review**
   - Locks outreach into a crisp ~100-word human template and isolates personalization to **one verifiable connection sentence** highlighted in ice-blue right beside the founder's full dossier.
   - Tone presets (`Builder`, `Alumni`, `Curious`), customizable merge-tag Templates, and optional local **Ollama** sentence polishing (`POST /api/ollama`).
4. **Visual 7-Day Scheduler & Safe Test Send**
   - Mapped-inspired 7-day send-window grid (`6 AM – 9 PM` IST) with hatched past hours.
   - **Safety First:** Real startup founder domains are strictly blocked from live sending (`POST /api/send-test`). You can safely send test previews **only to your own email** using free zero-key **Ethereal SMTP** (returning a live hosted inbox preview link) or `mailto:`.
5. **Outreach Pipeline & Follow-Up Cadence**
   - Conversion funnel (`Ranked → Drafted → Scheduled → Contacted → Replied → Chat Completed`), inline notes, expandable **Day 7 / 14 / 21** follow-up drafts (never auto-sent), and **"Add Past Chats"** import.
6. **Live Founder Email & DNS MX Verification Lab**
   - Test any startup domain in real time (`POST /api/verify-email` using Node `dns.promises` with `dns.google` DoH fallback) to inspect live MX hosts, mail provider (Google Workspace / M365 / Zoho), SPF/DMARC records, candidate email patterns, and cost per 1,000 founders.

---

## Setup & Local Development

No `.env` file or paid API keys are needed.

```bash
# 1. Install dependencies
npm install

# 2. Run the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build Check

```bash
npm run build
npm run start
```

### Optional: Local Open-Source LLM (Ollama)

If you have [Ollama](https://ollama.com) running locally with `llama3.2`:
```bash
ollama run llama3.2
```
Sutra's Messages composer will automatically use it when you click **"Polish Hook via Local Ollama"**, and falls back seamlessly to the zero-cost factual composer when Ollama isn't running.

---

## Project Structure

- `src/data/startups.json` — Curated, verified Indian startups & founder dataset
- `src/lib/extractor.ts` — Deterministic CV & Q&A entity extractor
- `src/lib/matcher.ts` — Explainable multi-factor ranking engine
- `src/lib/emailComposer.ts` — Constrained personalization & Day 7/14/21 cadence generator
- `src/lib/emailFinder.ts` — Stage-aware founder email pattern generator
- `src/app/api/parse-cv/route.ts` — Local PDF/TXT CV parsing endpoint (`unpdf`)
- `src/app/api/verify-email/route.ts` — Live DNS MX, SPF, and DMARC verification endpoint
- `src/app/api/send-test/route.ts` — Guardrailed Ethereal SMTP test-send endpoint
- `src/app/api/ollama/route.ts` — Optional local Ollama integration
