# Functional Specification — IELTS Contextual Vocabulary Web App

## 1. Overview & User Journey
The application enables IELTS learners to import their own Reading or Listening materials, interact with unfamiliar words/phrases in context, automatically build rich IELTS vocabulary tables via AI, practice with dynamically generated exercises, and retain vocabulary long-term using Spaced Repetition (SRS) and portable exports.

### End-to-End Flow
```
Auth (Login/Register)
  -> Import Hub (Reading: Text/Image | Listening: Audio +/- Transcript)
  -> Learning Workspace (Toggle: Study Mode [default] / Test Mode)
       - Reading: Clean IELTS passage layout + hover/select phrases
       - Listening: Audio player synced with speaker-diarized transcript segments
  -> Complete Lesson
  -> AI Vocabulary Summary Table (Term, IPA, POS, Contextual VI Meaning, Context Sentence, Synonyms/Paraphrases, Topic, Example)
  -> Dynamic Practice Hub (Multiple Choice, New-Context Cloze, Paraphrase Matching)
  -> Personal Vocab Vault (Decks, Filters, SM-2 SRS Review, Export CSV/XLSX/Anki)
```

---

## 2. Functional Requirements

### FR-01: Authentication & User Profile
- Users can register and sign in via Email/Password or OAuth (Google).
- Authenticated users have isolated workspaces for lessons, decks, saved vocabulary, and review progress.

### FR-02: Multi-Source Content Import
#### FR-02.1: Reading Import
- **Raw Text Import:** Users paste an IELTS passage with title and optional topic tag. System preserves paragraph breaks (`A`, `B`, `C`, etc.).
- **Image Import (OCR via Vision LLM):** Users upload 1 or more photos/screenshots of printed IELTS passages (e.g., Cambridge IELTS books).
  - System uses a Multimodal LLM (e.g., Gemini Flash) to extract clean Markdown text.
  - Must handle 2-column book layouts properly without merging columns, and strip page numbers, headers, and footers.
  - Users can preview and lightly edit the extracted text before saving the lesson.

#### FR-02.2: Listening Import (Language Reactor Style)
- **Audio Only (No Transcript):**
  - Users upload an audio file (`.mp3`, `.wav`, `.m4a`).
  - System runs **Speech-to-Text + Speaker Diarization** to generate timestamped segments grouped by speaker (`Speaker A`, `Speaker B`, etc.) with `startTime` and `endTime` (in seconds).
- **Audio + Existing Transcript:**
  - Users upload an audio file and paste/upload the transcript.
  - System runs **Forced Alignment** (or ASR-to-transcript alignment) to map accurate `startTime`/`endTime` timestamps and speaker turns onto the user's transcript.
- **Editable Segments:** Users can rename speaker labels (e.g., `Speaker A` -> `Interviewer`) or fix minor typos in transcript segments.

### FR-03: Interactive Learning Workspace
#### FR-03.1: Study Mode vs. Test Mode Toggle
- A persistent toggle switch in the workspace header lets users switch between:
  - **Study Mode (Default):** Hovering over a single word shows an instant lightweight tooltip (Tier 1). Selecting a multi-word phrase (e.g., phrasal verb, collocation, idiom) or clicking "Contextual AI" triggers a contextual explanation popover (Tier 2) with a one-click **"Save to Lesson Vocab"** button.
  - **Test Mode:** Disables all translation/definition popups. Clicking a word or highlighting a phrase silently pins/highlights it (`PinnedItem`) along with its containing sentence, incrementing a subtle badge counter.

#### FR-03.2: Listening Synchronized Playback
- Clicking any transcript segment seeks the audio player directly to `segment.startTime` and plays.
- Active segment auto-highlights as audio progresses; optional "Auto-scroll" and "Loop current segment" controls for shadowing.
- Playback speed control (`0.75x`, `1.0x`, `1.25x`, `1.5x`).

#### FR-03.3: Optional AI Pre-Highlighting (Background Enrichment)
- Upon lesson creation, an optional background job identifies 10–20 high-value IELTS academic words/collocations in the passage/transcript and pre-caches their contextual meanings so hovering/clicking them feels instant.

### FR-04: Lesson Completion & AI Vocabulary Table
- When the user clicks **"Complete Lesson"**:
  - All pinned/saved words and phrases from the lesson (along with their exact `context_sentence`) are batch-processed by the LLM (skipping items already analyzed in Study Mode).
  - System displays a structured **Vocabulary Table** containing:
    1. **English Term / Phrase** (`term`)
    2. **Phonetic Transcription** (`ipa`) + Audio pronunciation (Web Speech API / TTS)
    3. **Part of Speech** (`pos`, e.g., `n`, `v`, `adj`, `phrasal verb`, `collocation`)
    4. **Contextual Vietnamese Meaning** (`meaningVi` — strictly accurate to `context_sentence`)
    5. **Source Sentence** (`contextSentence` — highlighted term inside original text)
    6. **Synonyms / IELTS Paraphrases** (`synonyms: string[]`)
    7. **Topic** (`topic`, e.g., `Environment`, `Education`, `Technology`)
    8. **Additional Example** (`exampleSentence`)
- Users can inline-edit any field, remove unwanted items, and save the batch into a new or existing **Deck**.

### FR-05: Dynamic Practice Exercises
Generated dynamically by AI from the lesson's vocabulary list (or any selected Deck):
1. **Multiple Choice (Contextual Meaning):** Given a sentence or definition, pick the right term/meaning among 4 plausible IELTS distractors.
2. **Fill-in-the-Blank in a NEW Context (Cloze):** AI generates a *brand-new* IELTS-style sentence (different from `context_sentence` to prevent rote memorization) with a blank for the target term.
3. **Paraphrase Matching:** Match 4–6 target terms/phrases on the left with their IELTS academic paraphrases/synonyms on the right.
- After submitting an exercise set, users see their score, explanations for wrong answers, and incorrect terms are automatically flagged for earlier SRS review.

### FR-06: Personal Vocabulary Vault, SRS & Export
- **Decks & Organization:** Group saved vocabulary into reusable Decks (by lesson, Cambridge test, or custom theme).
- **Search & Multi-Filter:** Filter by `Deck`, `Topic`, `Skill (Reading/Listening)`, `Mastery Status (New / Learning / Mastered)`, and keyword search.
- **Spaced Repetition (SM-2):**
  - Dedicated "Review Due Cards" queue showing terms where `nextReviewAt <= now`.
  - Flip-card or quick-recall interface with rating buttons: **Again (Hard)**, **Good (Medium)**, **Easy (Mastered)** updating `easeFactor`, `intervalDays`, `repetitions`, and `nextReviewAt`.
- **Export:**
  - **CSV (`.csv`)** with UTF-8 BOM (so Excel opens Vietnamese characters cleanly).
  - **Excel (`.xlsx`)** with formatted headers and auto-fitted columns.
  - **Anki-compatible TSV/CSV (`.txt` / `.csv`)** formatted as `Front (Term + IPA + Context) \t Back (VI Meaning + Synonyms + Example) \t Tags (Topic)`.

---

## 3. Non-Functional Requirements & Edge Cases
- **Multi-word Selection Edge Case:** Selecting across punctuation or partial words should snap cleanly to word boundaries.
- **Duplicate Terms:** If a user saves the same term from two different lessons, allow storing separate context entries or appending the new context sentence rather than silently losing the new context.
- **Long Audio / Long Passages:** Chunk LLM prompts safely (e.g., max 15–20 vocab items per batch call) to avoid output truncation.
- **Responsive UI:** Fully usable on desktop (primary) and tablet/mobile viewports.
