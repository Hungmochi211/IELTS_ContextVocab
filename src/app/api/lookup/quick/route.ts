import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { quickSingleWordLookup } from "@/services/lookup.service";
import { handleRouteError } from "@/lib/http";

const querySchema = z.object({
  word: z
    .string()
    .trim()
    .min(1, "Query parameter 'word' is required.")
    .max(60)
    .refine((w) => !/\s/.test(w), {
      message: "Tier-1 quick lookup only supports single words.",
    }),
});

export async function GET(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const url = new URL(req.url);
    const wordParam = url.searchParams.get("word") ?? "";
    const parsed = querySchema.parse({ word: wordParam });

    const start = performance.now();
    const entry = await quickSingleWordLookup(parsed.word);
    const latencyMs = Number((performance.now() - start).toFixed(1));

    if (!entry) {
      return NextResponse.json(
        {
          found: false,
          word: parsed.word.toLowerCase(),
          latencyMs,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      found: true,
      ...entry,
      latencyMs,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
