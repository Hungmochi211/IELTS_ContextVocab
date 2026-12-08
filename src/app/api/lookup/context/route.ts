import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { contextualLookup } from "@/services/lookup.service";
import { handleRouteError } from "@/lib/http";

const contextLookupSchema = z.object({
  term: z.string().trim().min(1, "Term is required").max(200),
  contextSentence: z
    .string()
    .trim()
    .min(1, "Context sentence is required")
    .max(3000),
});

export async function POST(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const body = await req.json();
    const parsed = contextLookupSchema.parse(body);
    const result = await contextualLookup(parsed);
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
