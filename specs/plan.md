# Technical Architecture & Implementation Plan

## 1. Recommended Tech Stack
- **Framework:** Next.js 15+ (App Router) with TypeScript (`strict: true`)
- **UI & Styling:** Tailwind CSS + `shadcn/ui` + Lucide Icons
- **Database:** PostgreSQL + Prisma ORM
- **Cache / Tier-1 Dictionary:** Redis (Upstash or local Redis) + local seeded English-Vietnamese dictionary table in PostgreSQL for `<50ms` single-word hover lookup
- **Authentication:** Auth.js (NextAuth v5) — Credentials + Google OAuth
- **File Storage:** S3-compatible object storage (Cloudflare R2 / AWS S3 / MinIO for local dev) for uploaded audio and images
- **AI / ML Providers (Adapter Pattern in `src/lib/ai/`):**
  - **LLM & Vision OCR:** Google Gemini API (`gemini-2.5-flash` for fast OCR, contextual lookup, vocab table & quiz generation)
  - **Listening ASR + Diarization:** Deepgram Nova-2/3 (`diarize=true`, `utterances=true`) or AssemblyAI; fallback/self-hosted option: WhisperX microservice
- **Validation & Testing:** `zod`, `vitest`, `@testing-library/react`
- **Export Libraries:** `exceljs` (for `.xlsx`), native UTF-8 BOM serializer (for `.csv` and Anki `.txt`)

---

## 2. Database Schema (Prisma Conceptual Model)

