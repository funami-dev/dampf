import { expect, test, type Page } from "@playwright/test";
import { expectNoErrors, isMobile, trackErrors } from "./helpers.ts";

/** Spec: specs/games/quiz-million.md (QM-AK-08..10) */
interface QmState {
  screen: string;
  nr: number;
  phase: string | null;
  richtig: number;
  richtigIdx: number | null;
  entfernt: number[];
  stimmen: number[] | null;
  ende: { art: string; betrag: number } | null;
}
declare global {
  interface Window {
    __dampf?: unknown;
  }
}
const state = (page: Page) => page.evaluate(() => (window.__dampf as { state(): QmState }).state());

async function open(page: Page) {
  await page.goto("/games/quiz-million/?e2e&seed=11");
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
}

test("QM-AK-08: Desktop – Tastatur, Leiter, 50:50, Publikum, Aussteigen", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("frage-nr")).toContainText("Frage 1 von 15");
  // richtige Antwort per Tastatur, einloggen
  let s = await state(page);
  await page.keyboard.press("abcd"[s.richtigIdx!]!);
  await expect(page.getByTestId("einloggen")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId(`antwort-${s.richtigIdx}`)).toHaveClass(/richtig/, {
    timeout: 5000,
  });
  await expect(page.getByTestId("info")).toContainText("Wusstest du?");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("frage-nr")).toContainText("Frage 2 von 15");
  await expect(page.locator(".qm-leiter li.erreicht")).toHaveCount(1);
  // 50:50
  await page.getByTestId("joker-5050").click();
  s = await state(page);
  expect(s.entfernt).toHaveLength(2);
  expect(s.entfernt).not.toContain(s.richtigIdx);
  for (const i of s.entfernt) await expect(page.getByTestId(`antwort-${i}`)).toBeDisabled();
  await expect(page.getByTestId("joker-5050")).toBeDisabled();
  // Publikum
  await page.getByTestId("joker-publikum").click();
  await expect(page.getByTestId("publikum")).toBeVisible();
  s = await state(page);
  expect(s.stimmen!.reduce((a, b) => a + b, 0)).toBe(100);
  await expect(page.getByTestId(`prozent-${s.richtigIdx}`)).toHaveText(
    `${s.stimmen![s.richtigIdx!]} %`,
  );
  // Aussteigen → 50 €
  await page.getByTestId("aussteigen").click();
  await expect(page.getByRole("dialog")).toContainText("50 €");
  await page.getByTestId("aus-ja").click();
  await expect(page.getByTestId(`antwort-${s.richtigIdx}`)).toHaveClass(/richtig/);
  await page.getByTestId("weiter").click();
  await expect(page.getByTestId("betrag")).toHaveText("50 €");
  await expect(page.getByTestId("ergebnis")).toContainText("Spielgeld");
  await page.getByTestId("nochmal").click();
  await expect(page.getByTestId("los")).toBeVisible();
  await expectNoErrors(errors);
});

test("QM-AK-09: Handy – Touch, Joker sichtbar, falsche Antwort endet mit Sicherheitsbetrag", async ({
  page,
}) => {
  test.skip(!isMobile(page), "nur Handy");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("modus-mario").tap();
  await page.getByTestId("los").tap();
  const vw = page.viewportSize()!.width;
  for (const id of ["joker-5050", "joker-publikum", "aussteigen", "leiter-knopf"]) {
    const b = (await page.getByTestId(id).boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(vw);
  }
  // 5 richtig → Sicherheitsstufe 500 €
  for (let n = 1; n <= 5; n++) {
    const s = await state(page);
    await page.getByTestId(`antwort-${s.richtigIdx}`).tap();
    await page.getByTestId("einloggen").tap();
    await page.getByTestId("weiter").tap({ timeout: 5000 });
  }
  await page.getByTestId("leiter-knopf").tap();
  await expect(page.getByTestId("leiter")).toBeVisible();
  await page.getByTestId("leiter-knopf").tap();
  // dann falsch
  const s = await state(page);
  expect(s.nr).toBe(6);
  await page.getByTestId(`antwort-${(s.richtigIdx! + 1) % 4}`).tap();
  await page.getByTestId("einloggen").tap();
  await expect(page.getByTestId(`antwort-${(s.richtigIdx! + 1) % 4}`)).toHaveClass(/falsch/, {
    timeout: 5000,
  });
  await page.getByTestId("weiter").tap();
  await expect(page.getByTestId("betrag")).toHaveText("500 €");
  await expectNoErrors(errors);
});

test("QM-AK-10: Spielgeld, kein Name einer TV-Sendung", async ({ page }) => {
  await open(page);
  await expect(page.locator("body")).toContainText("Spielgeld");
  await page.getByTestId("los").click();
  await expect(page.locator("body")).toContainText("Spielgeld");
  expect((await page.locator("body").innerText()).toLowerCase()).not.toContain("wer wird");
});
