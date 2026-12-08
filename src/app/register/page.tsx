"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { BookOpen, Loader2 } from "lucide-react";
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

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed.");
        return;
      }

      const signInRes = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (signInRes?.error) {
        router.push("/login");
      } else {
        router.push("/dashboard");
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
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
          <CardTitle className="text-2xl">{t.auth.createAccountTitle}</CardTitle>
          <CardDescription>{t.auth.createAccountSubtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                className="text-sm font-medium text-zinc-700"
                htmlFor="name"
              >
                {t.auth.fullName}
              </label>
              <Input
                id="name"
                type="text"
                placeholder="Minh Nguyen"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                minLength={2}
              />
            </div>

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
                placeholder="minh@example.com"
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
                placeholder={t.auth.passwordHint}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.auth.createAccountBtn}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-600">
            {t.auth.haveAccount}{" "}
            <Link
              href="/login"
              className="font-semibold text-indigo-700 hover:underline"
            >
              {t.common.signIn}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
