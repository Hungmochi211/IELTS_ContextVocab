import type { Metadata } from "next";
import {
  Plus_Jakarta_Sans,
  Source_Serif_4,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { getServerLocale } from "@/lib/i18n/server";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  variable: "--font-jakarta",
  display: "swap",
});

const sourceSerif = Source_Serif_4({
  subsets: ["latin", "vietnamese"],
  variable: "--font-source-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "IELTS ContextVocab — Active Immersion Vocabulary Studio",
  description:
    "Learn IELTS Reading & Listening vocabulary in authentic context with 2-tier instant lookup, Language Reactor-style transcripts, AI vocabulary tables, dynamic quizzes, and SM-2 spaced repetition.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialLocale = await getServerLocale();

  return (
    <html
      lang={initialLocale}
      className={`${jakarta.variable} ${sourceSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-indigo-200 selection:text-indigo-950">
        <Providers initialLocale={initialLocale}>{children}</Providers>
      </body>
    </html>
  );
}
