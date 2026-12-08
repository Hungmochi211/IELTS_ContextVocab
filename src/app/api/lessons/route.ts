import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { listUserLessons } from "@/services/lesson.service";
import { handleRouteError } from "@/lib/http";

export async function GET() {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const lessons = await listUserLessons(user.id);
    return NextResponse.json({ lessons });
  } catch (err) {
    return handleRouteError(err);
  }
}
