import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { gradeQuizSession } from "@/services/quiz.service";
import { handleRouteError } from "@/lib/http";

const submitQuizSchema = z.object({
  answers: z.record(
    z.string(),
    z.union([z.string(), z.record(z.string(), z.string())])
  ),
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
    const parsed = submitQuizSchema.parse(body);
    const graded = await gradeQuizSession(user.id, id, parsed.answers);
    return NextResponse.json(graded);
  } catch (err) {
    return handleRouteError(err);
  }
}
