import { expect, test, type Page } from "@playwright/test";
import { expectNoErrors, isMobile, trackErrors } from "./helpers.ts";
import type { DebugHooks } from "../games/toewerland/src/debug.ts";

const state = (page: Page) =>
  page.evaluate(() => (window as unknown as { __dampf: DebugHooks }).__dampf.state());

async function open(page: Page) {
  await page.goto("/games/toewerland/?e2e");
  await expect
    .poll(() =>
      page.evaluate(() => !!(window as unknown as { __dampf?: DebugHooks }).__dampf?.ready()),
    )
    .toBe(true);
}

test("TW-AK-03: Uhr läuft, Tempo und Pause lassen sich umschalten", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  const s0 = await state(page);
  expect(s0).toMatchObject({ day: 1, season: "Frühling", paused: false, speed: 1 });
  await expect(page.getByTestId("uhr")).toHaveText(/^0[6]:\d\d$/);
  await expect.poll(async () => (await state(page)).minute).toBeGreaterThan(s0.minute + 1);

  await page.getByTestId("tempo-4").click();
  expect((await state(page)).speed).toBe(4);
  await expect(page.getByTestId("tempo-4")).toHaveAttribute("aria-pressed", "true");

  await page.getByTestId("tempo-0").click();
  const p = await state(page);
  expect(p.paused).toBe(true);
  await page.waitForTimeout(500);
  expect((await state(page)).minute).toBe(p.minute);

  await page.keyboard.press("Space");
  expect((await state(page)).paused).toBe(false);
  await expectNoErrors(errors);
});

test("TW-AK-05: Pegel mit Hoch- und Niedrigwasser wird angezeigt und ändert sich mit der Zeit", async ({
  page,
}) => {
  test.skip(isMobile(page), "nur Desktop");
  await open(page);
  await expect(page.getByTestId("pegel")).toHaveText(/^Pegel [+-]?\d+ cm [↑↓]$/);
  await expect(page.getByTestId("tide-naechste")).toHaveText(
    /^(Hochwasser \d\d:\d\d · Niedrigwasser \d\d:\d\d|Niedrigwasser \d\d:\d\d · Hochwasser \d\d:\d\d)$/,
  );
  const l0 = (await state(page)).level;
  await page.evaluate(() => (window as unknown as { __dampf: DebugHooks }).__dampf.skip(180));
  const l1 = (await state(page)).level;
  expect(Math.abs(l1 - l0)).toBeGreaterThan(20);
});

test("Karte: verschieben mit Maus und Tastatur, zoomen mit Mausrad", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  await open(page);
  const c0 = (await state(page)).center;
  const box = (await page.locator("canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 300, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await state(page)).center).not.toEqual(c0);

  const z0 = (await state(page)).zoom;
  await page.mouse.wheel(0, -300);
  await expect.poll(async () => (await state(page)).zoom).toBeGreaterThan(z0);
  await page.mouse.wheel(0, 300);
  await expect.poll(async () => (await state(page)).zoom).toBe(z0);
  await page.getByTestId("zoom-plus").click();
  await page.getByTestId("zoom-plus").click();
  await expect.poll(async () => (await state(page)).zoom).toBe(1);
});

test("TW-AK-24: Fokusverlust pausiert, Quellenangabe ist sichtbar", async ({ page }) => {
  await open(page);
  await expect(page.getByTestId("quelle")).toHaveText(/© OpenStreetMap-Mitwirkende/);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  expect((await state(page)).paused).toBe(true);
});

test("TW-AK-23: Mobil – Tempo, Zoom und Uhr sind sichtbar und bedienbar", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobil");
  const errors = trackErrors(page);
  await open(page);
  for (const id of ["uhr", "pegel", "tempo-0", "tempo-4", "zoom-plus", "zoom-minus", "quelle"]) {
    await expect(page.getByTestId(id)).toBeInViewport();
  }
  await page.getByTestId("tempo-2").tap();
  expect((await state(page)).speed).toBe(2);
  const z0 = (await state(page)).zoom;
  await page.getByTestId("zoom-plus").tap();
  await expect.poll(async () => (await state(page)).zoom).toBeGreaterThan(z0);
  await page.getByTestId("zoom-minus").tap();
  await expect.poll(async () => (await state(page)).zoom).toBe(z0);
  await expectNoErrors(errors);
});

