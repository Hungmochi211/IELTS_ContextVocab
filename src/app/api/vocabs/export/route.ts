import { NextResponse } from "next/server";
import { MasteryLevel, SkillType } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { listFilteredVocabs } from "@/services/vault.service";
import {
  formatVocabsAsAnkiTsv,
  formatVocabsAsCsv,
  formatVocabsAsXlsx,
} from "@/lib/export/formatters";
import { handleRouteError } from "@/lib/http";

const exportQuerySchema = z.object({
  format: z.enum(["csv", "xlsx", "anki"]).default("csv"),
  deckId: z.string().optional(),
  lessonId: z.string().optional(),
  topic: z.string().optional(),
  skill: z.nativeEnum(SkillType).optional(),
  mastery: z.nativeEnum(MasteryLevel).optional(),
  q: z.string().optional(),
});

export async function GET(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const url = new URL(req.url);
    const parsed = exportQuerySchema.parse({
      format: url.searchParams.get("format") || "csv",
      deckId: url.searchParams.get("deckId") || undefined,
      lessonId: url.searchParams.get("lessonId") || undefined,
      topic: url.searchParams.get("topic") || undefined,
      skill: url.searchParams.get("skill") || undefined,
      mastery: url.searchParams.get("mastery") || undefined,
      q: url.searchParams.get("q") || undefined,
    });

    const vocabs = await listFilteredVocabs(user.id, parsed);
    const rows = vocabs.map((v) => ({
      term: v.term,
      ipa: v.ipa,
      pos: v.pos,
      meaningVi: v.meaningVi,
      contextSentence: v.contextSentence,
      synonyms: v.synonyms,
      topic: v.topic,
      exampleSentence: v.exampleSentence,
      mastery: v.mastery,
      deckName: v.deck?.name ?? null,
      skill: v.lesson?.skill ?? null,
    }));

    const stamp = new Date().toISOString().slice(0, 10);

    if (parsed.format === "xlsx") {
      const buffer = await formatVocabsAsXlsx(rows);
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="ielts-vocab-${stamp}.xlsx"`,
        },
      });
    }

    if (parsed.format === "anki") {
      const tsv = formatVocabsAsAnkiTsv(rows);
      return new NextResponse(tsv, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `attachment; filename="ielts-vocab-anki-${stamp}.txt"`,
        },
      });
    }

    const csv = formatVocabsAsCsv(rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="ielts-vocab-${stamp}.csv"`,
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
