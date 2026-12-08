import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Headphones,
  Sparkles,
  BrainCircuit,
  FileSpreadsheet,
  ShieldCheck,
} from "lucide-react";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { getServerI18n } from "@/lib/i18n/server";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

const FEATURE_ICONS = [
  BookOpen,
  ShieldCheck,
  Headphones,
  Sparkles,
  BrainCircuit,
  FileSpreadsheet,
];

export default async function LandingPage() {
  const session = await auth();
  if (session?.user?.id) {
    redirect("/dashboard");
  }

  const { t } = await getServerI18n();

  return (
    <div className="min-h-screen bg-[#faf9f5] text-zinc-900">
      <header className="border-b border-zinc-200/80 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-700 text-white">
              <BookOpen className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              IELTS ContextVocab
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <LanguageSwitcher />
            <Button variant="ghost" asChild>
              <Link href="/login">{t.common.signIn}</Link>
            </Button>
            <Button asChild>
              <Link href="/register">{t.common.getStarted}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-800">
            <Sparkles className="h-3.5 w-3.5" />
            {t.landing.badge}
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-zinc-950 sm:text-5xl lg:text-6xl">
            {t.landing.heroTitlePrefix}
            <span className="text-indigo-700">
              {t.landing.heroTitleHighlight}
            </span>
            {t.landing.heroTitleSuffix}
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-zinc-600">
            {t.landing.heroSubtitle}
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Button size="lg" asChild>
              <Link href="/register">
                {t.landing.ctaStart}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/login">{t.landing.ctaDemo}</Link>
            </Button>
          </div>
        </div>

        <div className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {t.landing.features.map((feat, idx) => {
            const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length]!;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-zinc-900">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
