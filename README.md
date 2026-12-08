# IELTS ContextVocab — AI-Powered Contextual Vocabulary Studio

![Next.js 15](https://img.shields.io/badge/Next.js-15_App_Router-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma_ORM-4169E1?logo=postgresql&logoColor=white)
![OpenRouter AI](https://img.shields.io/badge/AI-OpenRouter_Multimodal-6366F1)
![Tests](https://img.shields.io/badge/Vitest-28%2F28_Passing-10B981?logo=vitest&logoColor=white)

> **Never learn IELTS vocabulary in isolation.**  
> **IELTS ContextVocab** is a full-stack active-immersion web application for **IELTS Reading & Listening** that anchors every saved word and collocation to its exact source sentence—bridging Language Reactor / Readlang-style immersion with structured IELTS AI analysis, dynamic quizzes, and SM-2 spaced repetition.

---

## Why This Project Exists (Problem → Solution → Impact)

| Dimension | Details |
| :--- | :--- |
| **Problem** | IELTS learners waste hours manually looking up collocations from printed Cambridge books or audio transcripts, while naively calling an LLM on every hovered word causes high latency (>1s) and unnecessary token spend. |
| **Solution** | Engineered a **2-tier lookup & resilient multimodal AI pipeline** combining sub-50ms local dictionary hover lookups (0 LLM calls), OpenRouter contextual AI with SHA-256 caching + Zod schema validation + multi-model failover, 2-column Vision OCR, and Language Reactor-style synchronized Listening playback. |
| **Impact & Quality** | Sub-50ms Tier-1 hover latency (measured 4–12ms), strict zero-spoiler Study/Test Mode isolation, 23 ownership-protected REST API routes, bilingual **Vietnamese / English (`VI \| EN`)** interface, and **28/28 automated Vitest tests** passing under `strict: true` TypeScript. |

---

## System Architecture

```mermaid
flowchart LR
  User["Browser (Next.js App Router UI)"] --> MW["Auth.js v5 Middleware (401/307)"]
  MW --> API["REST API Layer (23 Zod-Validated Routes)"]

  API --> T1["Tier-1 Quick Lookup (<50ms)\nRedis/LRU + PostgreSQL + Stemmer"]
  API --> T2["Tier-2 Contextual AI\nSHA-256 Cache -> OpenRouter Failover"]
  API --> OCR["Reading Vision OCR\nMulti-page 2-Column Markdown"]
  API --> AUDIO["Async Listening Pipeline\nDeepgram / OpenRouter + Forced Alignment"]
  API --> QUIZ["Dynamic Practice & SM-2 SRS\nMCQ / New-Context Cloze / Paraphrase"]
  API --> EXP["Portable Exports\nUTF-8 BOM CSV / Excel (.xlsx) / Anki"]

  T1 --> DB[("PostgreSQL + Prisma")]
  T2 --> DB
  AUDIO --> STORE["S3 / R2 / Local Range Stream (HTTP 206)"]
  AUDIO --> DB
  QUIZ --> DB
```

---

## Key Features

### 1. Multi-Source Content Import (`/import`)
- **Reading (Raw Text):** Paste Cambridge IELTS passages with automatic paragraph label (`A`, `B`, `C`) preservation.
- **Reading (Book Photo Vision OCR):** Upload 1–8 photos/screenshots (`.jpg`, `.png`, `.webp`, ≤ 10 MB each). Multimodal Vision AI via **OpenRouter** reads 2-column layouts in proper reading order, strips headers/page numbers, and returns an editable Markdown preview.
- **Listening (Audio ± Transcript):** Upload `.mp3`, `.wav`, `.m4a`, `.ogg` (≤ 50 MB). Runs an async `PROCESSING → READY / FAILED` pipeline supporting **ASR + Speaker Diarization** (Deepgram Nova-2 primary, OpenRouter audio fallback) or **Forced Alignment** when an existing transcript is provided.

### 2. Interactive Learning Workspace (`/lessons/[id]`)
- **2-Tier Lookup Latency Discipline:**
  - **Tier 1 (Single-Word Hover):** Resolves in `<50ms` via in-memory LRU / Redis + seeded PostgreSQL `DictionaryCache` with morphological lemmatization (`mitigating → mitigate`, `exacerbated → exacerbate`). **Never calls an LLM.**
  - **Tier 2 (Multi-Word Selection / Contextual AI):** Word-boundary snapping + exact `contextSentence` extraction → structured JSON analysis via **OpenRouter** with **SHA-256 `(term, contextSentence)` caching**, strict **Zod validation + retry**, and automatic **multi-model failover** on `429/503` spikes.
- **Strict Study Mode vs. Test Mode Isolation:**
  - *Study Mode:* Instant hover tooltips + contextual AI popover with smart viewport-clamped positioning and one-click save.
  - *Test Mode:* Zero lookup requests and zero spoiler definitions—clicking/highlighting silently pins terms for post-lesson batch enrichment.
- **Language Reactor-Style Listening Player:** Click any speaker-diarized segment to seek & play (backed by **HTTP `206 Partial Content`** audio range streaming), speed controls (`0.75x–1.5x`), Auto-scroll, Loop Segment for shadowing, inline speaker renaming, and transcript typo editing.
- **Post-Lesson IELTS Vocabulary Table:** Batch-enriches all pinned terms into an inline-editable 8-column table (Term, IPA + Web Speech TTS, POS, Contextual Vietnamese Meaning, Highlighted Source Sentence, IELTS Paraphrases, Topic, New Example) with batch Deck assignment.

### 3. Dynamic Practice Engine (`/practice/[sessionId]`)
- Generates 3 IELTS-style exercise types from any lesson or Deck:
  1. **Multiple Choice (MCQ)** with plausible IELTS distractors.
  2. **New-Context Cloze** using freshly generated academic sentences (never copying the source sentence verbatim).
  3. **Academic Paraphrase Matching** pairing target terms with IELTS synonyms.
- Grading automatically flags missed words for earlier SM-2 review.

### 4. Personal Vocab Vault, SM-2 SRS & Exports (`/vault`, `/review`)
- **Vocab Vault (`/vault`):** Deck CRUD, multi-filters (`Deck`, `Topic`, `Skill`, `Mastery`, keyword search), and bulk move/delete actions.
- **SM-2 Spaced Repetition (`/review`):** Contextual flashcards (`Again / Good / Easy` with keyboard shortcuts `Space`, `1`, `2`, `3`) that always show the original source sentence alongside pronunciation audio.
- **Portable Exports:** Download filtered vocabulary as **UTF-8 BOM `.csv`** (Excel Vietnamese-safe), styled **Excel `.xlsx`** (`exceljs`), or **Anki-ready `.txt`** (`Front \t Back \t Tags`).

### 5. Personal Profile & Bilingual Interface (`/profile`)
- **Bilingual UI (`VI | EN`):** Instant language switcher in the navigation bar and profile settings, persisted across cookies and PostgreSQL (`User.preferredLocale`).
- **Profile & Goals (`/profile`):** Manage display name, study bio, avatar, **Target IELTS Band (`5.0–9.0`)**, daily SRS card goal, default English TTS accent (**British `en-GB` / American `en-US`**), and account password security.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework & Language** | Next.js 15 (App Router), React 19, TypeScript (`strict: true`) |
| **UI & Styling** | Tailwind CSS v4, Radix UI (`shadcn/ui` primitives), Lucide Icons |
| **Database & Caching** | PostgreSQL, Prisma ORM, Redis (`ioredis`) + in-memory LRU fallback, PGlite (`db:local`) |
| **Authentication & Security** | Auth.js (NextAuth v5 — Credentials + Google OAuth), `bcryptjs`, Zod, Ownership Middleware |
| **AI & Audio Pipelines** | OpenRouter API (multi-model failover + Vision OCR), Deepgram Nova-2 ASR, Custom Forced Alignment |
| **Exports & Testing** | `exceljs`, RFC 4180 UTF-8 BOM CSV, Anki TSV, Vitest + React Testing Library |

---

## Project Structure

```text
├── prisma/                  # PostgreSQL schema, SQL migrations, dictionary & demo seed
├── scripts/                 # Zero-Docker local PostgreSQL server (PGlite socket)
├── specs/                   # Spec-Driven Development docs (constitution, spec, plan, tasks)
└── src/
    ├── app/                 # Next.js App Router pages & 23 REST API route handlers
    ├── components/          # UI primitives, Workspace, Import Hub, Quiz, Vault, SRS, Profile, i18n
    ├── lib/
    │   ├── ai/              # OpenRouter/Gemini adapter, Zod schemas, JSON retry, audio alignment
    │   ├── cache/           # Redis + LRU memory cache helper
    │   ├── dictionary/      # Seeded EN-VI IELTS dictionary + morphological stemmer
    │   ├── export/          # UTF-8 BOM CSV, styled XLSX, Anki TSV formatters
    │   ├── i18n/            # Strongly-typed VI/EN dictionaries & server locale helper
    │   ├── srs/             # Pure SM-2 spaced repetition scheduler
    │   ├── storage.ts       # S3/R2/MinIO + local storage with strict MIME/size validation
    │   └── text/            # Tokenizer, word-boundary snapper, context sentence extractor
    └── services/            # Business logic layer (lessons, lookup, quizzes, vault)
```

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env`:
```env
# PostgreSQL (use this URL for zero-Docker `npm run db:local`)
DATABASE_URL="postgresql://postgres:postgrespassword@127.0.0.1:5432/postgres?schema=public&pgbouncer=true&connection_limit=1"

AUTH_SECRET="replace-with-a-random-32-byte-secret"
AUTH_URL="http://localhost:3000"

# OpenRouter API (get a key at https://openrouter.ai/keys)
OPENROUTER_API_KEY="sk-or-v1-..."
OPENROUTER_MODEL="google/gemini-3-flash-preview"

# Optional: Deepgram for audio-only ASR + speaker diarization
DEEPGRAM_API_KEY=""
```
> Without `OPENROUTER_API_KEY`, the app still runs end-to-end with a local English–Vietnamese dictionary & deterministic fallback mode (Vision OCR and Audio-only ASR require API keys).

### 3. Start PostgreSQL (choose Option A or Option B)
```bash
# Option A — Zero-Docker embedded PostgreSQL on localhost:5432
npm run db:local

# Option B — Docker Compose (PostgreSQL 16 + Redis 7 + MinIO)
docker compose up -d
```

### 4. Push schema & seed dictionary + demo account
```bash
npx prisma db push
npm run db:seed
```
- **Demo account:** `demo@ieltsvocab.app` / `demo1234`

### 5. Run the application
```bash
npm run dev
# Open http://localhost:3000
```

---

## Verification & Quality Gate

```bash
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm run lint        # ESLint
npm run test        # Vitest unit & component tests (9 files, 28 tests)
npm run build       # Production Next.js build
```