type Hooks = { __dampf: DebugHooks };

/** Freies Wiesenstück suchen, Ansicht auf 100 % dorthin, Kachel → Fensterposition */
async function buildSite(page: Page) {
  const s = await page.evaluate(() => (window as unknown as Hooks).__dampf.freeLand(8, 4));
  expect(s).not.toBeNull();
  await page.evaluate(
    ([x, y]) => (window as unknown as Hooks).__dampf.view(x! + 3, y! + 1, 2),
    [s!.x, s!.y],
  );
  const at = (dx: number, dy: number) =>
    page.evaluate(
      ([x, y]) => (window as unknown as Hooks).__dampf.tileToClient(x!, y!),
      [s!.x + dx, s!.y + dy],
    );
  return { s: s!, at };
}

test("TW-AK-29/30: Weg ziehen, Haus bauen, Hinweis bei Fehler, Abriss (Maus)", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  const { s, at } = await buildSite(page);

  await page.getByTestId("bau-sandweg").click();
  await expect(page.getByTestId("bau-sandweg")).toHaveAttribute("aria-pressed", "true");
  const a = await at(0, 0);
  const b = await at(5, 2);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  // L-Form: 6 Kacheln längs, dann 2 quer
  expect((await state(page)).paths).toBe(8);
  const pathAt = (dx: number, dy: number) =>
    page.evaluate(
      ([x, y]) => (window as unknown as Hooks).__dampf.pathAt(x!, y!),
      [s.x + dx, s.y + dy],
    );
  expect(await pathAt(5, 2)).toBe(1);
  expect(await pathAt(0, 2)).toBe(0);

  await page.getByTestId("bau-wohnhaus").click();
  const h = await at(1, 1);
  await page.mouse.click(h.x, h.y);
  expect((await state(page)).houses).toEqual([{ kind: "wohnhaus", x: s.x + 1, y: s.y + 1 }]);
  // ohne Weg daneben: Hinweis, kein Haus
  const far = await at(2, 3);
  await page.mouse.click(far.x, far.y);
  await expect(page.getByTestId("bau-hinweis")).toHaveText(/Kein Weg daneben/);
  expect((await state(page)).houses).toHaveLength(1);

  await page.getByTestId("bau-abriss").click();
  await page.mouse.click(h.x, h.y);
  expect((await state(page)).houses).toHaveLength(0);
  await page.mouse.click(a.x, a.y);
  expect((await state(page)).paths).toBe(7);

  await page.keyboard.press("Escape");
  await expect(page.getByTestId("bau-abriss")).toHaveAttribute("aria-pressed", "false");
  expect((await state(page)).tool).toBeNull();
  await expectNoErrors(errors);
});

test("TW-AK-23/30: Mobil – Bauleiste, Weg antippen + ✓, Haus antippen + ✓", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobil");
  const errors = trackErrors(page);
  await open(page);
  for (const id of ["bau-sandweg", "bau-wohnhaus", "bau-abriss"]) {
    await expect(page.getByTestId(id)).toBeInViewport();
  }
  const { s, at } = await buildSite(page);
  await page.getByTestId("bau-sandweg").tap();
  const a = await at(1, 0);
  const b = await at(3, 0);
  await page.touchscreen.tap(a.x, a.y);
  await page.touchscreen.tap(b.x, b.y);
  await expect(page.getByTestId("bau-ok")).toBeInViewport();
  expect((await state(page)).paths).toBe(0);
  await page.getByTestId("bau-ok").tap();
  expect((await state(page)).paths).toBe(3);

  await page.getByTestId("bau-wohnhaus").tap();
  const h = await at(2, 1);
  await page.touchscreen.tap(h.x, h.y);
  await page.getByTestId("bau-ok").tap();
  expect((await state(page)).houses).toEqual([{ kind: "wohnhaus", x: s.x + 2, y: s.y + 1 }]);
  await expect(page.getByTestId("bau-ok")).toBeHidden();
  await expectNoErrors(errors);
});
