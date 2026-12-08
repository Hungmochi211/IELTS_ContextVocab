import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import {
  deleteOwnedLesson,
  getOwnedLesson,
} from "@/services/lesson.service";
import { handleRouteError } from "@/lib/http";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const { id } = await context.params;
    const lesson = await getOwnedLesson(user.id, id);
    return NextResponse.json({ lesson });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const { id } = await context.params;
    await deleteOwnedLesson(user.id, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
