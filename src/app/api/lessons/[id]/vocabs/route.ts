import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { saveOrPinLessonVocab } from "@/services/lesson.service";
import { handleRouteError } from "@/lib/http";

const saveLessonVocabSchema = z.object({
  term: z.string().trim().min(1, "Term is required").max(200),
  contextSentence: z
    .string()
    .trim()
    .min(1, "Context sentence is required")
    .max(3000),
  mode: z.enum(["STUDY", "TEST"]).default("STUDY"),
  deckId: z.string().nullable().optional(),
  ipa: z.string().max(120).nullable().optional(),
  pos: z.string().max(60).nullable().optional(),
  meaningVi: z.string().max(1000).nullable().optional(),
  synonyms: z.array(z.string().max(120)).max(8).optional(),
  topic: z.string().max(80).nullable().optional(),
  exampleSentence: z.string().max(1000).nullable().optional(),
  isEnriched: z.boolean().optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = saveLessonVocabSchema.parse(body);
    const vocab = await saveOrPinLessonVocab(user.id, id, parsed);
    return NextResponse.json({ vocab }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
