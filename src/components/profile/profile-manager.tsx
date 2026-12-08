"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  AlertCircle,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Globe,
  KeyRound,
  Loader2,
  Sparkles,
  Target,
  UserRound,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useI18n } from "@/components/i18n/locale-provider";
import {
  setSavedTtsAccent,
  speakEnglishTerm,
  type TtsAccent,
} from "@/lib/speech";
import { cn } from "@/lib/utils";
import type { Locale } from "@/lib/i18n/dictionaries";

export interface ProfileData {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  bio: string | null;
  targetBand: number | null;
  dailyReviewGoal: number;
  preferredLocale: Locale;
  ttsAccent: TtsAccent;
  hasPassword: boolean;
  createdAt: string;
}

export interface ProfileStats {
  totalLessons: number;
  completedLessons: number;
  totalVocabs: number;
  masteredVocabs: number;
  dueCount: number;
  totalDecks: number;
  completedQuizzes: number;
}

const BAND_OPTIONS = [5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0];

export function ProfileManager({
  initialProfile,
  stats,
}: {
  initialProfile: ProfileData;
  stats: ProfileStats;
}) {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const { locale, setLocale, t } = useI18n();

  const [name, setName] = useState(initialProfile.name ?? "");
  const [bio, setBio] = useState(initialProfile.bio ?? "");
  const [image, setImage] = useState(initialProfile.image ?? "");
  const [targetBand, setTargetBand] = useState<string>(
    initialProfile.targetBand ? String(initialProfile.targetBand) : ""
  );
  const [dailyReviewGoal, setDailyReviewGoal] = useState<number>(
    initialProfile.dailyReviewGoal || 20
  );
  const [ttsAccent, setTtsAccent] = useState<TtsAccent>(
    initialProfile.ttsAccent
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [hasPassword, setHasPassword] = useState(initialProfile.hasPassword);

  // Sync TTS accent preference into localStorage for speechSynthesis helper
  useEffect(() => {
    setSavedTtsAccent(ttsAccent);
  }, [ttsAccent]);

  const initials =
    (name || initialProfile.email)
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || "")
      .join("") || "U";

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    setSavingProfile(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          bio: bio.trim() || null,
          image: image.trim() || null,
          targetBand: targetBand ? parseFloat(targetBand) : null,
          dailyReviewGoal: Number(dailyReviewGoal),
          ttsAccent,
          preferredLocale: locale,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileErr(data.error || "Could not update profile.");
        return;
      }

      setSavedTtsAccent(ttsAccent);
      await updateSession({
        name: data.profile.name,
        image: data.profile.image,
      });
      setProfileMsg(t.profile.profileSavedMsg);
      router.refresh();
    } catch {
      setProfileErr("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAccentSwitch(nextAccent: TtsAccent) {
    setTtsAccent(nextAccent);
    setSavedTtsAccent(nextAccent);
    try {
      await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ttsAccent: nextAccent }),
      });
    } catch {
      // Ignore background preference sync error
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);

    if (newPassword !== confirmPassword) {
      setPwErr(t.profile.passwordMismatch);
      return;
    }

    setSavingPw(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: hasPassword ? currentPassword : undefined,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwErr(data.error || "Failed to update password.");
        return;
      }
      setHasPassword(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwMsg(t.profile.passwordUpdatedMsg);
    } catch {
      setPwErr("Network error while updating password.");
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
          {t.profile.title}
        </h1>
        <p className="mt-1 text-sm text-zinc-600">{t.profile.subtitle}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Profile Summary & Learning Progress */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-indigo-700 text-2xl font-bold text-white shadow-sm overflow-hidden">
                {image.trim() ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={image.trim()}
                    alt={name || initialProfile.email}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <h2 className="mt-4 text-lg font-bold text-zinc-950">
                {name || initialProfile.email}
              </h2>
              <p className="text-xs text-zinc-500">{initialProfile.email}</p>

              {bio.trim() && (
                <p className="mt-3 rounded-xl bg-zinc-50 px-3 py-2 text-xs leading-relaxed text-zinc-600">
                  {bio}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Badge variant="default">
                  <Target className="mr-1 h-3 w-3" />
                  {t.profile.targetBand}:{" "}
                  {targetBand ? `Band ${targetBand}` : t.profile.notSet}
                </Badge>
                <Badge variant="amber">
                  <Sparkles className="mr-1 h-3 w-3" />
                  {dailyReviewGoal} {t.profile.cardsPerDay}
                </Badge>
              </div>

              <div className="mt-5 flex items-center justify-center gap-1.5 border-t border-zinc-100 pt-4 text-xs text-zinc-500">
                <Calendar className="h-3.5 w-3.5" />
                <span>
                  {t.profile.memberSince}{" "}
                  {new Date(initialProfile.createdAt).toLocaleDateString(
                    locale === "vi" ? "vi-VN" : "en-US"
                  )}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                    <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                    {t.profile.statLessons}
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-zinc-950">
                    {stats.totalLessons}
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                    <Sparkles className="h-3.5 w-3.5 text-sky-600" />
                    {t.profile.statVocabs}
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-zinc-950">
                    {stats.totalVocabs}
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                    <Award className="h-3.5 w-3.5 text-emerald-600" />
                    {t.profile.statMastered}
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-emerald-700">
                    {stats.masteredVocabs}
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                    <CheckCircle2 className="h-3.5 w-3.5 text-amber-600" />
                    {t.profile.statQuizzes}
                  </div>
                  <p className="mt-1.5 text-2xl font-bold text-zinc-950">
                    {stats.completedQuizzes}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Forms */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: Display Language & Pronunciation Preferences */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Globe className="h-5 w-5 text-indigo-700" />
                {t.profile.preferencesTitle}
              </CardTitle>
              <CardDescription>{t.profile.preferencesDesc}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium text-zinc-800">
                  {t.profile.displayLanguageLabel}
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        code: "vi" as Locale,
                        title: "Tiếng Việt",
                        subtitle: "Giao diện tiếng Việt dễ sử dụng",
                        badge: "VI",
                      },
                      {
                        code: "en" as Locale,
                        title: "English",
                        subtitle: "Full English immersion interface",
                        badge: "EN",
                      },
                    ] as const
                  ).map((opt) => {
                    const active = locale === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => void setLocale(opt.code)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border p-4 text-left transition-all cursor-pointer",
                          active
                            ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                            : "border-zinc-200 bg-white hover:border-indigo-300"
                        )}
                      >
                        <div>
                          <p className="text-sm font-bold text-zinc-950">
                            {opt.title}
                          </p>
                          <p className="mt-0.5 text-xs text-zinc-500">
                            {opt.subtitle}
                          </p>
                        </div>
                        <Badge variant={active ? "default" : "secondary"}>
                          {opt.badge}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-zinc-500">
                  {t.profile.displayLanguageHint}
                </p>
              </div>

              <div className="space-y-2 border-t border-zinc-100 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-medium text-zinc-800">
                    {t.profile.ttsAccentLabel}
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      speakEnglishTerm(
                        "Mitigate unprecedented environmental challenges",
                        ttsAccent
                      )
                    }
                  >
                    <Volume2 className="h-3.5 w-3.5 text-indigo-700" />
                    {t.profile.testPronunciation}
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      { code: "en-GB" as TtsAccent, label: t.profile.accentUk },
                      { code: "en-US" as TtsAccent, label: t.profile.accentUs },
                    ] as const
                  ).map((acc) => {
                    const active = ttsAccent === acc.code;
                    return (
                      <button
                        key={acc.code}
                        type="button"
                        onClick={() => void handleAccentSwitch(acc.code)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition-all cursor-pointer",
                          active
                            ? "border-indigo-600 bg-indigo-50 text-indigo-950"
                            : "border-zinc-200 bg-white text-zinc-700 hover:border-indigo-300"
                        )}
                      >
                        <span>{acc.label}</span>
                        {active && (
                          <CheckCircle2 className="h-4 w-4 text-indigo-700" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Personal Info & IELTS Goals */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <UserRound className="h-5 w-5 text-indigo-700" />
                {t.profile.personalInfoTitle}
              </CardTitle>
              <CardDescription>{t.profile.personalInfoDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.profile.displayName}
                    </label>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      minLength={2}
                      maxLength={80}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.profile.emailReadonly}
                    </label>
                    <Input
                      value={initialProfile.email}
                      disabled
                      className="bg-zinc-50 text-zinc-500"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.profile.targetBandLabel}
                    </label>
                    <select
                      value={targetBand}
                      onChange={(e) => setTargetBand(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <option value="">{t.profile.notSet}</option>
                      {BAND_OPTIONS.map((b) => (
                        <option key={b} value={b.toFixed(1)}>
                          IELTS Band {b.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.profile.dailyGoalLabel}
                    </label>
                    <Input
                      type="number"
                      min={5}
                      max={200}
                      value={dailyReviewGoal}
                      onChange={(e) =>
                        setDailyReviewGoal(
                          Math.max(5, Math.min(200, Number(e.target.value) || 20))
                        )
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-700">
                    {t.profile.avatarUrlLabel}
                  </label>
                  <Input
                    type="url"
                    placeholder={t.profile.avatarUrlPlaceholder}
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-700">
                    {t.profile.bioLabel}
                  </label>
                  <Textarea
                    rows={3}
                    maxLength={300}
                    placeholder={t.profile.bioPlaceholder}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>

                {profileErr && (
                  <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {profileErr}
                  </div>
                )}

                {profileMsg && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {profileMsg}
                  </div>
                )}

                <div className="flex justify-end">
                  <Button type="submit" disabled={savingProfile}>
                    {savingProfile && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {t.profile.saveProfileBtn}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Card 3: Account Security (Change Password) */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <KeyRound className="h-5 w-5 text-indigo-700" />
                {t.profile.securityTitle}
              </CardTitle>
              <CardDescription>{t.profile.securityDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              {!hasPassword && (
                <p className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                  {t.profile.oauthPasswordNote}
                </p>
              )}

              <form onSubmit={handleChangePassword} className="space-y-4">
                {hasPassword && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.profile.currentPassword}
                    </label>
                    <Input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                    />
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.profile.newPassword}
                    </label>
                    <Input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-zinc-700">
                      {t.profile.confirmPassword}
                    </label>
                    <Input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                    />
                  </div>
                </div>

                {pwErr && (
                  <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {pwErr}
                  </div>
                )}

                {pwMsg && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {pwMsg}
                  </div>
                )}

                <div className="flex justify-end">
                  <Button type="submit" variant="secondary" disabled={savingPw}>
                    {savingPw && <Loader2 className="h-4 w-4 animate-spin" />}
                    {t.profile.changePasswordBtn}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
