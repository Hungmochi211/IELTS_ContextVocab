import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { completeLessonAndEnrich } from "@/services/lesson.service";
import { handleRouteError } from "@/lib/http";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const { id } = await context.params;
    const result = await completeLessonAndEnrich(user.id, id);
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
