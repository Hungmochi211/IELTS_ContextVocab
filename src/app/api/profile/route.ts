import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth-helpers";
import { handleRouteError } from "@/lib/http";
import { LOCALE_COOKIE } from "@/lib/i18n/dictionaries";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Display name must be at least 2 characters").max(80).optional(),
  bio: z.string().trim().max(300).nullable().optional(),
  image: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) =>
        val === "" ||
        val.startsWith("https://") ||
        val.startsWith("http://") ||
        val.startsWith("/"),
      { message: "Avatar URL must be a valid http(s) URL." }
    )
    .nullable()
    .optional(),
  targetBand: z
    .number()
    .min(4.0)
    .max(9.0)
    .refine((v) => Math.round(v * 2) === v * 2, {
      message: "Target Band must be in 0.5 increments (e.g., 6.5, 7.0, 7.5).",
    })
    .nullable()
    .optional(),
  dailyReviewGoal: z.number().int().min(5).max(200).optional(),
  preferredLocale: z.enum(["vi", "en"]).optional(),
  ttsAccent: z.enum(["en-GB", "en-US"]).optional(),
});

export async function GET() {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const now = new Date();
    const [
      dbUser,
      totalLessons,
      completedLessons,
      totalVocabs,
      masteredVocabs,
      dueCount,
      totalDecks,
      completedQuizzes,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          email: true,
          name: true,
          image: true,
          bio: true,
          targetBand: true,
          dailyReviewGoal: true,
          preferredLocale: true,
          ttsAccent: true,
          password: true,
          createdAt: true,
        },
      }),
      prisma.lesson.count({ where: { userId: user.id } }),
      prisma.lesson.count({
        where: { userId: user.id, completedAt: { not: null } },
      }),
      prisma.vocabEntry.count({ where: { userId: user.id } }),
      prisma.vocabEntry.count({
        where: { userId: user.id, mastery: "MASTERED" },
      }),
      prisma.vocabEntry.count({
        where: { userId: user.id, nextReviewAt: { lte: now } },
      }),
      prisma.deck.count({ where: { userId: user.id } }),
      prisma.quizSession.count({
        where: { userId: user.id, completedAt: { not: null } },
      }),
    ]);

    if (!dbUser) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    return NextResponse.json({
      profile: {
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        image: dbUser.image,
        bio: dbUser.bio,
        targetBand: dbUser.targetBand,
        dailyReviewGoal: dbUser.dailyReviewGoal,
        preferredLocale: dbUser.preferredLocale === "en" ? "en" : "vi",
        ttsAccent: dbUser.ttsAccent === "en-US" ? "en-US" : "en-GB",
        hasPassword: Boolean(dbUser.password),
        createdAt: dbUser.createdAt.toISOString(),
      },
      stats: {
        totalLessons,
        completedLessons,
        totalVocabs,
        masteredVocabs,
        dueCount,
        totalDecks,
        completedQuizzes,
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(req: Request) {
  const { user, response } = await requireAuth();
  if (response || !user) return response;

  try {
    const body = await req.json();
    const parsed = updateProfileSchema.parse(body);

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.bio !== undefined ? { bio: parsed.bio || null } : {}),
        ...(parsed.image !== undefined ? { image: parsed.image || null } : {}),
        ...(parsed.targetBand !== undefined
          ? { targetBand: parsed.targetBand }
          : {}),
        ...(parsed.dailyReviewGoal !== undefined
          ? { dailyReviewGoal: parsed.dailyReviewGoal }
          : {}),
        ...(parsed.preferredLocale !== undefined
          ? { preferredLocale: parsed.preferredLocale }
          : {}),
        ...(parsed.ttsAccent !== undefined
          ? { ttsAccent: parsed.ttsAccent }
          : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
        bio: true,
        targetBand: true,
        dailyReviewGoal: true,
        preferredLocale: true,
        ttsAccent: true,
        createdAt: true,
      },
    });

    const res = NextResponse.json({
      profile: {
        ...updated,
        preferredLocale: updated.preferredLocale === "en" ? "en" : "vi",
        ttsAccent: updated.ttsAccent === "en-US" ? "en-US" : "en-GB",
        createdAt: updated.createdAt.toISOString(),
      },
    });

    if (parsed.preferredLocale) {
      res.cookies.set(LOCALE_COOKIE, parsed.preferredLocale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }

    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
