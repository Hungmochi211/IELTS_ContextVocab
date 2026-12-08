# Implementation Tasks — IELTS Contextual Vocabulary Web App

Execute tasks sequentially within each phase. Mark `[x]` only after type-checking (`tsc --noEmit`) and relevant tests pass.

---

## Phase 0: Project Foundation & Infrastructure
- [x] **T0.1** Initialize Next.js (App Router, TypeScript strict), Tailwind CSS, `shadcn/ui`, ESLint, and Vitest.
- [x] **T0.2** Configure PostgreSQL + Prisma ORM with the schema defined in `plan.md` (`User`, `Lesson`, `TranscriptSegment`, `Deck`, `VocabEntry`, `DictionaryCache`, `QuizSession`) and run initial migration.
- [x] **T0.3** Set up Auth.js (NextAuth v5) with Credentials + Google OAuth and middleware protecting `/app/*` and `/api/*`.
- [x] **T0.4** Configure S3/R2 storage utility (`src/lib/storage.ts`) with MIME/size validation for images (<=10MB) and audio (<=50MB).
- [x] **T0.5** Create AI provider adapter layer (`src/lib/ai/`) with Gemini client, `zod` structured output parser, and retry helper.
- [x] **T0.6** Seed `DictionaryCache` table with a base English-Vietnamese dictionary dataset (or fallback dictionary loader) for `<50ms` Tier-1 hover lookups.

---

## Phase 1: Reading Import & Interactive Workspace (MVP)
- [x] **T1.1** Build `POST /api/lessons/reading/text` to create a Reading lesson with paragraph preservation.
- [x] **T1.2** Build `POST /api/lessons/reading/ocr` using Gemini Vision to extract clean Markdown from uploaded book/exam images (handling 2-column layouts).
- [x] **T1.3** Build Import Hub UI (`/import`) with tabs for Reading (Paste Text / Upload Images + editable preview).
- [x] **T1.4** Build Tier-1 quick lookup endpoint `GET /api/lookup/quick` and Tier-2 contextual lookup endpoint `POST /api/lookup/context` with DB/Redis caching.
- [x] **T1.5** Build `POST /api/lessons/:id/vocabs` to save (Study Mode) or silently pin (Test Mode) words/phrases along with auto-extracted `contextSentence`.
- [x] **T1.6** Build Reading Workspace UI (`/lessons/[id]`):
  - Clean IELTS passage renderer with tokenized words and multi-word text selection handler.
  - Persistent **Study Mode / Test Mode** toggle switch.
  - Instant hover tooltip (Tier 1) + multi-word contextual popover with "Save" button (Tier 2) in Study Mode.
  - Silent highlight/pin behavior with counter badge in Test Mode.
- [x] **T1.7** Build `POST /api/lessons/:id/complete` for batch AI enrichment of pinned terms and render the **Post-Lesson Vocabulary Table** (inline editable + assign to Deck).

---

## Phase 2: Listening Import & Language Reactor-Style Player
- [x] **T2.1** Integrate ASR + Speaker Diarization service (Deepgram / AssemblyAI / WhisperX adapter) in `src/lib/ai/audio.ts` returning `{ speaker, startTime, endTime, text }[]`.
- [x] **T2.2** Implement transcript alignment flow when the user supplies both audio and an existing transcript (Forced Alignment / ASR-to-transcript timestamp mapping).
- [x] **T2.3** Build `POST /api/lessons/listening` (async processing status `PROCESSING -> READY/FAILED`) and polling endpoint `GET /api/lessons/:id`.
- [x] **T2.4** Extend Import Hub UI (`/import`) with Listening tab (Audio upload + optional transcript textarea + processing progress indicator).
- [x] **T2.5** Build Synchronized Listening Workspace UI:
  - Audio player with play/pause, seek bar, playback speed (`0.75x–1.5x`), and loop-segment toggle.
  - Speaker-grouped transcript list where clicking any segment seeks audio to `startTime` and active segment auto-highlights/scrolls.
  - Reuse Study/Test Mode hover, multi-word selection, and Pin/Save mechanics inside transcript segments.
  - Inline speaker rename (`Speaker A` -> custom name) via `PATCH /api/lessons/:id/segments`.

---

## Phase 3: Dynamic IELTS Practice Exercises
- [x] **T3.1** Build `POST /api/quizzes/generate` with Zod-validated LLM prompts for 3 question types:
  - `MCQ` (Contextual meaning with 4 IELTS distractors)
  - `CLOZE` (Fill-in-the-blank in a newly generated sentence)
  - `PARAPHRASE` (Match terms with IELTS academic synonyms/paraphrases)
- [x] **T3.2** Build `POST /api/quizzes/:id/submit` to grade attempts, store results, and flag missed words for earlier SRS review.
- [x] **T3.3** Build Practice UI (`/practice/[sessionId]`) with interactive question components, instant or end-of-quiz feedback, and review summary.

---

## Phase 4: Vocabulary Vault, Spaced Repetition (SRS) & Export
- [x] **T4.1** Implement SM-2 scheduling algorithm in `src/lib/srs/sm2.ts` and write comprehensive unit tests (`vitest`).
- [x] **T4.2** Build Vault & Deck CRUD APIs (`GET/POST/PATCH/DELETE /api/decks`, `GET/PATCH/DELETE /api/vocabs` with filters: `deckId`, `topic`, `skill`, `mastery`, `q`).
- [x] **T4.3** Build SRS endpoints (`GET /api/srs/due`, `POST /api/srs/review`) and Flashcard Review UI (`/review`) with `Again / Good / Easy` ratings and Web Speech pronunciation.
- [x] **T4.4** Implement Export service (`src/lib/export/`) supporting:
  - UTF-8 BOM `.csv`
  - Styled `.xlsx` (using `exceljs`)
  - Anki-ready `.txt` (tab-separated Front/Back/Tags)
  - Unit tests verifying special Vietnamese characters and escaping.
- [x] **T4.5** Build Vocabulary Vault UI (`/vault`) with Deck sidebar, multi-filter toolbar, bulk actions, and Export dropdown.

---

## Phase 5: Polish & Quality Gate
- [x] **T5.1** Add optional background AI pre-extraction of 10–20 key IELTS collocations upon lesson creation.
- [x] **T5.2** Verify ownership/authorization checks across all API routes.
- [x] **T5.3** Run full verification: `npm run lint`, `npx tsc --noEmit`, `npm run test`, and manual E2E walkthrough of Reading, Listening, Quiz, SRS, and Export.
