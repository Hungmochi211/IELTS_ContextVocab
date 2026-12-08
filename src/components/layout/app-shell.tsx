"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  BookOpen,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  BrainCircuit,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/i18n/locale-provider";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";

interface AppShellProps {
  children: React.ReactNode;
  dueCount?: number;
}

export function AppShell({ children, dueCount }: AppShellProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { t } = useI18n();

  const navItems = [
    { href: "/dashboard", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/import", label: t.nav.importHub, icon: PlusCircle },
    { href: "/vault", label: t.nav.vocabVault, icon: FolderKanban },
    { href: "/review", label: t.nav.srsReview, icon: BrainCircuit },
    { href: "/profile", label: t.nav.profile, icon: UserRound },
  ];

  const userName = session?.user?.name || session?.user?.email || "";
  const initials = userName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "U";

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f5]">
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 font-semibold tracking-tight text-zinc-900"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white shadow-xs">
                <BookOpen className="h-5 w-5" />
              </span>
              <div className="flex flex-col leading-none">
                <span className="text-base font-bold text-zinc-900">
                  IELTS ContextVocab
                </span>
                <span className="hidden xl:inline text-[11px] font-medium text-indigo-700">
                  {t.common.appTagline}
                </span>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-indigo-50 text-indigo-800"
                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                    {item.href === "/review" &&
                      typeof dueCount === "number" &&
                      dueCount > 0 && (
                        <span className="ml-0.5 rounded-full bg-amber-500 px-1.5 py-0.2 text-[11px] font-semibold text-white">
                          {dueCount}
                        </span>
                      )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <LanguageSwitcher />

            {session?.user && (
              <Link
                href="/profile"
                className={cn(
                  "hidden sm:flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs transition-colors",
                  pathname === "/profile"
                    ? "border-indigo-300 bg-indigo-50 text-indigo-900"
                    : "border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-indigo-300 hover:bg-indigo-50/50"
                )}
                title={t.nav.profile}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-700 text-[10px] font-bold text-white overflow-hidden">
                  {session.user.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={session.user.image}
                      alt={userName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    initials
                  )}
                </span>
                <span className="max-w-[130px] truncate font-medium">
                  {userName}
                </span>
              </Link>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => signOut({ callbackUrl: "/login" })}
              title={t.common.signOut}
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden md:inline">{t.common.signOut}</span>
            </Button>
          </div>
        </div>

        {/* Mobile / tablet bottom nav strip inside header */}
        <div className="flex lg:hidden items-center justify-around border-t border-zinc-200/70 bg-white px-2 py-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium",
                  active ? "bg-indigo-50 text-indigo-800" : "text-zinc-600"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
