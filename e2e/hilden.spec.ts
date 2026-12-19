import { expect, test, type Page } from "@playwright/test";
import { expectNoErrors, isMobile, trackErrors } from "./helpers.ts";

interface View {
  x: number;
  y: number;
  h: number;
  tilt: number;
  rot: number;
}
interface HiState {
  ready: boolean;
  view: View;
  hash: string;
  tiles: number;
  buildings: number;
  loading: number;
  paused: boolean;
  overlay: string | null;
  info: string | null;
  hour: number;
  realTime: boolean;
  night: number;
  lightsOn: boolean;
  labels: string[];
  flying: boolean;
}
interface Hooks {
  state(): HiState;
  placeScreen(id: string): [number, number] | null;
  place(id: string): [number, number] | null;
  setView(v: View): void;
}

declare global {
  interface Window {
    __dampf?: unknown;
  }
}

const state = (page: Page) => page.evaluate(() => (window.__dampf as Hooks).state());
const hooks = <T>(page: Page, fn: (h: Hooks, arg: unknown) => T, arg?: unknown) =>
  page.evaluate(([f, a]) => new Function("h", "a", `return (${f})(h, a)`)(window.__dampf, a) as T, [
    fn.toString(),
    arg,
  ] as const);

async function open(page: Page, hash = "") {
  await page.goto(`/games/hilden/?e2e${hash}`);
  await expect
    .poll(() => page.evaluate(() => !!window.__dampf && (window.__dampf as Hooks).state().ready), {
      timeout: 60_000,
    })
    .toBe(true);
  await settle(page);
}

async function settle(page: Page) {
  await expect
    .poll(
      async () => {
        const s = await state(page);
        return s.tiles > 0 && s.loading === 0 && !s.flying;
      },
      { timeout: 60_000 },
    )
    .toBe(true);
}

