import ExcelJS from "exceljs";

export interface ExportVocabRow {
  term: string;
  ipa: string | null;
  pos: string | null;
  meaningVi: string | null;
  contextSentence: string;
  synonyms: string[];
  topic: string | null;
  exampleSentence: string | null;
  mastery?: string;
  deckName?: string | null;
  skill?: string | null;
}

const UTF8_BOM = "\uFEFF";

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (
    normalized.includes(",") ||
    normalized.includes('"') ||
    normalized.includes("\n")
  ) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

/**
 * Generates RFC 4180 CSV with UTF-8 BOM so Microsoft Excel renders Vietnamese
 * diacritics cleanly without mojibake.
 */
export function formatVocabsAsCsv(rows: ExportVocabRow[]): string {
  const headers = [
    "Term",
    "IPA",
    "POS",
    "Contextual Meaning (VI)",
    "Source Sentence",
    "Synonyms / Paraphrases",
    "Topic",
    "Additional Example",
    "Mastery",
    "Deck",
  ];

  const lines: string[] = [headers.map(escapeCsvCell).join(",")];

  for (const row of rows) {
    const cols = [
      row.term,
      row.ipa ?? "",
      row.pos ?? "",
      row.meaningVi ?? "",
      row.contextSentence,
      row.synonyms.join("; "),
      row.topic ?? "",
      row.exampleSentence ?? "",
      row.mastery ?? "",
      row.deckName ?? "",
    ];
    lines.push(cols.map(escapeCsvCell).join(","));
  }

  return UTF8_BOM + lines.join("\r\n");
}

function sanitizeTsvField(value: string): string {
  return value
    .replace(/\t/g, " ")
    .replace(/\r\n/g, "<br>")
    .replace(/\n/g, "<br>")
    .trim();
}

/**
 * Generates Anki-compatible Tab-Separated Values (.txt):
 * Front (Term + IPA + Context) \t Back (VI Meaning + Synonyms + Example) \t Tags (Topic)
 */
export function formatVocabsAsAnkiTsv(rows: ExportVocabRow[]): string {
  const lines: string[] = [];

  for (const row of rows) {
    const frontParts = [
      `<b>${row.term}</b>${row.ipa ? ` <i>${row.ipa}</i>` : ""}${row.pos ? ` (${row.pos})` : ""}`,
      row.contextSentence ? `<br><small>${row.contextSentence}</small>` : "",
    ];

    const backParts = [
      row.meaningVi ? `<b>${row.meaningVi}</b>` : "",
      row.synonyms.length > 0
        ? `<br>Synonyms: ${row.synonyms.join(", ")}`
        : "",
      row.exampleSentence
        ? `<br>Example: <i>${row.exampleSentence}</i>`
        : "",
    ];

    const tagSlug = (row.topic || "IELTS")
      .trim()
      .replace(/\s+/g, "_")
      .replace(/[^a-zA-Z0-9_-]/g, "");

    const front = sanitizeTsvField(frontParts.join(""));
    const back = sanitizeTsvField(backParts.join(""));
    const tags = sanitizeTsvField(`IELTS ${tagSlug}`);

    lines.push(`${front}\t${back}\t${tags}`);
  }

  return UTF8_BOM + lines.join("\n");
}

/**
 * Generates a styled Excel workbook (.xlsx) with frozen header, IELTS academic
 * palette, auto-fitted columns, and wrapped Vietnamese text.
 */
export async function formatVocabsAsXlsx(
  rows: ExportVocabRow[],
  sheetTitle = "IELTS Vocabulary"
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "IELTS ContextVocab";
  workbook.created = new Date();

  const safeSheetName = sheetTitle.replace(/[\\/*?:[\]]/g, "").slice(0, 31) || "Vocabulary";
  const sheet = workbook.addWorksheet(safeSheetName, {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = [
    { header: "Term / Phrase", key: "term", width: 22 },
    { header: "IPA", key: "ipa", width: 18 },
    { header: "POS", key: "pos", width: 14 },
    { header: "Contextual Meaning (VI)", key: "meaningVi", width: 32 },
    { header: "Source Context Sentence", key: "contextSentence", width: 46 },
    { header: "Synonyms / Paraphrases", key: "synonyms", width: 28 },
    { header: "Topic", key: "topic", width: 16 },
    { header: "Additional Example", key: "exampleSentence", width: 44 },
    { header: "Mastery", key: "mastery", width: 12 },
    { header: "Deck", key: "deckName", width: 22 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF312E81" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
  });

  rows.forEach((row, idx) => {
    const added = sheet.addRow({
      term: row.term,
      ipa: row.ipa ?? "",
      pos: row.pos ?? "",
      meaningVi: row.meaningVi ?? "",
      contextSentence: row.contextSentence,
      synonyms: row.synonyms.join(", "),
      topic: row.topic ?? "",
      exampleSentence: row.exampleSentence ?? "",
      mastery: row.mastery ?? "",
      deckName: row.deckName ?? "",
    });
    added.eachCell((cell) => {
      cell.alignment = { vertical: "top", horizontal: "left", wrapText: true };
      if (idx % 2 === 1) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }
    });
  });

  // Auto-fit column widths gently within sane min/max bounds
  sheet.columns.forEach((col) => {
    if (!col || !col.eachCell) return;
    let maxLen = typeof col.width === "number" ? col.width : 14;
    col.eachCell({ includeEmpty: false }, (cell) => {
      const text = String(cell.value ?? "");
      const longestLine = Math.max(...text.split("\n").map((l) => l.length), 0);
      maxLen = Math.max(maxLen, Math.min(54, longestLine + 3));
    });
    col.width = maxLen;
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