```prisma
enum SkillType {
  READING
  LISTENING
}

enum LessonStatus {
  PROCESSING
  READY
  FAILED
}

enum MasteryLevel {
  NEW
  LEARNING
  MASTERED
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  password  String?
  createdAt DateTime @default(now())

  lessons   Lesson[]
  decks     Deck[]
  vocabs    VocabEntry[]
  quizzes   QuizSession[]
}

model Lesson {
  id           String       @id @default(cuid())
  userId       String
  title        String
  skill        SkillType
  topic        String?
  status       LessonStatus @default(READY)
  rawContent   String?      @db.Text // Full reading passage or raw transcript
  audioUrl     String?      // S3/R2 URL for Listening
  imageUrls    String[]     // S3/R2 URLs for Reading OCR uploads
  durationSec  Float?
  completedAt  DateTime?
  createdAt    DateTime     @default(now())

  user         User                 @relation(fields: [userId], references: [id], onDelete: Cascade)
  segments     TranscriptSegment[]
  vocabs       VocabEntry[]
}

model TranscriptSegment {
  id        String  @id @default(cuid())
  lessonId  String
  orderIdx  Int
  speaker   String  // e.g., "Speaker A", "Interviewer"
  startTime Float   // seconds
  endTime   Float   // seconds
  text      String  @db.Text

  lesson    Lesson  @relation(fields: [lessonId], references: [id], onDelete: Cascade)
  @@index([lessonId, orderIdx])
}

model Deck {
  id          String       @id @default(cuid())
  userId      String
  name        String
  description String?
  createdAt   DateTime     @default(now())

  user        User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  vocabs      VocabEntry[]
}

model VocabEntry {
  id              String       @id @default(cuid())
  userId          String
  lessonId        String?
  deckId          String?
  term            String
  normalizedTerm  String       // lowercase trimmed for dedup/search
  ipa             String?
  pos             String?      // n, v, adj, phrasal verb, collocation
  meaningVi       String?      @db.Text
  contextSentence String       @db.Text
  synonyms        String[]
  topic           String?
  exampleSentence String?      @db.Text
  isEnriched      Boolean      @default(false) // false when pinned in Test Mode before completion

  // SM-2 Spaced Repetition fields
  mastery         MasteryLevel @default(NEW)
  easeFactor      Float        @default(2.5)
  intervalDays    Int          @default(0)
  repetitions     Int          @default(0)
  nextReviewAt    DateTime     @default(now())

  createdAt       DateTime     @default(now())
  updatedAt       DateTime     @updatedAt

  user            User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  lesson          Lesson?      @relation(fields: [lessonId], references: [id], onDelete: SetNull)
  deck            Deck?        @relation(fields: [deckId], references: [id], onDelete: SetNull)

  @@index([userId, nextReviewAt])
  @@index([userId, normalizedTerm])
}

model DictionaryCache {
  word      String   @id // lowercase single word
  ipa       String?
  pos       String?
  meaningVi String   @db.Text
  updatedAt DateTime @updatedAt
}

model QuizSession {
  id          String   @id @default(cuid())
  userId      String
  lessonId    String?
  deckId      String?
  questions   Json     // Structured array of MC, Cloze, ParaphraseMatch
  score       Int?
  total       Int
  completedAt DateTime?
  createdAt   DateTime @default(now())

  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

---

## 3. Core API Contracts

### Import & Lessons
- `POST /api/lessons/reading/text` — Create Reading lesson from raw text.
- `POST /api/lessons/reading/ocr` — Upload 1+ images -> Vision LLM extracts clean Markdown -> returns preview text (or saves lesson).
- `POST /api/lessons/listening` — Multipart upload audio (+ optional transcript text) -> creates Lesson with `PROCESSING` status -> triggers diarization/alignment job -> returns `lessonId`.
- `GET /api/lessons/:id` — Returns lesson details, ordered `segments`, and saved/pinned `vocabs`.
- `PATCH /api/lessons/:id/segments` — Update speaker labels or transcript text.

### Lookup & Vocab Capture
- `GET /api/lookup/quick?word=<term>` — **Tier 1 (<50ms)**: Lookup single word in `DictionaryCache` / Redis.
- `POST /api/lookup/context` — **Tier 2 (LLM)**: Body `{ term, contextSentence }`. Returns `{ ipa, pos, meaningVi, synonyms, topic, exampleSentence }`. Cached by hash of `(normalizedTerm, contextSentence)`.
- `POST /api/lessons/:id/vocabs` — Pin (Test Mode, `isEnriched: false`) or Save (Study Mode, `isEnriched: true`) a term.
- `POST /api/lessons/:id/complete` — Batch-enrich all `isEnriched: false` terms for the lesson via LLM, set `completedAt`, and return the full Vocabulary Table.

### Practice, SRS & Export
- `POST /api/quizzes/generate` — Body `{ lessonId?, deckId?, types: ["MCQ", "CLOZE", "PARAPHRASE"], count }`. Calls LLM to generate exercises and stores `QuizSession`.
- `POST /api/quizzes/:id/submit` — Grades answers, updates `QuizSession.score`, resets/shortens SRS interval for missed words.
- `GET /api/vocabs` — Filterable list (`deckId`, `topic`, `skill`, `mastery`, `q`).
- `GET /api/srs/due` — Fetch due cards (`nextReviewAt <= now`).
- `POST /api/srs/review` — Body `{ vocabId, rating: "AGAIN" | "GOOD" | "EASY" }`. Applies SM-2 formula.
- `GET /api/vocabs/export?format=csv|xlsx|anki&deckId=...` — Streams downloadable file with proper `Content-Disposition` headers.

---

## 4. AI Prompt & Parsing Strategy
- **OCR Prompt:** *"Extract the IELTS reading passage verbatim into clean Markdown. Preserve paragraph headings/labels (A, B, C). If the page has two columns, read the left column completely before the right column. Remove page numbers, running headers, and exam footers."*
- **Batch Vocab Enrichment Prompt:** Send array of `{ id, term, contextSentence }`. Require JSON array response matching Zod schema:
  `z.array(z.object({ id: z.string(), ipa: z.string(), pos: z.string(), meaningVi: z.string(), synonyms: z.array(z.string()).min(1).max(4), topic: z.string(), exampleSentence: z.string() }))`.
- **Quiz Generation Prompt:** Instruct LLM that for `CLOZE` questions, the sentence MUST be newly written (never copy `contextSentence` verbatim) and match IELTS Band 6.5–8.0 academic register.

---

## 5. Phased Delivery Strategy
- **Phase 1 (MVP — Reading End-to-End):** Auth, Reading Text + Image OCR import, Study/Test Mode workspace, Tier-1/Tier-2 lookup, Complete Lesson AI Vocab Table.
- **Phase 2 (Listening — Language Reactor Style):** Audio upload, ASR + Speaker Diarization, Forced Alignment for user-provided transcripts, synchronized audio-transcript player.
- **Phase 3 (Practice Engine):** Dynamic MCQ, New-Context Cloze, and Paraphrase Matching quizzes + grading.
- **Phase 4 (Retention & Portability):** Decks, Vault filters, SM-2 SRS review queue, CSV/XLSX/Anki export.
