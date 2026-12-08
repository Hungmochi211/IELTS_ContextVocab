export interface TextToken {
  text: string;
  isWord: boolean;
  cleanWord: string;
  start: number;
  end: number;
}

/**
 * Tokenizes a paragraph or transcript segment into clickable word tokens and
 * preserved whitespace/punctuation tokens.
 */
export function tokenizeParagraph(text: string): TextToken[] {
  const tokens: TextToken[] = [];
  const regex = /([A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*)|([^A-Za-z0-9]+)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const isWord = Boolean(match[1]);
    tokens.push({
      text: raw,
      isWord,
      cleanWord: isWord ? raw.replace(/^['’-]+|['’-]+$/g, "").toLowerCase() : "",
      start: match.index,
      end: match.index + raw.length,
    });
  }

  return tokens;
}

/**
 * Snaps an arbitrary character range [start, end] cleanly to word boundaries
 * and strips leading/trailing punctuation (per spec.md Section 3 edge case).
 */
export function snapSelectionToWordBoundaries(
  fullText: string,
  startOffset: number,
  endOffset: number
): { term: string; start: number; end: number } {
  const len = fullText.length;
  let start = Math.max(0, Math.min(startOffset, endOffset));
  let end = Math.min(len, Math.max(startOffset, endOffset));

  const isWordChar = (ch: string | undefined) =>
    ch !== undefined && /[A-Za-z0-9'’-]/.test(ch);

  // Trim leading non-word chars inside selection first
  while (start < end && !isWordChar(fullText[start])) {
    start++;
  }
  // Trim trailing non-word chars inside selection
  while (end > start && !isWordChar(fullText[end - 1])) {
    end--;
  }

  if (start >= end) {
    return { term: "", start, end };
  }

  // Expand outward if selection cut through the middle of a word
  while (start > 0 && isWordChar(fullText[start - 1])) {
    start--;
  }
  while (end < len && isWordChar(fullText[end])) {
    end++;
  }

  const term = fullText
    .slice(start, end)
    .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return { term, start, end };
}

/**
 * Extracts the exact containing sentence around a selected character offset
 * within a paragraph. Preserves abbreviations like "Dr.", "Mr.", "e.g.", "U.S.".
 */
export function extractContextSentence(
  paragraph: string,
  focusOffset?: number,
  selectedTerm?: string
): string {
  const cleaned = paragraph.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";

  let anchor = focusOffset ?? -1;
  if (anchor < 0 && selectedTerm) {
    const idx = cleaned.toLowerCase().indexOf(selectedTerm.trim().toLowerCase());
    anchor = idx >= 0 ? idx : 0;
  }
  if (anchor < 0 || anchor >= cleaned.length) {
    anchor = 0;
  }

  // Split into sentences while avoiding common academic abbreviations
  const sentenceBoundaries: Array<{ start: number; end: number }> = [];
  const abbrevPattern = /\b(?:Dr|Mr|Mrs|Ms|Prof|St|vs|etc|e\.g|i\.e|Fig|No|U\.S|U\.K)\.$/i;

  let segStart = 0;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === "." || ch === "!" || ch === "?") {
      const next = cleaned[i + 1];
      const nextTwo = cleaned[i + 2];
      const before = cleaned.slice(Math.max(0, i - 8), i + 1);
      const isEnd =
        next === undefined ||
        (next === " " && (nextTwo === undefined || /[A-Z0-9"“‘(]/.test(nextTwo))) ||
        ((next === '"' || next === "”" || next === ")") &&
          (nextTwo === undefined || nextTwo === " "));

      if (isEnd && !(ch === "." && abbrevPattern.test(before))) {
        const endPos =
          next === '"' || next === "”" || next === ")" ? i + 2 : i + 1;
        sentenceBoundaries.push({ start: segStart, end: endPos });
        segStart = endPos;
        while (segStart < cleaned.length && cleaned[segStart] === " ") {
          segStart++;
        }
      }
    }
  }
  if (segStart < cleaned.length) {
    sentenceBoundaries.push({ start: segStart, end: cleaned.length });
  }

  const found =
    sentenceBoundaries.find((s) => anchor >= s.start && anchor <= s.end) ??
    sentenceBoundaries[0];

  return found ? cleaned.slice(found.start, found.end).trim() : cleaned;
}

/**
 * Splits a raw IELTS Reading passage into paragraphs, preserving optional
 * Markdown heading / paragraph label prefixes (e.g. **A**, **B**, ## Title).
 */
export interface ParsedParagraph {
  id: string;
  label: string | null;
  isHeading: boolean;
  text: string;
}

export function parseReadingPassage(rawContent: string): ParsedParagraph[] {
  const blocks = rawContent
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, index) => {
    const headingMatch = block.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch && headingMatch[1]) {
      return {
        id: `p-${index}`,
        label: null,
        isHeading: true,
        text: headingMatch[1].replace(/\*\*/g, "").trim(),
      };
    }

    // Detect IELTS paragraph label like "**A** Rapid..." or "A. Rapid..." or "A  Rapid..."
    const labelMatch = block.match(
      /^(?:\*\*([A-Z])\*\*|([A-Z])\.)\s+([\s\S]+)$/
    );
    if (labelMatch) {
      const label = (labelMatch[1] || labelMatch[2] || "").trim();
      const body = (labelMatch[3] || "").replace(/\*\*/g, "").trim();
      return {
        id: `p-${index}`,
        label,
        isHeading: false,
        text: body,
      };
    }

    return {
      id: `p-${index}`,
      label: null,
      isHeading: false,
      text: block.replace(/\*\*/g, "").trim(),
    };
  });
}
