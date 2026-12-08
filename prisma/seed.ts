import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { SEED_DICTIONARY } from "../src/lib/dictionary/seed-data";

const prisma = new PrismaClient();

async function main() {
  console.log(`[seed] Seeding ${SEED_DICTIONARY.length} English-Vietnamese dictionary entries...`);

  await prisma.dictionaryCache.createMany({
    data: SEED_DICTIONARY.map((entry) => ({
      word: entry.word.toLowerCase(),
      ipa: entry.ipa,
      pos: entry.pos,
      meaningVi: entry.meaningVi,
    })),
    skipDuplicates: true,
  });

  // Seed a ready-to-try demo account with 1 Cambridge-style Reading sample
  const demoEmail = "demo@ieltsvocab.app";
  const existingDemo = await prisma.user.findUnique({
    where: { email: demoEmail },
  });

  if (!existingDemo) {
    const passwordHash = await bcrypt.hash("demo1234", 10);
    const user = await prisma.user.create({
      data: {
        email: demoEmail,
        name: "IELTS Demo Learner",
        password: passwordHash,
      },
    });

    const deck = await prisma.deck.create({
      data: {
        userId: user.id,
        name: "Cambridge IELTS — Environment & Cities",
        description: "Core Reading & Listening vocabulary from sample passages.",
      },
    });

    const samplePassage = `**A** Rapid urbanization across emerging economies has triggered unprecedented pressure on municipal infrastructure. As millions of commuters migrate from rural regions to metropolitan hubs each year, traffic congestion and air pollution have intensified dramatically.

**B** To mitigate these adverse impacts, urban planners increasingly advocate sustainable transport systems that harness renewable energy. Subsidizing public rail networks and introducing stringent emission standards can substantially curb carbon footprints while fostering long-term economic resilience.

**C** Nevertheless, empirical evidence suggests that infrastructure upgrades alone are rarely sufficient. Without comprehensive legislation and coherent regional planning, fragmented developments may exacerbate housing disparities and erode fragile urban ecosystems.`;

    const lesson = await prisma.lesson.create({
      data: {
        userId: user.id,
        title: "Urban Resilience & Sustainable Transit (Sample Reading)",
        skill: "READING",
        topic: "Urbanization",
        status: "READY",
        rawContent: samplePassage,
        imageUrls: [],
      },
    });

    await prisma.vocabEntry.createMany({
      data: [
        {
          userId: user.id,
          lessonId: lesson.id,
          deckId: deck.id,
          term: "mitigate",
          normalizedTerm: "mitigate",
          ipa: "/ˈmɪt.ɪ.ɡeɪt/",
          pos: "v",
          meaningVi: "giảm nhẹ, làm dịu bớt (tác động tiêu cực)",
          contextSentence:
            "To mitigate these adverse impacts, urban planners increasingly advocate sustainable transport systems that harness renewable energy.",
          synonyms: ["alleviate", "lessen", "diminish"],
          topic: "Environment",
          exampleSentence:
            "Planting urban green belts can significantly mitigate heat-island effects during summer.",
          isEnriched: true,
          mastery: "LEARNING",
          easeFactor: 2.5,
          intervalDays: 1,
          repetitions: 1,
          nextReviewAt: new Date(Date.now() - 3600 * 1000),
        },
        {
          userId: user.id,
          lessonId: lesson.id,
          deckId: deck.id,
          term: "unprecedented",
          normalizedTerm: "unprecedented",
          ipa: "/ʌnˈpres.ɪ.den.tɪd/",
          pos: "adj",
          meaningVi: "chưa từng có tiền lệ",
          contextSentence:
            "Rapid urbanization across emerging economies has triggered unprecedented pressure on municipal infrastructure.",
          synonyms: ["unparalleled", "extraordinary", "unmatched"],
          topic: "Urbanization",
          exampleSentence:
            "The coastal city experienced an unprecedented surge in tourism following the airport expansion.",
          isEnriched: true,
          mastery: "NEW",
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          nextReviewAt: new Date(Date.now() - 3600 * 1000),
        },
        {
          userId: user.id,
          lessonId: lesson.id,
          deckId: deck.id,
          term: "exacerbate",
          normalizedTerm: "exacerbate",
          ipa: "/ɪɡˈzæs.ə.beɪt/",
          pos: "v",
          meaningVi: "làm trầm trọng thêm",
          contextSentence:
            "Without comprehensive legislation and coherent regional planning, fragmented developments may exacerbate housing disparities and erode fragile urban ecosystems.",
          synonyms: ["aggravate", "worsen", "intensify"],
          topic: "Society",
          exampleSentence:
            "Prolonged droughts can exacerbate food insecurity in arid agricultural regions.",
          isEnriched: true,
          mastery: "NEW",
          easeFactor: 2.5,
          intervalDays: 0,
          repetitions: 0,
          nextReviewAt: new Date(Date.now() - 3600 * 1000),
        },
      ],
    });

    console.log(`[seed] Created demo user (${demoEmail} / demo1234) with sample Reading lesson.`);
  }

  console.log("[seed] Completed successfully.");
}

main()
  .catch((err) => {
    console.error("[seed] Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
