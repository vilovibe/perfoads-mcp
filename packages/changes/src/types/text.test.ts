// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Paweł Wilk

// Ad text length the way Google counts it: customizers count their shown value.

import { describe, expect, it } from "vitest";
import { COUNTDOWN_WIDTH, adTextLength, keywordTextSchema } from "./text.js";
import { description, headline } from "./updateRsaText.js";

describe("adTextLength", () => {
  it("plain text and wide characters count as before", () => {
    expect(adTextLength("Leather Belts For Men")).toBe(21);
    expect(adTextLength(String.fromCodePoint(0x9774, 0x9774))).toBe(4);
  });

  it("a countdown counts a fixed short width, any letter case, global too", () => {
    expect(adTextLength("Sale Ends In {COUNTDOWN(2026-12-02 00:00:00,7)}")).toBe(
      13 + COUNTDOWN_WIDTH,
    );
    expect(adTextLength("Ends {global_countdown(2026-12-02 00:00:00,5)}")).toBe(
      5 + COUNTDOWN_WIDTH,
    );
  });

  it("keyword insertion counts its default text in any letter case", () => {
    for (const k of ["KeyWord", "Keyword", "KEYWORD", "keyword"]) {
      expect(adTextLength(`Buy {${k}:Leather Belts}`)).toBe(4 + 13);
    }
  });

  it("headline: countdown with shown length <=30 passes, >30 refused", () => {
    const ok = "Sale Ends In {COUNTDOWN(2026-12-02 00:00:00,7)}";
    expect(headline.parse({ text: ok }).text).toBe(ok);
    const long = headline.safeParse({
      text: "Huge Black Week Sale Ends {COUNTDOWN(2026-12-02 00:00:00,7)}",
    });
    expect(long.success).toBe(false);
    expect(JSON.stringify(long.error?.issues)).toContain("is 33 characters; at most 30");
  });

  it("headline: keyword insertion over 30 by default text refused, under passes", () => {
    expect(headline.safeParse({ text: "{KeyWord:Leather Belts} Sale" }).success).toBe(true);
    expect(
      headline.safeParse({ text: "{KeyWord:Handmade Full Grain Leather Belts} Sale" }).success,
    ).toBe(false);
  });

  it("description: 90+ shown length still refused with a countdown", () => {
    const text = `${"x".repeat(84)} {COUNTDOWN(2026-12-02 00:00:00,7)}`;
    expect(adTextLength(text)).toBe(92);
    expect(description.safeParse({ text }).success).toBe(false);
    expect(
      description.safeParse({ text: `${"x".repeat(82)} {COUNTDOWN(2026-12-02 00:00:00,7)}` })
        .success,
    ).toBe(true);
  });

  it("location and account customizers count their default text", () => {
    expect(adTextLength("Belts in {LOCATION(City):Your City}")).toBe(9 + 9);
    expect(adTextLength("From {CUSTOMIZER.price:our shop}")).toBe(5 + 8);
  });

  it("trademark signs are plain text in ads, their emoji form and real emoji are refused", () => {
    for (const text of ["Gore-Tex\u00ae Boots", "Vibram\u2122 Soles", "\u00a9 2026 Our Shop"]) {
      expect(headline.parse({ text }).text).toBe(text);
    }
    for (const text of ["Gore-Tex\u00ae\ufe0f Boots", "Boots \u{1f97e}", "Gore-Tex\u00ae \u2705"]) {
      expect(JSON.stringify(headline.safeParse({ text }).error?.issues)).toContain("emoji");
    }
  });

  it("keywords still refuse trademark signs", () => {
    expect(keywordTextSchema.safeParse("gore-tex\u00ae boots").success).toBe(false);
  });
});
