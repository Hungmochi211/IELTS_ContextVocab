import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { createQuizSession } from "@/services/quiz.service";
import { handleRouteError } from "@/lib/http";

const generateQuizSchema = z.object({
  lessonId: z.string().min(1).optional(),
  deckId: z.string().min(1).optional(),
  types: z
    .array(z.enum(["MCQ", "CLOZE", "PARAPHRASE"]))
    .min(1)
    .default(["MCQ", "CLOZE", "PARAPHRASE"]),
  count: z.number().int().min(1).max(15).default(6),
});

export async function POST(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const body = await req.json();
    const parsed = generateQuizSchema.parse(body);
    const result = await createQuizSession(user.id, parsed);
    return NextResponse.json(
      {
        sessionId: result.session.id,
        session: result.session,
        questions: result.questions,
        source: result.source,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
