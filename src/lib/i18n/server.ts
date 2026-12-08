import { cookies } from "next/headers";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";
import {
  DEFAULT_LOCALE,
  getDictionary,
  LOCALE_COOKIE,
  parseLocale,
  type Dictionary,
  type Locale,
} from "./dictionaries";

export async function getServerLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  if (fromCookie === "vi" || fromCookie === "en") {
    return fromCookie;
  }

  try {
    const session = await auth();
    if (session?.user?.id) {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { preferredLocale: true },
      });
      if (user?.preferredLocale) {
        return parseLocale(user.preferredLocale);
      }
    }
  } catch {
    // Fall back gracefully to default locale
  }

  return DEFAULT_LOCALE;
}

export async function getServerI18n(): Promise<{
  locale: Locale;
  t: Dictionary;
}> {
  const locale = await getServerLocale();
  return { locale, t: getDictionary(locale) };
}
