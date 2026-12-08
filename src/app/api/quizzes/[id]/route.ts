import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { getOwnedQuizSession } from "@/services/quiz.service";
import { handleRouteError } from "@/lib/http";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const { id } = await context.params;
    const session = await getOwnedQuizSession(user.id, id);
    return NextResponse.json({ session });
  } catch (err) {
    return handleRouteError(err);
  }
}
