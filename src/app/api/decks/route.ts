import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { createUserDeck, listUserDecks } from "@/services/vault.service";
import { handleRouteError } from "@/lib/http";

const createDeckSchema = z.object({
  name: z.string().trim().min(1, "Deck name is required").max(120),
  description: z.string().trim().max(400).optional(),
});

export async function GET() {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const decks = await listUserDecks(user.id);
    return NextResponse.json({ decks });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const body = await req.json();
    const parsed = createDeckSchema.parse(body);
    const deck = await createUserDeck(user.id, parsed);
    return NextResponse.json({ deck }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
