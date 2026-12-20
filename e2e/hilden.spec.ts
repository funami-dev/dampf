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
  mode: "oben" | "zu-fuss";
  walker: { x: number; y: number; dir: number; pitch: number } | null;
  shoulder: boolean;
  figureVisible: boolean;
  camY: number;
  wallDist: number | null;
  inside: boolean;
  transition: boolean;
  detail: { sidewalks: number; marks: number; props: number };
  buses: number;
  busOutdated: boolean | null;
  stopSigns: number;
  stopMarkers: number;
  shelters: number;
}
interface Hooks {
  state(): HiState;
  placeScreen(id: string): [number, number] | null;
  place(id: string): [number, number] | null;
  setView(v: View): void;
  faceWall(): number | null;
  walkTo(x: number, y: number, dir: number): void;
  setBusTime(iso: string | null): void;
  busPoint(i: number): [number, number] | null;
  stops(): [string, number, number][];
  markerPoint(i: number): [number, number] | null;
  shelterStops(): [number, number][];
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

/** Augenhöhe 1,6 m – auf dem Gehweg 12 cm höher */
const expectEye = (y: number) => {
  expect(y).toBeGreaterThan(1.55);
  expect(y).toBeLessThan(1.77);
};

async function walking(page: Page) {
  await expect
    .poll(
      async () => {
        const s = await state(page);
        return s.mode === "zu-fuss" && !s.transition && s.loading === 0;
      },
      { timeout: 60_000 },
    )
    .toBe(true);
}

test("HI-AK-32: Zu Fuß – Ego-Sicht, gehen, umschauen, Wand, zurück nach oben", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  test.setTimeout(180_000);
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "🚶 Zu Fuß" }).click();
  await walking(page);
  const s0 = await state(page);
  expectEye(s0.camY);
  expect(s0.inside).toBe(false);
  expect(s0.hash).toMatch(/^#zu-fuss,/);

  // Umschauen mit der Maus
  const c = await stageCenter(page);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  await page.mouse.move(c.x + 160, c.y, { steps: 5 });
  await page.mouse.up();
  const s1 = await state(page);
  expect(s1.walker!.dir).not.toBeCloseTo(s0.walker!.dir, 0);

  // Zur nächsten Wand drehen und lange dagegen laufen: bleibt davor stehen
  const d = await hooks(page, (h) => h.faceWall());
  expect(d).not.toBeNull();
  const before = (await state(page)).walker!;
  await page.keyboard.down("KeyW");
  await page.waitForTimeout(1200);
  const mid = (await state(page)).walker!;
  expect(Math.hypot(mid.x - before.x, mid.y - before.y)).toBeGreaterThan(0.3);
  await expect
    .poll(async () => (await state(page)).wallDist!, { timeout: 30_000 })
    .toBeLessThan(0.35);
  await page.waitForTimeout(1500);
  await page.keyboard.up("KeyW");
  const s2 = await state(page);
  expect(s2.inside).toBe(false);
  expect(s2.wallDist!).toBeGreaterThan(0.25);

  // Zurück nach oben über der aktuellen Stelle
  await page.getByRole("button", { name: "🗺️ Von oben" }).click();
  await expect.poll(async () => (await state(page)).mode).toBe("oben");
  await expect.poll(async () => (await state(page)).flying, { timeout: 10_000 }).toBe(false);
  const s3 = await state(page);
  expect(Math.hypot(s3.view.x - s2.walker!.x, s3.view.y - s2.walker!.y)).toBeLessThan(5);
  expect(s3.camY).toBeGreaterThan(100);
  await expectNoErrors(errors);
});

