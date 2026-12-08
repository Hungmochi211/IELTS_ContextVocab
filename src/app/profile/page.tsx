import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { AppShell } from "@/components/layout/app-shell";
import {
  ProfileManager,
  type ProfileData,
  type ProfileStats,
} from "@/components/profile/profile-manager";

export default async function ProfilePage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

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
      where: { id: userId },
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
    prisma.lesson.count({ where: { userId } }),
    prisma.lesson.count({ where: { userId, completedAt: { not: null } } }),
    prisma.vocabEntry.count({ where: { userId } }),
    prisma.vocabEntry.count({ where: { userId, mastery: "MASTERED" } }),
    prisma.vocabEntry.count({ where: { userId, nextReviewAt: { lte: now } } }),
    prisma.deck.count({ where: { userId } }),
    prisma.quizSession.count({
      where: { userId, completedAt: { not: null } },
    }),
  ]);

  if (!dbUser) redirect("/login");

  const profile: ProfileData = {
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
  };

  const stats: ProfileStats = {
    totalLessons,
    completedLessons,
    totalVocabs,
    masteredVocabs,
    dueCount,
    totalDecks,
    completedQuizzes,
  };

  return (
    <AppShell dueCount={dueCount}>
      <ProfileManager initialProfile={profile} stats={stats} />
    </AppShell>
  );
}
