import { describe, expect, it } from "vitest";
import { DICTIONARIES, getDictionary, parseLocale } from "./dictionaries";

describe("Bilingual i18n Dictionaries (VI / EN)", () => {
  it("parses valid locales and defaults to vi safely", () => {
    expect(parseLocale("vi")).toBe("vi");
    expect(parseLocale("en")).toBe("en");
    expect(parseLocale("fr")).toBe("vi");
    expect(parseLocale(undefined)).toBe("vi");
  });

  it("maintains full structural parity between vi and en dictionaries", () => {
    const vi = DICTIONARIES.vi;
    const en = DICTIONARIES.en;

    const viSections = Object.keys(vi).sort();
    const enSections = Object.keys(en).sort();
    expect(viSections).toEqual(enSections);

    for (const section of viSections as Array<keyof typeof vi>) {
      const viKeys = Object.keys(vi[section]).sort();
      const enKeys = Object.keys(en[section]).sort();
      expect(viKeys).toEqual(enKeys);
    }

    expect(vi.landing.features.length).toBe(en.landing.features.length);
    expect(getDictionary("vi").nav.profile).toBe("Trang cá nhân");
    expect(getDictionary("en").nav.profile).toBe("Profile");
  });
});