test("HI-AK-33: Zu Fuß am Handy – Joystick, Wischen, Schulterblick", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  test.setTimeout(150_000);
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "🚶 Zu Fuß" }).tap();
  await walking(page);
  const vp = page.viewportSize()!;
  const stick = page.getByRole("slider", { name: "Laufen" });
  for (const el of [
    stick,
    page.getByRole("button", { name: "🗺️ Von oben" }),
    page.getByRole("button", { name: "Schulterblick" }),
    page.getByRole("button", { name: "Menü" }),
  ]) {
    await expect(el).toBeVisible();
    const b = (await el.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y + b.height).toBeLessThanOrEqual(vp.height + 0.5);
    expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 0.5);
  }
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: string, pts: { x: number; y: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: pts.map((p, id) => ({ ...p, id })),
    });

  // Wischen rechts dreht den Blick
  const s0 = await state(page);
  const rx = vp.width * 0.75;
  const ry = vp.height * 0.45;
  await touch("touchStart", [{ x: rx, y: ry }]);
  for (let k = 1; k <= 5; k++) await touch("touchMove", [{ x: rx - k * 15, y: ry }]);
  await touch("touchEnd", []);
  const s1 = await state(page);
  expect(s1.walker!.dir).not.toBeCloseTo(s0.walker!.dir, 0);

  // Joystick bewegt (in welche Richtung auch immer frei ist)
  const b = (await stick.boundingBox())!;
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  let moved = 0;
  for (const [dx, dy] of [
    [0, -45],
    [0, 45],
    [45, 0],
    [-45, 0],
  ] as const) {
    const p0 = (await state(page)).walker!;
    await touch("touchStart", [{ x: cx, y: cy }]);
    await touch("touchMove", [{ x: cx + dx, y: cy + dy }]);
    await page.waitForTimeout(900);
    await touch("touchEnd", []);
    const p1 = (await state(page)).walker!;
    moved = Math.max(moved, Math.hypot(p1.x - p0.x, p1.y - p0.y));
    if (moved > 0.3) break;
  }
  expect(moved).toBeGreaterThan(0.3);

  // Schulterblick zeigt das Männchen, nochmal tippen → Ego-Sicht
  await page.getByRole("button", { name: "Schulterblick" }).tap();
  await expect.poll(async () => (await state(page)).figureVisible).toBe(true);
  expect((await state(page)).camY).toBeGreaterThan(1.9);
  await page.getByRole("button", { name: "Schulterblick" }).tap();
  await expect.poll(async () => (await state(page)).figureVisible).toBe(false);
  expectEye((await state(page)).camY);
  await expectNoErrors(errors);
});

