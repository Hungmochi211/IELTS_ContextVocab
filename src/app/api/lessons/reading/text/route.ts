import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { createReadingTextLesson } from "@/services/lesson.service";
import { handleRouteError } from "@/lib/http";

const readingTextSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(200),
  content: z
    .string()
    .trim()
    .min(20, "Passage content must be at least 20 characters")
    .max(50000),
  topic: z.string().trim().max(80).optional(),
  imageUrls: z.array(z.string()).optional(),
  enablePreHighlight: z.boolean().optional(),
});

export async function POST(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const body = await req.json();
    const parsed = readingTextSchema.parse(body);
    const lesson = await createReadingTextLesson(user.id, parsed);
    return NextResponse.json({ lesson }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
