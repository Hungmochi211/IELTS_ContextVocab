import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-helpers";
import { getDueSrsCards } from "@/services/vault.service";
import { previewSm2Intervals } from "@/lib/srs/sm2";
import { handleRouteError } from "@/lib/http";

export async function GET(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const url = new URL(req.url);
    const deckId = url.searchParams.get("deckId") || undefined;
    const cards = await getDueSrsCards(user.id, deckId);

    const enriched = cards.map((card) => ({
      ...card,
      intervalPreview: previewSm2Intervals({
        easeFactor: card.easeFactor,
        intervalDays: card.intervalDays,
        repetitions: card.repetitions,
      }),
    }));

    return NextResponse.json({
      count: enriched.length,
      cards: enriched,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
