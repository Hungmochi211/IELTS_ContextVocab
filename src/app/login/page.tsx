"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { BookOpen, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useI18n } from "@/components/i18n/locale-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const { t } = useI18n();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError(t.auth.invalidCreds);
      } else {
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError(t.auth.signInFailed);
    } finally {
      setLoading(false);
    }
  }

  function fillDemo() {
    setEmail("demo@ieltsvocab.app");
    setPassword("demo1234");
  }

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-[#faf9f5] px-4 py-12">
      <div className="absolute right-4 top-4">
        <LanguageSwitcher />
      </div>

      <Link href="/" className="mb-8 flex items-center gap-2.5 text-zinc-900">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-700 text-white shadow-xs">
          <BookOpen className="h-5 w-5" />
        </span>
        <span className="text-xl font-bold tracking-tight">
          IELTS ContextVocab
        </span>
      </Link>

      <Card className="w-full max-w-md shadow-sm">
        <CardHeader>
          <CardTitle className="text-2xl">{t.auth.welcomeBack}</CardTitle>
          <CardDescription>{t.auth.loginSubtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                className="text-sm font-medium text-zinc-700"
                htmlFor="email"
              >
                {t.auth.email}
              </label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>

            <div className="space-y-1.5">
              <label
                className="text-sm font-medium text-zinc-700"
                htmlFor="password"
              >
                {t.auth.password}
              </label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.common.signIn}
            </Button>
          </form>

          <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/70 p-3.5 text-xs text-indigo-950">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
                {t.auth.demoBoxTitle}
              </div>
              <button
                type="button"
                onClick={fillDemo}
                className="font-semibold text-indigo-700 underline hover:text-indigo-900 cursor-pointer"
              >
                {t.auth.autoFill}
              </button>
            </div>
            <p className="mt-1 font-mono text-[11px] text-indigo-800">
              demo@ieltsvocab.app / demo1234
            </p>
          </div>

          <p className="mt-6 text-center text-sm text-zinc-600">
            {t.auth.noAccount}{" "}
            <Link
              href="/register"
              className="font-semibold text-indigo-700 hover:underline"
            >
              {t.auth.createOne}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
