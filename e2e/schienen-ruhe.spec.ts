import { expect, test, type Page } from "@playwright/test";
import { expectNoErrors, isMobile, trackErrors } from "./helpers.ts";

interface SrState {
  screen: string;
  t: number;
  s: number;
  tempo: number;
  platz: number;
  unterwegs: boolean;
  abschnitte: number;
  abschnittMin: number;
  abschnittMax: number;
  fensterVon: number;
  fensterBis: number;
  wetter: string;
  jahreszeit: string;
  stunde: number;
  dinge: string[];
  abteil: { tee: string; lampe: boolean; buch: string | null; feuer: number; pfiffe: number };
  nurSchauen: boolean;
  audio: string;
  lautstaerke: { fahrt: number; natur: number; musik: number; stumm: boolean };
  kamera: number[];
  kameraLokal: number[];
  fahrzeug: string;
  grafik: { wahl: string; stufe: string; fokus: boolean; schatten: boolean };
  gras: number;
}

declare global {
  interface Window {
    __dampf?: unknown;
  }
}

type Hooks = { state(): SrState; vorspulen(s: number): void };
const state = (page: Page) => page.evaluate(() => (window.__dampf as Hooks).state());

async function einsteigen(page: Page) {
  await page.goto("/games/schienen-ruhe/?e2e&seed=11");
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  await expect(page.getByText("Mit Kopfhörern am schönsten.")).toBeVisible();
  expect((await state(page)).screen).toBe("start");
  await page.getByRole("button", { name: "Einsteigen" }).click();
  await expect.poll(async () => (await state(page)).screen).toBe("fahrt");
}

const ort = (page: Page, name: string) =>
  page.getByRole("group", { name: "Plätze" }).getByRole("button", { name });

/** Platz wechseln und alle Zwischenplätze aufzeichnen */
async function geheZu(page: Page, name: string, nr: number) {
  await ort(page, name).click();
  const gesehen: number[] = [];
  await expect
    .poll(
      async () => {
        const st = await state(page);
        if (gesehen.at(-1) !== st.platz) gesehen.push(st.platz);
        return !st.unterwegs && st.platz === nr;
      },
      { timeout: 15_000, intervals: [100] },
    )
    .toBe(true);
  return gesehen;
}

