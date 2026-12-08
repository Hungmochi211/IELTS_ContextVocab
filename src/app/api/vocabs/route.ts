import { NextResponse } from "next/server";
import { MasteryLevel, SkillType } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import {
  bulkAssignVocabsToDeck,
  bulkDeleteVocabs,
  listFilteredVocabs,
} from "@/services/vault.service";
import { handleRouteError } from "@/lib/http";

const filterQuerySchema = z.object({
  deckId: z.string().optional(),
  lessonId: z.string().optional(),
  topic: z.string().optional(),
  skill: z.nativeEnum(SkillType).optional(),
  mastery: z.nativeEnum(MasteryLevel).optional(),
  q: z.string().optional(),
});

const bulkAssignSchema = z.object({
  vocabIds: z.array(z.string().min(1)).min(1),
  deckId: z.string().nullable(),
});

const bulkDeleteSchema = z.object({
  vocabIds: z.array(z.string().min(1)).min(1),
});

export async function GET(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const url = new URL(req.url);
    const raw = {
      deckId: url.searchParams.get("deckId") || undefined,
      lessonId: url.searchParams.get("lessonId") || undefined,
      topic: url.searchParams.get("topic") || undefined,
      skill: url.searchParams.get("skill") || undefined,
      mastery: url.searchParams.get("mastery") || undefined,
      q: url.searchParams.get("q") || undefined,
    };
    const parsed = filterQuerySchema.parse(raw);
    const vocabs = await listFilteredVocabs(user.id, parsed);
    return NextResponse.json({ vocabs });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const body = await req.json();
    const parsed = bulkAssignSchema.parse(body);
    const count = await bulkAssignVocabsToDeck(
      user.id,
      parsed.vocabIds,
      parsed.deckId
    );
    return NextResponse.json({ updatedCount: count });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const body = await req.json();
    const parsed = bulkDeleteSchema.parse(body);
    const count = await bulkDeleteVocabs(user.id, parsed.vocabIds);
    return NextResponse.json({ deletedCount: count });
  } catch (err) {
    return handleRouteError(err);
  }
}
