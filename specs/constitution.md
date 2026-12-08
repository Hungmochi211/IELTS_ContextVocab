# Project Constitution — IELTS Contextual Vocabulary Web App

## 1. Core Identity & Product Philosophy
- **Product Name:** IELTS ContextVocab (working title)
- **Core Purpose:** An active-immersion vocabulary learning web app tailored for IELTS Reading and Listening. It bridges the gap between free-form content import (Language Reactor / Readlang style) and IELTS-focused contextual AI analysis (collocations, phrasal verbs, paraphrasing, and dynamic exercises).
- **Non-Negotiable UX Rule:** Vocabulary is **never** learned in isolation. Every saved term MUST retain its exact source sentence (`context_sentence`) and source lesson reference.

## 2. Engineering & Architectural Principles
1. **Spec-Driven Development:** No feature code may be written unless it maps to a requirement in `spec.md` and a task in `tasks.md`.
2. **Type Safety End-to-End:** Strict TypeScript (`strict: true`) across frontend, backend API routes, database models (Prisma), and LLM JSON outputs (validated via `zod`).
3. **2-Tier Lookup Latency Discipline (Critical):**
   - **Tier 1 (Single-word Hover):** MUST resolve in `< 100ms` via local/cached dictionary data (DB or Redis). NEVER call an LLM on single-word mouse hover.
   - **Tier 2 (Multi-word Selection / Contextual Save):** Calls LLM with `{selectedText, contextSentence}` and caches the result to prevent duplicate token spend.
4. **Structured AI Outputs Only:** Every LLM call (OCR extraction, contextual meaning, vocabulary table generation, quiz generation) MUST request structured JSON and be parsed through a strict `zod` schema with retry/fallback handling.
5. **Graceful Async Pipelines:** Audio transcription, speaker diarization, forced alignment, and image OCR MUST run asynchronously (or via streaming/status polling) with clear UI loading states—never blocking the main thread or causing HTTP gateway timeouts.
6. **Mode Isolation (Study vs. Test Mode):**
   - In **Test Mode**, the frontend MUST NOT fetch or reveal translations/definitions during reading or listening. Interactions only record `PinnedSpan` coordinates/text silently.
   - In **Study Mode**, instant hover and contextual AI popups are enabled.

## 3. Code Quality & Security Standards
- **Authentication & Authorization:** All user-owned resources (`Lesson`, `SavedVocab`, `Deck`, `QuizAttempt`, `ReviewLog`) MUST enforce strict ownership checks (`userId === session.user.id`) on every read/write/delete endpoint.
- **File Upload Safety:** Validate MIME types and file sizes server-side:
  - Images: `.jpg`, `.jpeg`, `.png`, `.webp` (max 10 MB per image).
  - Audio: `.mp3`, `.wav`, `.m4a`, `.ogg` (max 50 MB per file).
- **API Keys & Secrets:** Never expose LLM, ASR, or storage API keys to the client bundle. All third-party AI calls MUST run server-side.
- **Clean Architecture:** Separate business logic (`src/services/`), AI prompt/provider adapters (`src/lib/ai/`), database access (`src/lib/db/`), and UI components (`src/components/`).

## 4. Testing & Verification Rules
- Every API route must have input validation (`zod`) and proper HTTP status codes (`400`, `401`, `403`, `404`, `422`, `500`).
- Core algorithms—especially **SM-2 Spaced Repetition scheduling**, **Export formatters (CSV/XLSX/Anki)**, and **LLM JSON schema validators**—MUST have unit tests (Vitest).
- No task in `tasks.md` is considered done until `tsc --noEmit` and relevant tests pass cleanly.