test("SR-AK-11: Fahrt am Desktop – Plätze, Dinge, Lok, Menü, Nur schauen", async ({ page }) => {
  test.skip(isMobile(page), "eigener Test fürs Handy");
  test.setTimeout(180_000);
  const errors = trackErrors(page);
  await einsteigen(page);
  const a = await state(page);
  expect(a.audio).toBe("running");
  expect(a.platz).toBe(1);

  // feste Geschwindigkeit: die Strecke wächst mit der Zeit
  await page.waitForTimeout(2000);
  const b = await state(page);
  expect((b.s - a.s) / (b.t - a.t)).toBeCloseTo(b.tempo, 1);

  // Dinge im Salon
  const dinge = page.getByRole("group", { name: "Dinge" });
  await dinge.getByRole("button", { name: "Tee kochen" }).click();
  await expect.poll(async () => (await state(page)).abteil.tee).toBe("kocht");
  await dinge.getByRole("button", { name: "Lampe" }).click();
  await expect(dinge.getByRole("button", { name: "Lampe" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await dinge.getByRole("button", { name: "Buch" }).click();
  await expect(page.getByRole("note")).not.toBeEmpty();
  expect((await state(page)).abteil.buch).toBeTruthy();

  // Fenster: Tastatur 3 und 4
  await page.keyboard.press("3");
  await expect.poll(async () => (await state(page)).platz, { timeout: 10_000 }).toBe(3);
  await page.keyboard.press("4");
  await expect.poll(async () => (await state(page)).platz, { timeout: 10_000 }).toBe(4);

  // Lok nur über den Sims
  const weg = await geheZu(page, "Lok", 7);
  expect(weg.slice(-2)).toEqual([6, 7]);
  const lok = await state(page);
  expect(lok.fahrzeug).toBe("lok");
  expect(lok.dinge).toEqual(["kohle", "pfeife"]);
  // Kamera bleibt innerhalb des Geländers
  expect(Math.abs(lok.kameraLokal[0]!)).toBeLessThan(1.3);
  await page.getByRole("button", { name: "Kohle nachlegen" }).click();
  await expect.poll(async () => (await state(page)).abteil.feuer).toBeGreaterThan(0.95);
  await page.keyboard.press("e");
  await page.getByRole("button", { name: "Pfeife ziehen" }).click();
  await expect.poll(async () => (await state(page)).abteil.pfiffe).toBeGreaterThan(0);

  // zurück in den Salon geht wieder über den Sims
  const zurueck = await geheZu(page, "Vorne", 1);
  expect(zurueck).toContain(6);

  // Hintere Plattform
  await geheZu(page, "Plattform", 5);
  expect((await state(page)).fahrzeug).toBe("wagen");

  // Umschauen mit Pfeiltasten
  const k0 = (await state(page)).kamera;
  await page.keyboard.down("ArrowLeft");
  await page.waitForTimeout(600);
  await page.keyboard.up("ArrowLeft");
  expect((await state(page)).kamera).not.toEqual(k0);

  // Nur schauen
  await page.keyboard.press("h");
  await expect(page.getByRole("group", { name: "Plätze" })).toBeHidden();
  expect((await state(page)).nurSchauen).toBe(true);
  await page.keyboard.press("h");
  await expect(page.getByRole("group", { name: "Plätze" })).toBeVisible();

  // Menü mit Esc: Lautstärke und Wetter
  await page.keyboard.press("Escape");
  const menu = page.getByRole("dialog", { name: "Einstellungen" });
  await expect(menu).toBeVisible();
  await menu.getByLabel("Musik").fill("0.2");
  await expect.poll(async () => (await state(page)).lautstaerke.musik).toBeCloseTo(0.2);
  await menu.getByLabel("Wetter").selectOption("sturm");
  await menu.getByLabel("Jahreszeit").selectOption("winter");
  await menu.getByLabel("Tageszeit").selectOption("23");
  await expect.poll(async () => (await state(page)).wetter).toBe("sturm");
  await menu.getByRole("button", { name: "Weiter" }).click();
  await expect(menu).toBeHidden();
  const st = await state(page);
  expect(st.jahreszeit).toBe("winter");
  expect(st.stunde).toBe(23);

  // lange Fahrt: Abschnitte bleiben begrenzt
  await page.evaluate(() => (window.__dampf as Hooks).vorspulen(1500));
  await page.waitForTimeout(500);
  const w = await state(page);
  expect(w.abschnitte).toBeLessThanOrEqual(w.fensterBis - w.fensterVon + 1);
  expect(w.abschnittMin).toBeGreaterThanOrEqual(w.fensterVon);
  expect(w.abschnittMax).toBeGreaterThanOrEqual(w.fensterBis - 1);
  await expectNoErrors(errors);
});

test("SR-AK-12: Fahrt am Handy – tippen, wischen, alles im Bild", async ({ page }) => {
  test.skip(!isMobile(page), "nur Handy");
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await einsteigen(page);
  const vp = page.viewportSize()!;
  // alle Plätze und Dinge liegen ganz im Bild (nichts versteckt hinter dem Rand)
  for (const b of await page.locator(".sr-unten button").all()) {
    const r = (await b.boundingBox())!;
    expect(r.x).toBeGreaterThanOrEqual(0);
    expect(r.x + r.width).toBeLessThanOrEqual(vp.width);
  }
  for (const name of ["Vorne", "Lok", "Nur schauen"]) {
    const box = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
    expect(box.height).toBeGreaterThanOrEqual(28);
  }
  // Wischen dreht den Blick
  const k0 = (await state(page)).kamera;
  const canvas = page.locator("canvas");
  const c = (await canvas.boundingBox())!;
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 3);
  await page.mouse.down();
  await page.mouse.move(c.x + c.width / 2 + 120, c.y + c.height / 3, { steps: 8 });
  await page.mouse.up();
  expect((await state(page)).kamera).not.toEqual(k0);
  // Tippen auf einen Platz
  await ort(page, "Links").tap();
  await expect.poll(async () => (await state(page)).platz, { timeout: 10_000 }).toBe(3);
  await page.getByRole("button", { name: "Tee kochen" }).tap();
  await expect.poll(async () => (await state(page)).abteil.tee).toBe("kocht");
  await ort(page, "Sims").tap();
  await expect.poll(async () => (await state(page)).platz, { timeout: 10_000 }).toBe(6);
  await expectNoErrors(errors);
});

test("SR-AK-14: Grafikstufen und Filmischer Fokus laufen ohne Fehler", async ({ page }) => {
  test.skip(isMobile(page), "Stufen einmal am Desktop prüfen");
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await einsteigen(page);
  expect((await state(page)).grafik.wahl).toBe("auto");
  await page.keyboard.press("Escape");
  const menu = page.getByRole("dialog", { name: "Einstellungen" });
  await expect(menu).toBeVisible();
  for (const stufe of ["einfach", "mittel", "hoch"]) {
    await menu.getByLabel("Grafik").selectOption(stufe);
    await expect.poll(async () => (await state(page)).grafik.stufe).toBe(stufe);
    expect((await state(page)).grafik.schatten).toBe(stufe !== "einfach");
    if (stufe === "einfach") await expect.poll(async () => (await state(page)).gras).toBe(0);
  }
  await expect.poll(async () => (await state(page)).gras, { timeout: 15_000 }).toBeGreaterThan(0);
  await menu.getByLabel("Filmischer Fokus").check();
  await expect.poll(async () => (await state(page)).grafik.fokus).toBe(true);
  await menu.getByRole("button", { name: "Weiter" }).click();
  await expect(menu).toBeHidden();
  const a = await state(page);
  await page.waitForTimeout(1500);
  expect((await state(page)).t).toBeGreaterThan(a.t);
  await expectNoErrors(errors);
});
