import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { expectNoErrors, trackErrors } from "./helpers.ts";

// Dampf-Magazin auf der Startseite und im Archiv (Spec 005)
const ausgaben = (
  JSON.parse(readFileSync(new URL("../magazin/ausgaben.json", import.meta.url), "utf8")) as {
    nr: number;
    titel: string;
  }[]
).sort((a, b) => b.nr - a.nr);
const nn = (nr: number) => String(nr).padStart(2, "0");
const neueste = ausgaben[0]!;

test.describe("Dampf-Magazin", () => {
  test("MAG-AK-06: Startseite zeigt die neueste Ausgabe mit PDF und Archiv-Link", async ({
    page,
    request,
  }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    const box = page.getByTestId("magazin");
    await expect(box).toBeVisible();
    await expect(box).toContainText(`Nr. ${neueste.nr}`);
    await expect(box).toContainText(neueste.titel);
    const img = box.getByRole("img");
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el: HTMLImageElement) => (el.complete ? el.naturalWidth : 0)))
      .toBeGreaterThan(0);

    const pdf = box.getByRole("link", { name: "Heft lesen (PDF)" });
    await expect(pdf).toHaveAttribute("href", `/magazin/dampf-${nn(neueste.nr)}.pdf`);
    const res = await request.get(`/magazin/dampf-${nn(neueste.nr)}.pdf`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("application/pdf");

    await box.getByRole("link", { name: "Alle Ausgaben" }).click();
    await expect(page).toHaveURL(/\/magazin\/?$/);
    await expect(page.getByTestId("archiv")).toBeVisible();
    await expectNoErrors(errors);
  });

  test("MAG-AK-08: Archiv listet alle Ausgaben, neueste zuerst", async ({ page, request }) => {
    const errors = trackErrors(page);
    await page.goto("/magazin/");
    await expect(page).toHaveTitle(/Dampf-Magazin/);
    const items = page.locator("[data-testid=archiv] > li");
    await expect(items).toHaveCount(ausgaben.length);
    for (const [i, a] of ausgaben.entries()) {
      const item = items.nth(i);
      await expect(item.getByRole("heading")).toHaveText(`Nr. ${a.nr}`);
      await expect(item).toContainText(a.titel);
      const href = await item.getByRole("link").first().getAttribute("href");
      expect(href).toBe(`/magazin/dampf-${nn(a.nr)}.pdf`);
      expect((await request.get(href!)).status()).toBe(200);
    }
    await expect(page.getByRole("link", { name: /Zurück zu den Spielen/ })).toHaveAttribute(
      "href",
      "/",
    );
    await expectNoErrors(errors);
  });
});
