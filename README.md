# IELTS ContextVocab — Active Immersion Vocabulary Web App

An active-immersion vocabulary learning web app built for **IELTS Reading & Listening** following the Spec-Driven Development package in [`specs/`](./specs/).

## Key Features
- **Multi-Source Import Hub (`/import`)**:
  - **Reading (Raw Text):** Paste passages with automatic IELTS paragraph label (`A`, `B`, `C`) preservation.
  - **Reading (Book Photo OCR):** Upload 1–8 photos/screenshots (`.jpg`, `.png`, `.webp`, ≤ 10 MB) processed via **Gemini Vision** (2-column aware, headers/footers stripped) with an editable Markdown preview.
  - **Listening (Audio ± Transcript):** Upload `.mp3`, `.wav`, `.m4a`, `.ogg` (≤ 50 MB). Runs async **ASR + Speaker Diarization** (Deepgram Nova-2 primary, Gemini Audio fallback) or **Forced Alignment** when an existing transcript is provided.
- **Interactive Learning Workspace (`/lessons/[id]`)**:
  - **Persistent Study Mode vs. Test Mode Toggle:**
    - *Study Mode:* Sub-50ms **Tier-1** single-word hover tooltips (Redis/LRU + PostgreSQL `DictionaryCache` with morphological lemmatization, never calling an LLM) + **Tier-2** multi-word contextual AI popups with one-click save.
    - *Test Mode:* Strict mode isolation — zero lookups or translations revealed; clicking/highlighting silently pins terms + exact `contextSentence` for post-lesson AI enrichment.
  - **Language Reactor-Style Listening Player:** Click any speaker-diarized segment to seek & play (with HTTP `206 Partial Content` audio streaming), speed selector (`0.75x–1.5x`), auto-scroll, loop-segment shadowing toggle, inline speaker renaming, and typo editing.
  - **Post-Lesson IELTS Vocabulary Table:** Batch-enriches all pinned items into an 8-column editable table (Term, IPA + Web Speech TTS, POS, Contextual VI Meaning, Highlighted Source Sentence, IELTS Paraphrases, Topic, Additional Example) with batch Deck assignment.
- **Dynamic Practice Hub (`/practice/[sessionId]`)**:
  - AI-generated **Multiple Choice**, **Brand-New Context Cloze**, and **Academic Paraphrase Matching** exercises. Missed terms are automatically flagged for earlier SM-2 review.
- **Personal Vocabulary Vault (`/vault`), SM-2 SRS (`/review`) & Portable Exports**:
  - Deck CRUD, multi-filters (`Deck`, `Topic`, `Skill`, `Mastery`, keyword search), bulk actions.
  - **SM-2 Spaced Repetition** flashcards (`Again`, `Good`, `Easy`) that always display the original source context sentence.
  - Exports: **UTF-8 BOM `.csv`**, styled **Excel `.xlsx`** (`exceljs`), and **Anki-ready `.txt` TSV**.

## Quick Start (Zero-Docker Local Mode)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and add `OPENROUTER_API_KEY` (from https://openrouter.ai/keys) and optionally `OPENROUTER_MODEL` (default `google/gemini-2.5-flash`) + `DEEPGRAM_API_KEY` for audio-only ASR.
   > Without `OPENROUTER_API_KEY`, the app still runs end-to-end with a local English–Vietnamese dictionary & deterministic fallback mode (Image OCR and Audio-only ASR require API keys).
3. **Start local PostgreSQL** (Option A: zero-Docker embedded PGlite; Option B: Docker Compose):
   ```bash
   # Option A — zero-Docker local Postgres server on localhost:5432
   npm run db:local

   # Option B — Docker Compose (PostgreSQL 16 + Redis 7 + MinIO)
   docker compose up -d
   ```
4. **Push schema & seed dictionary + demo user:**
   ```bash
   npx prisma db push
   npm run db:seed
   ```
   Demo credentials: `demo@ieltsvocab.app` / `demo1234`
5. **Start the app:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Quality Verification Commands
```bash
npm run typecheck   # tsc --noEmit (strict: true)
npm run lint        # ESLint
npm run test        # Vitest unit & component tests
npm run build       # Production Next.js build
```
