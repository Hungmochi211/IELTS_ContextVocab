import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { updateOwnedSegments } from "@/services/lesson.service";
import { handleRouteError } from "@/lib/http";

const patchSegmentsSchema = z
  .object({
    segments: z
      .array(
        z.object({
          id: z.string().min(1),
          speaker: z.string().trim().min(1).max(60).optional(),
          text: z.string().trim().min(1).max(5000).optional(),
        })
      )
      .optional(),
    renameSpeaker: z
      .object({
        from: z.string().trim().min(1).max(60),
        to: z.string().trim().min(1).max(60),
      })
      .optional(),
  })
  .refine(
    (data) => Boolean(data.renameSpeaker) || Boolean(data.segments?.length),
    { message: "Provide segments or renameSpeaker to update." }
  );

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = patchSegmentsSchema.parse(body);
    const segments = await updateOwnedSegments(user.id, id, parsed);
    return NextResponse.json({ segments });
  } catch (err) {
    return handleRouteError(err);
  }
}