test("HI-AK-34: Zu Fuß an der Reformationskirche, Link startet zu Fuß", async ({ page }) => {
  test.setTimeout(150_000);
  const errors = trackErrors(page);
  await open(page);
  const [x, y] = (await hooks(page, (h) => h.place("reformationskirche")))!;
  await hooks(page, (h, a) => h.walkTo((a as number[])[0]!, (a as number[])[1]!, 0), [x, y]);
  await walking(page);
  await expect.poll(async () => (await state(page)).info).toMatch(/Reformationskirche/);
  await expect(page.getByRole("dialog")).toContainText("Reformationskirche");

  // Link übernimmt die Fußposition
  await expect.poll(async () => (await state(page)).hash).toMatch(/^#zu-fuss,/);
  const { hash, walker } = await state(page);
  await page.goto("about:blank");
  await page.goto(`/games/hilden/?e2e${hash}`);
  await walking(page);
  const s = await state(page);
  expect(Math.hypot(s.walker!.x - walker!.x, s.walker!.y - walker!.y)).toBeLessThan(0.5);
  expectEye(s.camY);
  await expectNoErrors(errors);
});

test("HI-AK-38: Zu Fuß mit Gehwegen, Markierungen und Kleinkram – von oben ohne Kleinkram", async ({
  page,
}) => {
  test.setTimeout(150_000);
  const errors = trackErrors(page);
  await open(page);
  const [x, y] = (await hooks(page, (h) => h.place("hofstrasse")))!;
  await hooks(page, (h, a) => h.walkTo((a as number[])[0]!, (a as number[])[1]!, 0), [x, y]);
  await walking(page);
  await expect
    .poll(async () => (await state(page)).detail.props, { timeout: 30_000 })
    .toBeGreaterThan(0);
  const d = (await state(page)).detail;
  expect(d.sidewalks).toBeGreaterThan(0);
  expect(d.marks).toBeGreaterThan(0);

  await page.getByRole("button", { name: "🗺️ Von oben" }).click();
  await expect.poll(async () => (await state(page)).mode).toBe("oben");
  await hooks(page, (h) => h.setView({ x: -40, y: 20, h: 720, tilt: 52, rot: 0 }));
  await expect.poll(async () => (await state(page)).detail.props).toBe(0);
  expect((await state(page)).detail.sidewalks).toBeGreaterThan(0);
  await expectNoErrors(errors);
});

test("HI-AK-41: Ortsbus O3 – Busse nach Fahrplan, finden, antippen, Haltestelle", async ({
  page,
}) => {
  test.setTimeout(150_000);
  const errors = trackErrors(page);
  await open(page);
  // ein Werktag um 8 Uhr innerhalb der Fahrplandaten (die Daten gelten nur etwa einen Monat)
  const valid = await page.evaluate(async () => {
    const r = await fetch("data/o3.json");
    return ((await r.json()) as { valid: [string, string] }).valid;
  });
  let d = new Date(
    `${valid[0].slice(0, 4)}-${valid[0].slice(4, 6)}-${valid[0].slice(6)}T12:00:00Z`,
  );
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d = new Date(d.getTime() + 86400000);
  const iso = `${d.toISOString().slice(0, 10)}T08:00:00+01:00`;
  await hooks(page, (h, a) => h.setBusTime(a as string), iso);
  await expect.poll(async () => (await state(page)).buses, { timeout: 15_000 }).toBeGreaterThan(0);
  expect((await state(page)).busOutdated).toBe(false);

  // Menü → Bus finden
  await page.getByRole("button", { name: "Menü" }).click();
  await page.getByRole("button", { name: "🚌 Bus O3 finden" }).click();
  await expect.poll(async () => (await state(page)).info).toMatch(/O3 → /);
  await expect.poll(async () => (await state(page)).flying, { timeout: 10_000 }).toBe(false);
  await page.getByRole("button", { name: "OK" }).click();
  await expect.poll(async () => (await state(page)).info).toBeNull();

  // Bus antippen
  await expect
    .poll(async () => {
      const p = await hooks(page, (h) => h.busPoint(0));
      if (!p) return null;
      if (isMobile(page)) await page.touchscreen.tap(p[0], p[1]);
      else await page.mouse.click(p[0], p[1]);
      return (await state(page)).info;
    })
    .toMatch(/O3 → .*(nächster Halt|hält gerade)/);

  // zu Fuß an einer Haltestelle: H-Schild
  const stops = await hooks(page, (h) => h.stops());
  const [, sx, sy] = stops.find((s) => s[0] === "Stadtpark")!;
  await hooks(page, (h, a) => h.walkTo((a as number[])[0]!, (a as number[])[1]!, 0), [sx, sy]);
  await walking(page);
  await expect.poll(async () => (await state(page)).stopSigns).toBeGreaterThan(0);
  await expectNoErrors(errors);
});

test("HI-AK-44: Haltestellen – H-Markierungen von oben, Schild und Wartehäuschen zu Fuß", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  // Stadtpark von oben in 300 m Höhe
  await hooks(page, (h) => h.setView({ x: -150, y: -300, h: 300, tilt: 45, rot: 0 }));
  await settle(page);
  await expect.poll(async () => (await state(page)).stopMarkers).toBeGreaterThan(0);
  await expect
    .poll(async () => {
      const p = await hooks(page, (h) => h.markerPoint(0));
      if (!p) return null;
      if (isMobile(page)) await page.touchscreen.tap(p[0], p[1]);
      else await page.mouse.click(p[0], p[1]);
      return (await state(page)).info;
    })
    .toMatch(/^🚏 Haltestelle /);
  await page.getByRole("button", { name: "OK" }).click();

  // zu hoch: keine Markierungen
  await hooks(page, (h) => h.setView({ x: -150, y: -300, h: 720, tilt: 45, rot: 0 }));
  await settle(page);
  await expect.poll(async () => (await state(page)).stopMarkers).toBe(0);

  // zu Fuß an einer Haltestelle mit Häuschen
  const shelters = await hooks(page, (h) => h.shelterStops());
  expect(shelters.length).toBeGreaterThan(100);
  const [sx, sy] = shelters.reduce((a, b) =>
    Math.hypot(b[0] + 182, b[1] + 271) < Math.hypot(a[0] + 182, a[1] + 271) ? b : a,
  );
  await hooks(page, (h, a) => h.walkTo((a as number[])[0]!, (a as number[])[1]!, 0), [sx, sy]);
  await walking(page);
  await expect.poll(async () => (await state(page)).stopSigns).toBeGreaterThan(0);
  expect((await state(page)).shelters).toBeGreaterThan(0);
  expect((await state(page)).stopMarkers).toBe(0);
  await expectNoErrors(errors);
});
