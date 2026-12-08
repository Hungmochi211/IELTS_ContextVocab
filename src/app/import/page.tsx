import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import { AppShell } from "@/components/layout/app-shell";
import { ImportHub } from "@/components/import/import-hub";

export default async function ImportPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login");

  const dueCount = await prisma.vocabEntry.count({
    where: { userId, nextReviewAt: { lte: new Date() } },
  });

  return (
    <AppShell dueCount={dueCount}>
      <ImportHub />
    </AppShell>
  );
}