const stageCenter = async (page: Page) => {
  const b = (await page.locator("canvas").boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

const hashOf = (v: View) =>
  `#${Math.round(v.x)},${Math.round(v.y)},${Math.round(v.h)},${Math.round(v.tilt * 10) / 10},${(Math.round((((v.rot % 360) + 360) % 360) * 10) / 10) % 360}`;

test("HI-AK-25: Start, Gebäude, Ziehen/Drehen/Zoomen, Link merkt die Ansicht", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  test.setTimeout(180_000);
  const errors = trackErrors(page);
  await open(page);
  const s0 = await state(page);
  expect(s0.tiles).toBeGreaterThan(0);
  expect(s0.buildings).toBeGreaterThan(500);
  expect(s0.labels.length).toBeGreaterThan(3);

  const c = await stageCenter(page);
  // Verschieben (linke Maustaste)
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move(c.x + 150, c.y + 80, { steps: 6 });
  await page.mouse.up();
  const s1 = await state(page);
  expect(Math.hypot(s1.view.x - s0.view.x, s1.view.y - s0.view.y)).toBeGreaterThan(50);

  // Drehen (rechte Maustaste)
  await page.mouse.move(c.x, c.y);
  await page.mouse.down({ button: "right" });
  await page.mouse.move(c.x + 120, c.y - 40, { steps: 6 });
  await page.mouse.up({ button: "right" });
  const s2 = await state(page);
  expect(s2.view.rot).not.toBeCloseTo(s1.view.rot, 0);

  // Zoomen (Mausrad)
  await page.mouse.wheel(0, -400);
  await expect.poll(async () => (await state(page)).view.h).toBeLessThan(s2.view.h * 0.8);

  // Tastatur dreht ebenfalls
  const before = (await state(page)).view.rot;
  await page.keyboard.down("KeyE");
  await page.waitForTimeout(400);
  await page.keyboard.up("KeyE");
  expect((await state(page)).view.rot).not.toBeCloseTo(before, 0);

  // Die Adresse zieht mit
  await expect
    .poll(
      async () => {
        const s = await state(page);
        return s.hash === hashOf(s.view) ? "gleich" : `${s.hash} ≠ ${hashOf(s.view)}`;
      },
      { timeout: 15_000 },
    )
    .toBe("gleich");
  const { hash, view } = await state(page);
  expect(hash).toMatch(/^#-?\d+,-?\d+,\d+,[\d.]+,[\d.]+$/);

  // Neuladen mit dem Link zeigt dieselbe Ansicht
  await page.goto("about:blank");
  await open(page, hash);
  const s3 = await state(page);
  expect(s3.view.x).toBeCloseTo(Math.round(view.x), 0);
  expect(s3.view.y).toBeCloseTo(Math.round(view.y), 0);
  expect(s3.view.h).toBeCloseTo(Math.round(view.h), 0);
  expect(s3.hash === "" || s3.hash === hash).toBe(true);
  await expectNoErrors(errors);
});

test("HI-AK-26: Mobile – ein Finger verschiebt, zwei Finger zoomen, Menü, Quellenangabe", async ({
  page,
}) => {
  test.skip(!isMobile(page), "nur Mobile");
  test.setTimeout(150_000);
  const errors = trackErrors(page);
  await open(page);
  const vp = page.viewportSize()!;
  const c = await stageCenter(page);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: string, pts: { x: number; y: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: pts.map((p, id) => ({ ...p, id })),
    });

  const s0 = await state(page);
  await touch("touchStart", [c]);
  for (let k = 1; k <= 6; k++) await touch("touchMove", [{ x: c.x + k * 15, y: c.y + k * 10 }]);
  await touch("touchEnd", []);
  const s1 = await state(page);
  expect(Math.hypot(s1.view.x - s0.view.x, s1.view.y - s0.view.y)).toBeGreaterThan(30);

  // Zwei Finger auseinander → näher heran
  await touch("touchStart", [
    { x: c.x - 30, y: c.y },
    { x: c.x + 30, y: c.y },
  ]);
  for (let k = 1; k <= 6; k++)
    await touch("touchMove", [
      { x: c.x - 30 - k * 15, y: c.y },
      { x: c.x + 30 + k * 15, y: c.y },
    ]);
  await touch("touchEnd", []);
  await expect.poll(async () => (await state(page)).view.h).toBeLessThan(s1.view.h * 0.7);

  // Quellenangabe unten sichtbar
  const attr = page.getByText("© OpenStreetMap-Mitwirkende · Geobasis NRW");
  await expect(attr).toBeVisible();
  const ab = (await attr.boundingBox())!;
  expect(ab.y + ab.height).toBeLessThanOrEqual(vp.height + 0.5);
  expect(ab.x).toBeGreaterThanOrEqual(0);

  // Menü sichtbar und bedienbar
  const menu = page.getByRole("button", { name: "Menü" });
  await expect(menu).toBeVisible();
  const mb = (await menu.boundingBox())!;
  expect(mb.x + mb.width).toBeLessThanOrEqual(vp.width + 0.5);
  await menu.tap();
  await expect.poll(async () => (await state(page)).overlay).toBe("Mein Hilden");
  await page.getByRole("button", { name: "Weiter erkunden" }).tap();
  await expect.poll(async () => (await state(page)).overlay).toBeNull();
  await expectNoErrors(errors);
});

test("HI-AK-27: Orte – zur Hofstraße und zur Wilhelm-Busch-Schule fliegen", async ({ page }) => {
  test.setTimeout(150_000);
  const errors = trackErrors(page);
  await open(page);
  for (const [id, name] of [
    ["hofstrasse", /^Hofstraße$/],
    ["wilhelm-busch-schule", /Wilhelm-Busch-Schule/],
  ] as const) {
    await page.getByRole("button", { name: "Menü" }).click();
    await page.getByRole("button", { name }).click();
    await expect.poll(async () => (await state(page)).flying, { timeout: 10_000 }).toBe(false);
    const [px, py] = (await hooks(page, (h, a) => h.place(a as string), id))!;
    const v = (await state(page)).view;
    expect(Math.hypot(v.x - px, v.y - py), id).toBeLessThan(30);
    await settle(page);
  }
  await expectNoErrors(errors);
});

test("HI-AK-28: Tageszeit 22 Uhr → dunkel mit Lichtern, „Jetzt“ → echte Zeit", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Menü" }).click();
  await page.getByRole("slider", { name: "Tageszeit" }).fill("22");
  await expect.poll(async () => (await state(page)).hour).toBe(22);
  const s = await state(page);
  expect(s.realTime).toBe(false);
  expect(s.lightsOn).toBe(true);
  expect(s.night).toBeGreaterThan(0.4);
  await page.getByRole("slider", { name: "Tageszeit" }).fill("12");
  await expect.poll(async () => (await state(page)).lightsOn).toBe(false);
  await page.getByRole("button", { name: "Jetzt" }).click();
  await expect.poll(async () => (await state(page)).realTime).toBe(true);
  // Die gewählte Zeit wird gespeichert: 22 Uhr übersteht Neuladen
  await page.getByRole("slider", { name: "Tageszeit" }).fill("22");
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => !!window.__dampf && (window.__dampf as Hooks).state().ready), {
      timeout: 60_000,
    })
    .toBe(true);
  expect((await state(page)).hour).toBe(22);
  await expectNoErrors(errors);
});

test("HI-AK-29: Reformationskirche antippen zeigt ihren Info-Text", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  const [x, y] = (await hooks(page, (h) => h.place("reformationskirche")))!;
  await hooks(page, (h, a) => h.setView(a as View), { x, y, h: 320, tilt: 40, rot: 0 });
  await settle(page);
  const [sx, sy] = (await hooks(page, (h) => h.placeScreen("reformationskirche")))!;
  if (isMobile(page)) await page.touchscreen.tap(sx, sy);
  else await page.mouse.click(sx, sy);
  await expect.poll(async () => (await state(page)).info).toMatch(/Reformationskirche/);
  await expect(page.getByRole("dialog")).toContainText("Reformationskirche");
  await page.getByRole("button", { name: "OK" }).click();
  await expect.poll(async () => (await state(page)).info).toBeNull();
  await expectNoErrors(errors);
});

test("HI-AK-12: Fokusverlust pausiert", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect.poll(async () => (await state(page)).paused).toBe(true);
  await page.getByRole("button", { name: "Weiterspielen" }).click();
  await expect.poll(async () => (await state(page)).paused).toBe(false);
});
