import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { submitSrsReview } from "@/services/vault.service";
import { handleRouteError } from "@/lib/http";

const srsReviewSchema = z.object({
  vocabId: z.string().min(1, "vocabId is required"),
  rating: z.enum(["AGAIN", "GOOD", "EASY"]),
});

export async function POST(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const body = await req.json();
    const parsed = srsReviewSchema.parse(body);
    const result = await submitSrsReview(
      user.id,
      parsed.vocabId,
      parsed.rating
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
