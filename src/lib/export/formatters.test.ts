import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import {
  formatVocabsAsAnkiTsv,
  formatVocabsAsCsv,
  formatVocabsAsXlsx,
  type ExportVocabRow,
} from "./formatters";

const SAMPLE_ROWS: ExportVocabRow[] = [
  {
    term: "mitigate",
    ipa: "/ˈmɪt.ɪ.ɡeɪt/",
    pos: "v",
    meaningVi: 'giảm nhẹ, làm dịu bớt "tác động tiêu cực"',
    contextSentence:
      "To mitigate climate risks, cities must invest in resilient, low-carbon transit.",
    synonyms: ["alleviate", "lessen", "diminish"],
    topic: "Environment & Cities",
    exampleSentence: "Urban forests help mitigate extreme heat waves.",
    mastery: "LEARNING",
    deckName: "Cambridge 18",
  },
  {
    term: "bring about",
    ipa: "/brɪŋ əˈbaʊt/",
    pos: "phrasal verb",
    meaningVi: "gây ra\nmang lại sự thay đổi",
    contextSentence: "Automation can bring about structural shifts in employment.",
    synonyms: ["trigger", "induce"],
    topic: "Technology",
    exampleSentence: null,
    mastery: "NEW",
    deckName: "Tech",
  },
];

describe("Vocabulary Export Formatters", () => {
  it("generates UTF-8 BOM CSV preserving Vietnamese diacritics and RFC 4180 escaping", () => {
    const csv = formatVocabsAsCsv(SAMPLE_ROWS);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Term,IPA,POS,Contextual Meaning (VI)");
    // Quotes inside Vietnamese meaning should be doubled and enclosed
    expect(csv).toContain('"giảm nhẹ, làm dịu bớt ""tác động tiêu cực"""');
    // Embedded newline inside meaningVi should stay quoted
    expect(csv).toContain('"gây ra\nmang lại sự thay đổi"');
    expect(csv).toContain("alleviate; lessen; diminish");
  });

  it("generates Anki TSV with Front, Back, and Tags sanitized of raw tabs/newlines", () => {
    const tsv = formatVocabsAsAnkiTsv(SAMPLE_ROWS);
    expect(tsv.startsWith("\uFEFF")).toBe(true);
    const lines = tsv.slice(1).split("\n");
    expect(lines).toHaveLength(2);

    for (const line of lines) {
      const fields = line.split("\t");
      expect(fields).toHaveLength(3);
    }

    expect(lines[0]).toContain("<b>mitigate</b>");
    expect(lines[0]).toContain("/ˈmɪt.ɪ.ɡeɪt/");
    expect(lines[0]).toContain("IELTS Environment__Cities");
    expect(lines[1]).toContain("gây ra<br>mang lại sự thay đổi");
  });

  it("generates a valid styled .xlsx workbook readable back with Vietnamese characters intact", async () => {
    const buffer = await formatVocabsAsXlsx(SAMPLE_ROWS, "IELTS Export");
    expect(buffer.byteLength).toBeGreaterThan(1000);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(new Uint8Array(buffer).buffer);
    const sheet = wb.getWorksheet("IELTS Export");
    expect(sheet).toBeDefined();
    expect(sheet?.rowCount).toBe(3); // 1 header + 2 rows
    expect(sheet?.getRow(2).getCell(1).value).toBe("mitigate");
    expect(sheet?.getRow(2).getCell(4).value).toBe(
      'giảm nhẹ, làm dịu bớt "tác động tiêu cực"'
    );
    expect(sheet?.getRow(3).getCell(1).value).toBe("bring about");
  });
});
