"use client";

import { Globe } from "lucide-react";
import { useI18n } from "./locale-provider";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, switching } = useI18n();

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-xs font-semibold",
        className
      )}
      role="group"
      aria-label="Language switcher"
    >
      <Globe className="mx-1.5 h-3.5 w-3.5 text-zinc-400 hidden sm:block" />
      <button
        type="button"
        disabled={switching}
        onClick={() => void setLocale("vi")}
        className={cn(
          "rounded-md px-2 py-1 transition-colors cursor-pointer",
          locale === "vi"
            ? "bg-indigo-700 text-white shadow-xs"
            : "text-zinc-600 hover:text-zinc-900"
        )}
        title="Tiếng Việt"
      >
        VI
      </button>
      <button
        type="button"
        disabled={switching}
        onClick={() => void setLocale("en")}
        className={cn(
          "rounded-md px-2 py-1 transition-colors cursor-pointer",
          locale === "en"
            ? "bg-indigo-700 text-white shadow-xs"
            : "text-zinc-600 hover:text-zinc-900"
        )}
        title="English"
      >
        EN
      </button>
    </div>
  );
}
