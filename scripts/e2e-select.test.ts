import { describe, expect, it } from "vitest";
import { selectE2E } from "./e2e-select.ts";

const slugs = ["waldlager", "snake", "pilot-pro"];

describe("BUILD-AK-15: Auswahl der E2E-Tests", () => {
  it("nur ein Spiel → nur dessen Tests", () => {
    expect(
      selectE2E(["games/waldlager/src/main.ts", "games/waldlager/game.json"], slugs),
    ).toMatchObject({ full: false, specs: ["e2e/portal.spec.ts", "e2e/waldlager.spec.ts"] });
    expect(selectE2E(["games/waldlager/src/main.ts"], slugs).specs).toEqual([
      "e2e/waldlager.spec.ts",
    ]);
    expect(
      selectE2E(["games/snake/src/x.ts", "e2e/pilot-pro.spec.ts", "specs/games/snake.md"], slugs)
        .specs,
    ).toEqual(["e2e/pilot-pro.spec.ts", "e2e/snake.spec.ts"]);
  });
  it("nur Doku → keine E2E-Tests", () => {
    expect(selectE2E(["specs/003-portal.md", "CLAUDE.md"], slugs)).toMatchObject({
      full: false,
      specs: [],
    });
    expect(selectE2E([], slugs)).toMatchObject({ full: false, specs: [] });
  });
  it("nur eine Magazin-Ausgabe → nur die Magazin-Tests (Spec 005)", () => {
    expect(
      selectE2E(
        [
          "magazin/ausgaben.json",
          "magazin/02/heft.ts",
          "apps/portal/public/magazin/dampf-02.pdf",
          "specs/005-magazin.md",
        ],
        slugs,
      ),
    ).toMatchObject({ full: false, specs: ["e2e/magazin.spec.ts"] });
    expect(
      selectE2E(["magazin/kit/magazin.css", "apps/portal/src/lib/magazin.ts"], slugs).full,
    ).toBe(true);
  });
  it("gemeinsamer Code oder Unbekanntes → alles", () => {
    for (const f of [
      "packages/game-kit/src/shell.ts",
      "apps/portal/src/pages/index.astro",
      "services/relay/src/feedback.ts",
      "scripts/serve.ts",
      "playwright.config.ts",
      "package.json",
      "package-lock.json",
      "e2e/helpers.ts",
      "e2e/portal.spec.ts",
      "e2e/feedback.spec.ts",
      "games/neues-spiel/game.json",
      ".env.production",
      "vercel.json",
    ])
      expect(selectE2E(["games/snake/src/x.ts", f], slugs).full, f).toBe(true);
  });
});
