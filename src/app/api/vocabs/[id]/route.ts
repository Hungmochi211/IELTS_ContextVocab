import { NextResponse } from "next/server";
import { MasteryLevel } from "@prisma/client";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import {
  deleteOwnedVocab,
  updateOwnedVocab,
} from "@/services/vault.service";
import { handleRouteError } from "@/lib/http";

const updateVocabSchema = z.object({
  term: z.string().trim().min(1).max(200).optional(),
  ipa: z.string().max(120).nullable().optional(),
  pos: z.string().max(60).nullable().optional(),
  meaningVi: z.string().max(1000).nullable().optional(),
  contextSentence: z.string().trim().min(1).max(3000).optional(),
  synonyms: z.array(z.string().max(120)).max(8).optional(),
  topic: z.string().max(80).nullable().optional(),
  exampleSentence: z.string().max(1000).nullable().optional(),
  deckId: z.string().nullable().optional(),
  mastery: z.nativeEnum(MasteryLevel).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateVocabSchema.parse(body);
    const vocab = await updateOwnedVocab(user.id, id, parsed);
    return NextResponse.json({ vocab });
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
    await deleteOwnedVocab(user.id, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
