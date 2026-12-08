import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth-helpers";
import { deleteUserDeck, updateUserDeck } from "@/services/vault.service";
import { handleRouteError } from "@/lib/http";

const updateDeckSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(400).nullable().optional(),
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
    const parsed = updateDeckSchema.parse(body);
    const deck = await updateUserDeck(user.id, id, parsed);
    return NextResponse.json({ deck });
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
    await deleteUserDeck(user.id, id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
