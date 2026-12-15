import { expect, test, type Page } from "@playwright/test";
import { expectNoErrors, isMobile, trackErrors } from "./helpers.ts";
import { BOOK_KEY } from "../games/waldlager/src/logic/tierbuch.ts";
import { SPECIES } from "../games/waldlager/src/logic/species.ts";
import { bearing } from "../games/waldlager/src/logic/compass.ts";

interface WlState {
  screen: string;
  total: number;
  phase: string;
  dark: number;
  me: {
    rockets: number;
    ring: boolean;
    ringOn: boolean;
    alpha: number;
    tea: number;
    sweets: number;
    snowballs: number;
    battery: number;
    flashOn: boolean;
    handLantern: boolean;
    kitSeen: boolean;
    xmasFound: number;
    fireflies: number;
    wish: { kind: string; n: number } | null;
    name: string;
    color: string;
    x: number;
    y: number;
    needs: { hunger: number; rest: number; fitness: number; thirst: number; warmth: number };
    flask: number;
    hammock: { x: number; y: number } | null;
    sleeping: boolean;
    inHammock: boolean;
    wood: number;
    berries: number;
    apples: number;
    mushrooms: number;
    cans: number;
    fish: number;
    rod: boolean;
    tent: { x: number; y: number } | null;
    radio: boolean;
    islandMap: boolean;
    landing: number;
    home: { x: number; y: number };
  };
  action: string | null;
  fires: { burning: boolean }[];
  stumps: number;
  animals: number;
  building: boolean;
  mode: string;
  roomCode: string | null;
  meId: string;
  lost: boolean;
  hostAway: boolean;
  players: { id: string; name: string; x: number; y: number }[];
  stumpList: number[];
  seed: number;
  book: string[];
  plane: { x: number; y: number; cells: [number, number][] };
  debris: { x: number; y: number }[];
  bridges: number[];
  size: number;
  trail: number;
  hutAngle: number | null;
  wreckNeedle: number;
  smoke: number;
  ripples: number;
  hut: { x: number; y: number };
  burrow: { x: number; y: number };
  burrowTalk: boolean;
  desk: boolean;
  ebenezer: { x: number; y: number } | null;
  ebMumble: string;
  boardOpen: boolean;
  hutRockets: number;
  fireflyDots: number;
  lighthouse: { x: number; y: number } | null;
  mapPois: { icon: string; seen: boolean }[];
  beam: boolean;
  castleGhost: boolean;
  relics: { ground: number; held: number; back: number; glints: number };
  basket: { day: number; at: number | null };
  xmas: { year: number; trees: number; opened: number } | null;
  snow: boolean;
  flakes: number;
  weather: { kind: string; on: boolean; drops: number; ripples: number };
  friend: { kind: string; dist: number } | null;
  snowmen: number;
  ghost: "ok" | "bad" | null;
  balls: number;
  flashCones: number;
  rings: Record<string, { fill: number; low: boolean } | null>;
  lanterns: number;
  fireworks: string[];
  fireworkParticles: number;
  herds: { x: number; y: number; sheep: number }[];
}
interface Hooks {
  ebenezerSpot(): [number, number] | null;
  setWeather(kind: string): void;
  board(reply: unknown): void;
  state(): WlState;
  teleport(x: number, y: number, fx?: number, fy?: number): void;
  dropNet(): void;
  setTime(t: number): void;
  setNeeds(n: Partial<WlState["me"]["needs"]>): void;
  setDoomLeft(sec: number): void;
  nextSantaGift(): [number, number, number, number, number] | null;
  nearestTree(): [number, number, number, number] | null;
  nearestBush(): [number, number] | null;
  buildSpot(): [number, number, number, number] | null;
  nearestAnimal(): [number, number, string] | null;
  friendSpot(): [number, number, number, number] | null;
  setFriendChance(c: number): void;
  riverSpot(): [number, number, number, number] | null;
  lakeSpot(): [number, number, number, number] | null;
  fishSpot(): [number, number, number, number] | null;
  waterSpot(kind: "fresh" | "sea"): [number, number, number, number] | null;
  hammockSpot(): [number, number, number, number] | null;
  give(items: Partial<Record<string, number>>): void;
  cell(x: number, y: number): { terrain: number; free: boolean; tree: number };
  finishLanding(): void;
  markTrail(x: number, y: number): void;
  fallenTree(): [number, number] | null;
  hutSpot(): [number, number, number, number] | null;
  burrowSpot(): [number, number, number, number] | null;
  swarmSpot(): [number, number] | null;
  xmasSpot(): [number, number, number, number] | null;
  snowSpot(): [number, number] | null;
  castleSpot(): [number, number] | null;
  palmSpot(): [number, number, number, number] | null;
  stoneSpot(): [number, number] | null;
  lighthouseSpot(): [number, number] | null;
  relicSpot(): [number, number, number, number] | null;
  appleSpot(): [number, number, number, number] | null;
}

declare global {
  interface Window {
    __dampf?: unknown;
  }
}

const hooks = <R>(page: Page, fn: (h: Hooks) => R) =>
  page.evaluate(`(${fn.toString()})(window.__dampf)`) as Promise<R>;
const state = (page: Page) => hooks(page, (h) => h.state());

/** relay: Adresse des Raum-Servers; leer = nur Einzelspieler (WL-AK-16) */
async function open(page: Page, relay = "", seed = 0, datum = "", extra = "") {
  const fixed = (seed ? `&seed=${seed}` : "") + (datum ? `&datum=${datum}` : "") + extra;
  await page.goto(`/games/waldlager/?e2e&relay=${encodeURIComponent(relay)}${fixed}`);
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
}

/** Warten, bis die Fallschirm-Landung vorbei ist */
async function landed(page: Page) {
  // Laufen mehrere Testfenster parallel, verliert ein Fenster den Fokus und das Spiel pausiert
  // (WL-AK-17) – dann steht auch die Landung. Weiterspielen; dauert es zu lange, Test-Hilfe.
  const t0 = Date.now();
  await expect
    .poll(
      async () => {
        const s = await state(page);
        if (s.screen === "paused")
          await page.getByRole("button", { name: "Weiterspielen" }).click();
        if (s.me.landing > 0 && Date.now() - t0 > 8_000)
          await page.evaluate(() => (window.__dampf as Hooks).finishLanding());
        return s.me.landing;
      },
      { timeout: 30_000 },
    )
    .toBe(0);
}

async function chopTree(page: Page) {
  const t = await hooks(page, (h) => h.nearestTree());
  expect(t).not.toBeNull();
  const [tx, ty, sx, sy] = t!;
  await page.evaluate(
    ([tx, ty, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
    [tx, ty, sx, sy],
  );
  await expect.poll(async () => (await state(page)).action).toBe("chop");
  const before = await state(page);
  for (let i = 0; i < 4; i++) await page.keyboard.press("e");
  // der Baum fällt immer; Holz gibt es nur mit 33 % Chance (WL-AK-87)
  await expect.poll(async () => (await state(page)).stumps).toBe(before.stumps + 1);
  expect((await state(page)).me.wood - before.me.wood).toBeGreaterThanOrEqual(0);
  expect((await state(page)).me.wood - before.me.wood).toBeLessThanOrEqual(1);
}

test("WL-AK-13: Desktop – hacken, Feuer und Zelt bauen, Beeren essen, Nacht", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  test.setTimeout(180_000);
  const errors = trackErrors(page);
  await open(page);
  // WL-AK-16: ohne Server keine Online-Knöpfe
  await expect(page.getByRole("button", { name: /beitreten/i })).toHaveCount(0);
  await expect(page.getByText("Offene Welten")).toHaveCount(0);
  await page.getByLabel("Dein Name").fill("Mia");
  await page.getByRole("button", { name: "Farbe #e74c3c" }).click();
  await page.getByRole("button", { name: "Los geht's" }).click();
  await expect.poll(async () => (await state(page)).screen).toBe("play");
  await landed(page);
  const s0 = await state(page);
  expect(s0.me.name).toBe("Mia");
  expect(s0.me.color).toBe("#e74c3c");
  expect(s0.animals).toBeGreaterThan(10);

  // Laufen mit der Tastatur (der Landeplatz ist zufällig: steht in einer Richtung ein Baum,
  // die nächste Richtung probieren)
  // Richtungen und Diagonalen nacheinander; zählt der weiteste Versuch
  let moved = 0;
  for (const keys of [
    ["ArrowDown"],
    ["ArrowUp"],
    ["ArrowLeft"],
    ["ArrowRight"],
    ["ArrowDown", "ArrowLeft"],
    ["ArrowDown", "ArrowRight"],
    ["ArrowUp", "ArrowLeft"],
    ["ArrowUp", "ArrowRight"],
  ]) {
    const a = (await state(page)).me;
    for (const k of keys) await page.keyboard.down(k);
    await page.waitForTimeout(900);
    for (const k of keys) await page.keyboard.up(k);
    const b = (await state(page)).me;
    moved = Math.max(moved, Math.hypot(b.x - a.x, b.y - a.y));
    if (moved > 0.3) break;
  }
  expect(moved).toBeGreaterThan(0.3);

  // Holz hacken: vier Bäume → 12 Holz
  for (let k = 0; k < 4; k++) {
    await hooks(page, (h) => h.setNeeds({ fitness: 100 }));
    await chopTree(page);
  }
  expect((await state(page)).stumps).toBe(4);
  // Holz ist knapp (WL-AK-87): fürs Bauen 12 Holz geben
  await hooks(page, (h) => h.give({ wood: 12 }));

  // Feuer bauen (B, 2)
  const spot = (await hooks(page, (h) => h.buildSpot()))!;
  await page.evaluate(
    (s) => (window.__dampf as Hooks).teleport(s[0]! + 0.5, s[1]! + 0.5, 1, 0),
    spot,
  );
  await page.keyboard.press("b");
  await expect.poll(async () => (await state(page)).building).toBe(true);
  await page.keyboard.press("2");
  await expect.poll(async () => (await state(page)).fires.length).toBe(1);
  expect((await state(page)).fires[0]!.burning).toBe(true);
  expect((await state(page)).me.wood).toBe(9);

  // Zelt bauen über den Button
  const spot2 = (await hooks(page, (h) => h.buildSpot()))!;
  await page.evaluate(
    (s) => (window.__dampf as Hooks).teleport(s[0]! + 0.5, s[1]! + 0.5, 1, 0),
    spot2,
  );
  await page.getByRole("button", { name: "Bauen" }).click();
  await page.getByRole("button", { name: /^Zelt/ }).click();
  await expect.poll(async () => (await state(page)).me.tent).not.toBeNull();
  expect((await state(page)).me.wood).toBe(1);

  // Beeren pflücken und essen
  const bush = (await hooks(page, (h) => h.nearestBush()))!;
  await page.evaluate((b) => (window.__dampf as Hooks).teleport(b[0]! + 0.5, b[1]! + 0.5), bush);
  await expect.poll(async () => (await state(page)).action).toBe("pick");
  await page.keyboard.press("e");
  await expect.poll(async () => (await state(page)).me.berries).toBe(4);
  await hooks(page, (h) => h.setNeeds({ hunger: 50 }));
  await page.keyboard.press("q");
  await expect.poll(async () => Math.round((await state(page)).me.needs.hunger)).toBe(62);
  expect((await state(page)).me.berries).toBe(3);

  // Zeit bis zur Nacht vorspulen
  await hooks(page, (h) => h.setTime(480));
  await expect.poll(async () => (await state(page)).phase).toBe("nacht");
  await expect.poll(async () => (await state(page)).dark).toBeGreaterThan(0.7);

  // WL-AK-10: Neuladen → Weiterspielen mit gleichem Stand
  await page.keyboard.press("Escape");
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  await page.getByRole("button", { name: "Weiterspielen" }).click();
  const s2 = await state(page);
  expect(s2.me.name).toBe("Mia");
  expect(s2.me.berries).toBe(3);
  expect(s2.me.tent).not.toBeNull();
  expect(s2.stumps).toBe(4);
  await expectNoErrors(errors);
});

test("WL-AK-14: Mobile – Joystick, Aktion, Essen, Bauen, Menü", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).tap();
  await expect.poll(async () => (await state(page)).screen).toBe("play");
  await landed(page);
  const vp = page.viewportSize()!;
  const stick = page.getByRole("slider", { name: "Laufen" });
  for (const el of [
    stick,
    page.getByRole("button", { name: "Aktion" }),
    page.getByRole("button", { name: "Essen" }),
    page.getByRole("button", { name: "Bauen" }),
    page.getByRole("button", { name: "Menü" }),
  ]) {
    await expect(el).toBeVisible();
    const b = (await el.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 0.5);
    expect(b.y + b.height).toBeLessThanOrEqual(vp.height + 0.5);
  }
  // Joystick bewegt die Figur (auf eine freie Fläche stellen)
  const free0 = (await hooks(page, (h) => h.buildSpot()))!;
  await page.evaluate((f) => (window.__dampf as Hooks).teleport(f[0]! + 0.5, f[1]! + 0.5), free0);
  const s0 = await state(page);
  const b = (await stick.boundingBox())!;
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: cx, y: cy }],
  });
  for (let i = 1; i <= 5; i++)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: cx, y: cy + i * 8 }],
    });
  await page.waitForTimeout(800);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  const s1 = await state(page);
  expect(Math.hypot(s1.me.x - s0.me.x, s1.me.y - s0.me.y)).toBeGreaterThan(0.15);

  // Aktion per Button (Holz hacken)
  const t = (await hooks(page, (h) => h.nearestTree()))!;
  await page.evaluate(
    (t) =>
      (window.__dampf as Hooks).teleport(t[2]! + 0.5, t[3]! + 0.5, t[0]! - t[2]!, t[1]! - t[3]!),
    t,
  );
  await expect(page.getByRole("button", { name: "Aktion" })).toHaveText(/Holz hacken/);
  const stumps0 = (await state(page)).stumps;
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Aktion" }).tap();
  await expect.poll(async () => (await state(page)).stumps).toBe(stumps0 + 1);
  await page.getByRole("button", { name: "Essen" }).tap();
  await page.getByRole("button", { name: "Bauen" }).tap();
  await expect(page.getByRole("button", { name: /^Lagerfeuer/ })).toBeVisible();
  await page.getByRole("button", { name: "✕" }).tap();
  await page.getByRole("button", { name: "Menü" }).tap();
  await expect(page.getByRole("button", { name: "Weiterspielen" })).toBeVisible();
  await expectNoErrors(errors);
});

test("WL-AK-17: Fokusverlust pausiert, allein hält die Zeit an", async ({ page }) => {
  test.setTimeout(90_000);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await expect.poll(async () => (await state(page)).screen).toBe("play");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect.poll(async () => (await state(page)).screen).toBe("paused");
  const t = (await state(page)).total;
  await page.waitForTimeout(600);
  expect((await state(page)).total).toBe(t);
  await page.getByRole("button", { name: "Weiterspielen" }).click();
  await expect.poll(async () => (await state(page)).total).toBeGreaterThan(t);
});

test("WL-AK-15: zwei Browser – Welt ist offen, Liste im Hauptmenü, beitreten, Gastgeber geht", async ({
  page,
  browser,
}) => {
  test.skip(isMobile(page), "nur Desktop");
  test.skip(!!process.env.DAMPF_URL, "braucht den lokalen Raum-Server");
  test.setTimeout(180_000);
  const relay = "ws://localhost:8787";
  // eindeutige Namen, falls mehrere Testläufe denselben Raum-Server nutzen
  const id = String(Math.floor(Math.random() * 1000)).padStart(3, "0");
  const host = `Mia${id}`;
  const gast = `Ben${id}`;
  const errors = trackErrors(page);
  await open(page, relay);
  await expect(page.getByText("Dein Name ist für alle sichtbar")).toBeVisible();
  await page.getByLabel("Dein Name").fill(host);
  await page.getByRole("button", { name: "Los geht's" }).click();
  // Ohne Zutun offen
  await expect
    .poll(async () => (await state(page)).roomCode, { timeout: 30_000 })
    .toMatch(/^[A-Z]{4}$/);
  await expect(page.getByText("Online · 1")).toBeVisible();

  const ctx2 = await browser.newContext();
  const guest = await ctx2.newPage();
  const errors2 = trackErrors(guest);
  await open(guest, relay);
  await guest.getByLabel("Dein Name").fill(gast);
  await guest.getByRole("button", { name: "Farbe #f1c40f" }).click();
  const lobby = guest.getByRole("region", { name: "Offene Welten" });
  await expect(lobby.getByText(`${host}s Welt`)).toBeVisible({ timeout: 20_000 });
  await expect(lobby.getByText(`${host} · 1 / 6`)).toBeVisible();
  await lobby.getByRole("button", { name: `${host}s Welt beitreten` }).click();
  await expect.poll(async () => (await state(guest)).mode, { timeout: 30_000 }).toBe("guest");
  // Beide sehen sich
  await expect.poll(async () => (await state(page)).players.length, { timeout: 30_000 }).toBe(2);
  await expect.poll(async () => (await state(guest)).players.length, { timeout: 30_000 }).toBe(2);
  expect((await state(guest)).seed).toBe((await state(page)).seed);
  await expect(page.getByText("Online · 2")).toBeVisible();

  // Liste zeigt jetzt beide Namen (dritter Browser im Hauptmenü)
  const ctx3 = await browser.newContext();
  const third = await ctx3.newPage();
  await open(third, relay);
  const lobby3 = third.getByRole("region", { name: "Offene Welten" });
  await expect(lobby3.getByText(`${host}, ${gast} · 2 / 6`)).toBeVisible({ timeout: 20_000 });

  // Gastgeber fällt einen Baum → beim Gast ist er ein Stumpf
  await page.bringToFront();
  if (await page.getByRole("button", { name: "Weiterspielen" }).isVisible())
    await page.getByRole("button", { name: "Weiterspielen" }).click();
  await landed(page);
  await landed(guest);
  // Gast in die Nähe des Gastgebers holen (große Insel)
  const hp = (await state(page)).me;
  await guest.evaluate((p) => (window.__dampf as Hooks).teleport(p.x + 3, p.y + 3), hp);
  await hooks(page, (h) => h.setNeeds({ fitness: 100 }));
  await chopTree(page);
  const stump = (await state(page)).stumpList[0]!;
  await expect
    .poll(async () => (await state(guest)).stumpList, { timeout: 15_000 })
    .toContain(stump);

  // Gast hackt selbst: Holz kommt vom Gastgeber zurück
  const t = (await hooks(guest, (h) => h.nearestTree()))!;
  await guest.bringToFront();
  await guest.evaluate(
    (t) =>
      (window.__dampf as Hooks).teleport(t[2]! + 0.5, t[3]! + 0.5, t[0]! - t[2]!, t[1]! - t[3]!),
    t,
  );
  // erst hacken, wenn der Gastgeber den Gast am Baum sieht (sonst hackt er ins Leere)
  await expect
    .poll(
      async () => {
        const g = (await state(page)).players.find((q) => q.name === gast);
        return !!g && Math.hypot(g.x - (t[2]! + 0.5), g.y - (t[3]! + 0.5)) < 0.3;
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  await page.bringToFront();
  await guest.waitForTimeout(400);
  const guestStumps = (await state(guest)).stumps;
  for (let i = 0; i < 4; i++) {
    await guest.keyboard.press("e");
    await guest.waitForTimeout(150);
  }
  // der Baum fällt beim Gast (Holz gibt es nur mit 33 % Chance, WL-AK-87)
  await expect
    .poll(async () => (await state(guest)).stumps, { timeout: 15_000 })
    .toBe(guestStumps + 1);

  // Essen geben (WL-AK-58): Gastgeber gibt dem Gast eine Beere
  if (await page.getByRole("button", { name: "Weiterspielen" }).isVisible())
    await page.getByRole("button", { name: "Weiterspielen" }).click();
  const hp2 = (await state(page)).me;
  await guest.bringToFront();
  await guest.evaluate((p) => (window.__dampf as Hooks).teleport(p.x + 1, p.y), hp2);
  await expect
    .poll(
      async () => {
        const g = (await state(page)).players.find((q) => q.name === gast);
        return !!g && Math.hypot(g.x - (hp2.x + 1), g.y - hp2.y) < 0.3;
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  await page.bringToFront();
  await hooks(page, (h) => h.give({ berries: 2 }));
  const beforeB = (await state(guest)).me.berries;
  await expect(page.getByRole("button", { name: "🤝 Geben" })).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "🤝 Geben" }).click();
  await page.getByRole("button", { name: /^Beere geben/ }).click();
  await expect(guest.getByText(`🫐 ${host} hat dir eine Beere gegeben!`)).toBeVisible();
  await expect.poll(async () => (await state(page)).me.berries).toBe(1);
  await expect
    .poll(async () => (await state(guest)).me.berries, { timeout: 15_000 })
    .toBe(beforeB + 1);

  // WL-AK-60: Verbindung des Gastes reißt ab → gleiche Kennung, weiter 2 Spieler
  const gid = (await state(guest)).meId;
  await guest.evaluate(() => (window.__dampf as Hooks).dropNet());
  await expect.poll(async () => (await state(guest)).lost, { timeout: 5_000 }).toBe(true);
  await expect.poll(async () => (await state(guest)).lost, { timeout: 30_000 }).toBe(false);
  expect((await state(guest)).meId).toBe(gid);
  expect((await state(guest)).mode).toBe("guest");
  await expect.poll(async () => (await state(page)).players.length, { timeout: 15_000 }).toBe(2);
  // … und die des Gastgebers: Gast wartet, danach dieselbe Welt
  const code = (await state(page)).roomCode;
  await page.evaluate(() => (window.__dampf as Hooks).dropNet());
  await expect(guest.getByText("Der Gastgeber ist kurz weg")).toBeVisible({ timeout: 10_000 });
  await expect.poll(async () => (await state(page)).lost, { timeout: 30_000 }).toBe(false);
  await expect(guest.getByText("Der Gastgeber ist kurz weg")).toBeHidden({ timeout: 10_000 });
  expect((await state(page)).roomCode).toBe(code);
  expect((await state(guest)).mode).toBe("guest");
  await expect.poll(async () => (await state(page)).players.length, { timeout: 15_000 }).toBe(2);

  // WL-AK-61: Gastgeber geht über das Menü → erst nachfragen
  await page.bringToFront();
  if (!(await page.getByRole("button", { name: "Hauptmenü" }).isVisible())) {
    if (await page.getByRole("button", { name: "Weiterspielen" }).isVisible())
      await page.getByRole("button", { name: "Weiterspielen" }).click();
    await page.keyboard.press("Escape");
  }
  await page.getByRole("button", { name: "Hauptmenü" }).click();
  await expect(page.getByText("Wenn du gehst, endet die Welt für 1 Mitspieler")).toBeVisible();
  await page.getByRole("button", { name: "Hierbleiben" }).click();
  await expect(page.getByRole("button", { name: "Weiterspielen" })).toBeVisible();
  expect((await state(page)).mode).toBe("host");
  await page.getByRole("button", { name: "Hauptmenü" }).click();
  // Gastgeber geht → Hinweis beim Gast sofort, Welt verschwindet aus der Liste
  await page.getByRole("button", { name: "Ja, verlassen" }).click();
  await expect(guest.getByRole("alert")).toContainText("Der Gastgeber hat die Welt verlassen", {
    timeout: 15_000,
  });
  await expect.poll(async () => (await state(guest)).mode).toBe("solo");
  await expect(lobby3.getByText(`${host}s Welt`)).toHaveCount(0, { timeout: 20_000 });
  await expectNoErrors(errors);
  await expectNoErrors(errors2);
  await ctx2.close();
  await ctx3.close();
});

test("WL-AK-22: Tier entdecken – Meldung und Tierbuch", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await expect.poll(async () => (await state(page)).screen).toBe("play");
  // erst landen: sonst überschreibt „Gelandet!“ die Meldung „Neu entdeckt“
  await landed(page);
  await hooks(page, (h) => h.setTime(100));
  const before = (await state(page)).book.length;
  const a = (await hooks(page, (h) => h.nearestAnimal()))!;
  expect(a).not.toBeNull();
  await page.evaluate((a) => (window.__dampf as Hooks).teleport(a[0] + 1.5, a[1]), a);
  // Unter Last kann ein paralleles Testfenster den Fokus nehmen (Spiel pausiert); dann weiter-
  // spielen und die Figur erneut neben das Tier setzen (es kann inzwischen weitergelaufen sein).
  await expect
    .poll(
      async () => {
        const s = await state(page);
        if (s.book.includes(a[2])) return s.book;
        if (s.screen === "paused")
          await page.getByRole("button", { name: "Weiterspielen" }).click();
        const b = await hooks(page, (h) => h.nearestAnimal());
        if (b && b[2] === a[2])
          await page.evaluate((b) => (window.__dampf as Hooks).teleport(b[0] + 1.5, b[1]), b);
        return s.book;
      },
      { timeout: 15_000 },
    )
    .toContain(a[2]);
  await expect(page.getByText(/^(Neu entdeckt: .+!|✨ Ein Einhorn! ✨)$/)).toBeVisible();
  expect((await state(page)).book.length).toBeGreaterThan(before);

  // Tierbuch über das Menü (das Menü hält das Spiel an; erst dann zählen, denn bis dahin kann
  // die Figur schon das nächste Tier entdeckt haben)
  const mobile = isMobile(page);
  const tap = (n: string) =>
    mobile
      ? page.getByRole("button", { name: n }).tap()
      : page.getByRole("button", { name: n }).click();
  await tap("Menü");
  const count = (await state(page)).book.length;
  await tap("Tierbuch");
  await expect(page.getByText(`${count} / ${SPECIES.length} entdeckt`)).toBeVisible();
  await expect(page.getByText("???").first()).toBeVisible();
  const entry = page.locator(".wl-animal:not(.unseen)").first();
  await expect(entry).toBeVisible();
  await tap("Zurück");

  // Neuladen: Tierbuch bleibt
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  expect((await state(page)).book).toContain(a[2]);
  await page.getByRole("button", { name: "Tierbuch" }).click();
  await expect(page.getByText(`${count} / ${SPECIES.length} entdeckt`)).toBeVisible();
  await expectNoErrors(errors);
});

test("WL-AK-27: Fallschirm, Flugzeug, Funkgerät", async ({ page }) => {
  test.setTimeout(120_000);
  // Alle Tiere schon im Tierbuch: sonst überschreibt „Neu entdeckt: …“ die geprüften Meldungen
  await page.addInitScript(
    ([key, seen]) => localStorage.setItem(key as string, JSON.stringify({ v: 1, seen })),
    [BOOK_KEY, SPECIES.map((s) => s.id)] as const,
  );
  const errors = trackErrors(page);
  await open(page);
  const mobile = isMobile(page);
  const press = (n: string) =>
    mobile
      ? page.getByRole("button", { name: n }).tap()
      : page.getByRole("button", { name: n }).click();
  await page.getByLabel("Dein Name").fill("Lea");
  await press("Los geht's");
  await expect.poll(async () => (await state(page)).screen).toBe("play");
  const s0 = await state(page);
  expect(s0.size).toBe(256);
  expect(s0.me.landing).toBeGreaterThan(0);
  // Während der Landung keine Bewegung
  const x0 = s0.me.x;
  if (!mobile) {
    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(400);
    await page.keyboard.up("ArrowRight");
    expect((await state(page)).me.x).toBe(x0);
  }
  await landed(page);
  await expect(page.getByText(/^Gelandet!/)).toBeVisible();
  const s1 = await state(page);
  expect(Math.hypot(s1.me.home.x - s1.plane.x, s1.me.home.y - s1.plane.y)).toBeGreaterThanOrEqual(
    58,
  );
  // Ohne Funkgerät kein Funk
  await expect(page.getByRole("button", { name: /Karte/ })).toBeHidden();
  // Test-Hilfe: zum Flugzeug
  const [cx, cy] = s1.plane.cells[0]!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! - 1.5, y! + 0.5), [cx, cy]);
  await expect.poll(async () => (await state(page)).me.radio).toBe(true);
  await expect(
    page.getByText("📻 Du hast ein Funkgerät gefunden – jetzt hast du eine Karte der Insel!"),
  ).toBeVisible();
  const funk = page.getByRole("button", { name: /Karte/ });
  await expect(funk).toBeVisible();
  const vp = page.viewportSize()!;
  const b = (await funk.boundingBox())!;
  expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 0.5);
  expect(b.y + b.height).toBeLessThanOrEqual(vp.height + 0.5);
  await press("🗺️ Karte");
  const me = (await state(page)).me;
  await expect(page.getByRole("list", { name: "Spieler" })).toContainText(
    `Lea · X ${Math.floor(me.x)} · Y ${Math.floor(me.y)}`,
  );
  await expect(page.getByLabel("Inselkarte")).toBeVisible();
  await press("Zurück");
  // Funkgerät bleibt nach Neuladen
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  await press("Weiterspielen");
  expect((await state(page)).me.radio).toBe(true);
  await expectNoErrors(errors);
});

test("WL-AK-30: Brücke bauen, über den Fluss laufen, Trümmer ansehen", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  test.setTimeout(180_000);
  // volles Tierbuch: sonst kann „Neu entdeckt“ die Trümmer-Meldung überdecken
  await page.addInitScript(
    ([key, seen]) => localStorage.setItem(key as string, JSON.stringify({ v: 1, seen })),
    [BOOK_KEY, SPECIES.map((s) => s.id)] as const,
  );
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await landed(page);
  // Holz für bis zu vier Brückenstücke (Flüsse sind 2–4 Felder breit)
  for (let k = 0; k < 4; k++) {
    await hooks(page, (h) => h.setNeeds({ fitness: 100 }));
    await chopTree(page);
  }
  // Holz ist knapp (WL-AK-87): für die Brücke Holz geben
  await hooks(page, (h) => h.give({ wood: 12 }));
  expect((await state(page)).me.wood).toBeGreaterThanOrEqual(12);
  const spot = (await hooks(page, (h) => h.riverSpot()))!;
  expect(spot).not.toBeNull();
  const [sx, sy, fx, fy] = spot;
  await page.evaluate(
    (s) => (window.__dampf as Hooks).teleport(s[0]! + 0.5, s[1]! + 0.5, s[2], s[3]),
    spot,
  );
  await page.keyboard.press("b");
  // Stück für Stück bauen, bis vor der Figur kein Flusswasser mehr ist
  let built = 0;
  for (let k = 0; k < 4; k++) {
    const before = (await state(page)).bridges.length;
    await page.keyboard.press("3");
    await page.waitForTimeout(100);
    if ((await state(page)).bridges.length === before) break;
    built++;
    await page.evaluate(
      ([x, y, fx, fy]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, fx, fy),
      [sx + fx * built, sy + fy * built, fx, fy],
    );
  }
  expect(built).toBeGreaterThanOrEqual(1);
  expect((await state(page)).bridges.length).toBe(built);
  await page.keyboard.press("Escape");
  // über die Brücke ans andere Ufer laufen: Kachelrichtung → Bildschirm-Tasten
  const keys =
    fx === 1
      ? ["ArrowRight", "ArrowDown"]
      : fx === -1
        ? ["ArrowLeft", "ArrowUp"]
        : fy === 1
          ? ["ArrowLeft", "ArrowDown"]
          : ["ArrowRight", "ArrowUp"];
  let last = -Infinity;
  const along = async () => {
    const s = await state(page);
    const d = (s.me.x - (sx + 0.5)) * fx + (s.me.y - (sy + 0.5)) * fy;
    // paralleles Testfenster hat den Fokus genommen → Spiel pausiert: weiterspielen, Tasten neu drücken
    if (s.screen === "paused") {
      await page.getByRole("button", { name: "Weiterspielen" }).click();
      for (const k of keys) await page.keyboard.down(k);
    } else if (d <= last) {
      // keine Bewegung seit der letzten Abfrage (z. B. eine Taste ging beim Fokuswechsel verloren):
      // zurück auf die Brückenmitte und beide Tasten neu drücken
      for (const k of keys) await page.keyboard.up(k);
      await page.evaluate(
        ([x, y, fx, fy]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, fx, fy),
        [sx + fx * Math.max(1, Math.round(d)), sy + fy * Math.max(1, Math.round(d)), fx, fy],
      );
      for (const k of keys) await page.keyboard.down(k);
    }
    last = d;
    return d;
  };
  for (const k of keys) await page.keyboard.down(k);
  // laufen, bis man jenseits der Brücke steht (langsame Rechner brauchen länger)
  await expect.poll(along, { timeout: 15_000 }).toBeGreaterThan(built + 0.4);
  for (const k of keys) await page.keyboard.up(k);

  // Trümmerteil ansehen
  const d = (await state(page)).debris[0]!;
  await page.evaluate((d) => (window.__dampf as Hooks).teleport(d.x + 0.5, d.y + 0.5), d);
  await expect.poll(async () => (await state(page)).action).toBe("inspect");
  await page.keyboard.press("e");
  await expect(
    page.getByText(
      // beim ersten Mal kommt der Fund der Sonnenbrille dazu (WL-AK-107)
      /^Ein Stück Flugzeug! Die Spur führt nach .+ – (ganz nah|nicht mehr weit|noch weit weg)\.( 👕 Gefunden: .+)?$/,
    ),
  ).toBeVisible();
  await expectNoErrors(errors);
});

test("WL-AK-32: Eigene Farbe über den Farbwähler", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  const pick = page.getByLabel("Eigene Farbe");
  await pick.fill("#00ff7f");
  await expect(page.locator(".wl-color-pick")).toHaveClass(/\bon\b/);
  await expect(page.locator('.wl-color[aria-pressed="true"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await expect.poll(async () => (await state(page)).screen).toBe("play");
  expect((await state(page)).me.color).toBe("#00ff7f");

  await page.reload();
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  expect((await state(page)).me.color).toBe("#00ff7f");
  await expect(page.locator(".wl-color-pick")).toHaveClass(/\bon\b/);
  await expectNoErrors(errors);
});

test("WL-AK-33: Tierbuch-Suche", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await expect.poll(async () => (await state(page)).screen).toBe("play");
  await landed(page);
  await hooks(page, (h) => h.setTime(100));
  const a = (await hooks(page, (h) => h.nearestAnimal()))!;
  expect(a).not.toBeNull();
  await page.evaluate((a) => (window.__dampf as Hooks).teleport(a[0] + 1.5, a[1]), a);
  await expect.poll(async () => (await state(page)).book).toContain(a[2]);
  const book = (await state(page)).book;
  const sp = SPECIES.find((s) => s.id === a[2])!;
  const others = SPECIES.filter((s) => !book.includes(s.id));

  const mobile = isMobile(page);
  const tap = (n: string) =>
    mobile
      ? page.getByRole("button", { name: n }).tap()
      : page.getByRole("button", { name: n }).click();
  await tap("Menü");
  await tap("Tierbuch");
  const search = page.getByLabel("Tier suchen");
  const visible = page.locator(".wl-animal:visible");
  await expect(visible).toHaveCount(SPECIES.length);

  // Teil des Namens, anders geschrieben → nur passende entdeckte Tiere, keine „???“
  const part = sp.name.slice(0, Math.min(3, sp.name.length)).toUpperCase();
  await search.fill(part);
  await expect(visible.first()).toBeVisible();
  await expect(page.locator(".wl-animal.unseen:visible")).toHaveCount(0);
  await expect(visible.filter({ hasText: sp.name })).toHaveCount(1);
  const n = book.filter((id) =>
    SPECIES.find((s) => s.id === id)!
      .name.toLowerCase()
      .includes(part.toLowerCase()),
  ).length;
  await expect(visible).toHaveCount(n);

  // Tippen löst keine Spieltasten aus (Tierbuch bleibt offen, Spiel bleibt im Menü)
  await search.fill("");
  await search.pressSequentially("tweq");
  await expect(page.getByLabel("Tier suchen")).toBeVisible();
  expect((await state(page)).screen).not.toBe("play");

  // unpassender Text → Hinweis; ein unentdecktes Tier lässt sich nicht finden
  await search.fill("xyzxyz");
  await expect(page.getByText("Kein entdecktes Tier heißt so.")).toBeVisible();
  await expect(visible).toHaveCount(0);
  if (others.length) {
    await search.fill(others[0]!.name);
    await expect(page.locator(".wl-animal.unseen:visible")).toHaveCount(0);
  }

  // leer → wieder alle
  await search.fill("");
  await expect(visible).toHaveCount(SPECIES.length);
  await expect(page.getByText("Kein entdecktes Tier heißt so.")).toBeHidden();
  await tap("Zurück");
  await expectNoErrors(errors);
});

test("WL-AK-36: Tierbuch zeigt, wer gerade unterwegs ist", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await expect.poll(async () => (await state(page)).screen).toBe("play");
  await landed(page);
  const day = SPECIES.find((s) => s.time === "tag" && s.id !== "hai" && s.id !== "einhorn")!;
  const night = SPECIES.find((s) => s.time === "nacht")!;
  const mobile = isMobile(page);
  const tap = (n: string) =>
    mobile
      ? page.getByRole("button", { name: n }).tap()
      : page.getByRole("button", { name: n }).click();
  const check = async (t: number, dayText: string, nightText: string) => {
    await page.evaluate((t) => (window.__dampf as Hooks).setTime(t), t);
    await tap("Menü");
    await tap("Tierbuch");
    await expect(page.locator(`.wl-animal[data-id="${day.id}"] .wl-active`)).toHaveText(dayText);
    await expect(page.locator(`.wl-animal[data-id="${night.id}"] .wl-active`)).toHaveText(
      nightText,
    );
    await tap("Zurück");
    await tap("Weiterspielen");
    await expect.poll(async () => (await state(page)).screen).toBe("play");
  };
  await check(100, "🟢 Jetzt unterwegs", "💤 Schläft gerade");
  await check(500, "💤 Schläft gerade", "🟢 Jetzt unterwegs");
  await expectNoErrors(errors);
});

test("WL-AK-37: Regenbogenspur wird gezeichnet, auch nachts", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await landed(page);
  await page.evaluate(() => {
    const h = window.__dampf as Hooks;
    const me = h.state().me;
    for (let k = 1; k <= 5; k++) h.markTrail(Math.floor(me.x) + k, Math.floor(me.y));
  });
  expect((await state(page)).trail).toBeGreaterThanOrEqual(5);
  await page.waitForTimeout(300);
  await hooks(page, (h) => h.setTime(500));
  await page.waitForTimeout(300);
  expect((await state(page)).trail).toBeGreaterThanOrEqual(5);
  await expectNoErrors(errors);
});

test("WL-AK-43/58: Hütte, Truhe, Apfelbaum und Ess-Auswahl", async ({ page }) => {
  test.setTimeout(120_000);
  // volles Tierbuch: sonst kann „Neu entdeckt“ die Meldungen überdecken
  await page.addInitScript(
    ([key, seen]) => localStorage.setItem(key as string, JSON.stringify({ v: 1, seen })),
    [BOOK_KEY, SPECIES.map((s) => s.id)] as const,
  );
  const errors = trackErrors(page);
  await open(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await tap("Los geht's");
  await landed(page);
  const go = async (spot: [number, number, number, number]) => {
    const [tx, ty, sx, sy] = spot;
    await page.evaluate(
      ([tx, ty, sx, sy]) =>
        (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
      [tx, ty, sx, sy],
    );
  };
  const act = async () => {
    if (mobile) await tap("Aktion");
    else await page.keyboard.press("e");
  };
  const resumeIfPaused = async () => {
    if ((await state(page)).screen === "paused") await tap("Weiterspielen");
  };

  // Hütte: Meldung und Kiste
  const hut = (await hooks(page, (h) => h.hutSpot()))!;
  expect(hut).not.toBeNull();
  await go(hut);
  await expect(page.getByText(/^Eine verlassene Hütte!/)).toBeVisible();
  // Truhe: zwei Dosen nehmen, Holz hineinlegen und wieder nehmen (WL-AK-58)
  await resumeIfPaused();
  await tap("📦 Truhe");
  const box = page.locator(".wl-chest [data-c=box]");
  await box.getByRole("button", { name: "Nehmen: 🥫" }).click();
  await box.getByRole("button", { name: "Nehmen: 🥫" }).click();
  await expect.poll(async () => (await state(page)).me.cans).toBe(2);
  await hooks(page, (h) => h.give({ wood: 3 }));
  await page
    .locator(".wl-chest [data-c=mine]")
    .getByRole("button", { name: "Hineinlegen: 🪵" })
    .click();
  await expect.poll(async () => (await state(page)).me.wood).toBe(2);
  await box.getByRole("button", { name: "Nehmen: 🪵" }).click();
  await expect.poll(async () => (await state(page)).me.wood).toBe(3);
  await tap("Fertig");
  // auf dem Handy stehen die Vorräte im 🎒 Beutel (WL-AK-89)
  if (mobile) await tap("🎒 Vorräte");
  await expect(page.getByText("🥫 2")).toBeVisible();

  // Apfelbaum schütteln
  const apple = (await hooks(page, (h) => h.appleSpot()))!;
  expect(apple).not.toBeNull();
  await go(apple);
  await expect.poll(async () => (await resumeIfPaused(), (await state(page)).action)).toBe("shake");
  await act();
  await expect.poll(async () => (await state(page)).me.apples).toBe(2);

  // Essen: mehrere Sorten → Auswahl-Leiste
  await hooks(page, (h) => h.setNeeds({ hunger: 40 }));
  if (mobile) await tap("Essen");
  else await page.keyboard.press("q");
  const bar = page.getByRole("group", { name: "Was möchtest du essen?" });
  await expect(bar).toBeVisible();
  await expect(bar.getByRole("button", { name: "Dose essen (2)" })).toBeVisible();
  const h0 = (await state(page)).me.needs.hunger;
  if (mobile) await bar.getByRole("button", { name: "Apfel essen (2)" }).tap();
  else await bar.getByRole("button", { name: "Apfel essen (2)" }).click();
  await expect.poll(async () => (await state(page)).me.apples).toBe(1);
  expect((await state(page)).me.needs.hunger).toBeGreaterThan(h0 + 15);
  await expect(bar).toBeHidden();
  await expectNoErrors(errors);
});

test("WL-AK-45: Kompass, Hütten-Nadel mit Funkgerät, Hütte auf der Karte", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(
    ([key, seen]) => localStorage.setItem(key as string, JSON.stringify({ v: 1, seen })),
    [BOOK_KEY, SPECIES.map((s) => s.id)] as const,
  );
  const errors = trackErrors(page);
  await open(page);
  const mobile = isMobile(page);
  const press = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await press("Los geht's");
  await landed(page);
  const compass = page.getByRole("img", { name: "Kompass, Norden oben" });
  await expect(compass).toBeVisible();
  await expect(compass.getByText("N", { exact: true })).toBeVisible();
  await expect(page.locator(".wl-needle:not(.wl-wreck)")).toBeHidden();
  expect((await state(page)).hutAngle).toBeNull();

  // Funkgerät holen → Nadel zur Hütte
  const s1 = await state(page);
  const [cx, cy] = s1.plane.cells[0]!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! - 1.5, y! + 0.5), [cx, cy]);
  await expect.poll(async () => (await state(page)).me.radio).toBe(true);
  await expect(page.locator(".wl-needle:not(.wl-wreck)")).toBeVisible();
  const s2 = await state(page);
  const want = bearing(s2.hut.x + 0.5 - s2.me.x, s2.hut.y + 0.5 - s2.me.y);
  const diff = Math.abs(((s2.hutAngle! - want + 540) % 360) - 180);
  expect(diff).toBeLessThan(3);

  // Funk-Karte
  await press(/Karte/);
  await expect(page.getByLabel("Inselkarte")).toBeVisible();
  await press("Zurück");
  await expectNoErrors(errors);
});

test("WL-AK-47: Rauch über dem Wrack, umgeknickte Bäume sind begehbar", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  // feste Insel mit umgeknickten Bäumen (nicht jede Schneise trifft Bäume)
  await open(page, "", 7932);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await landed(page);
  const s1 = await state(page);
  const [cx, cy] = s1.plane.cells[0]!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! - 3.5, y! + 0.5), [cx, cy]);
  await expect.poll(async () => (await state(page)).smoke).toBeGreaterThan(5);
  const f = (await hooks(page, (h) => h.fallenTree()))!;
  expect(f).not.toBeNull();
  const c = await page.evaluate(([x, y]) => (window.__dampf as Hooks).cell(x!, y!), f);
  expect(c.free).toBe(true);
  expect(c.tree).toBeGreaterThan(0);
  await expectNoErrors(errors);
});

test("WL-AK-53: Wasserringe am See, Seefeld ist nicht begehbar", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await landed(page);
  const spot = (await hooks(page, (h) => h.lakeSpot()))!;
  expect(spot).not.toBeNull();
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), spot);
  await expect.poll(async () => (await state(page)).ripples).toBeGreaterThan(0);
  const c = await page.evaluate(([, , x, y]) => (window.__dampf as Hooks).cell(x!, y!), spot);
  expect(c.terrain).toBe(9);
  expect(c.free).toBe(false);
  await expectNoErrors(errors);
});

test("WL-AK-55: Angel bauen, angeln, Fisch essen", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await landed(page);
  await hooks(page, (h) => h.give({ wood: 10, berries: 0 }));
  await page.getByRole("button", { name: "Bauen" }).click();
  await page.getByRole("button", { name: "Angel (5 Holz)" }).click();
  await expect(page.locator('[data-h="rod"]')).toBeVisible();
  expect((await state(page)).me.wood).toBe(5);
  const spot = (await hooks(page, (h) => h.fishSpot()))!;
  expect(spot).not.toBeNull();
  await page.evaluate(
    ([x, y, fx, fy]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, fx, fy),
    spot,
  );
  await expect.poll(async () => (await state(page)).action).toBe("fish");
  await page.locator('[data-b="act"]').click();
  await expect.poll(async () => (await state(page)).me.fish).toBe(1);
  await expect(page.locator('[data-h="fish"]')).toHaveText("🐟 1");
  await page.locator('[data-b="eat"]').click();
  await expect.poll(async () => (await state(page)).me.fish).toBe(0);
  await expectNoErrors(errors);
});

test("WL-AK-59: Wrack-Nadel kurz nach der Landung", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await landed(page);
  await expect.poll(async () => (await state(page)).wreckNeedle).toBeGreaterThan(0);
  await expect(page.locator(".wl-wreck")).toBeVisible();
  await expect.poll(async () => (await state(page)).wreckNeedle, { timeout: 8_000 }).toBe(0);
  await expect(page.locator(".wl-wreck")).toBeHidden();
  await expectNoErrors(errors);
});

test("WL-AK-48: nachts erscheint die Wärme-Leiste", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await page.getByRole("button", { name: "Los geht's" }).click();
  await landed(page);
  // auf dem Handy steht die Wärme als Viertel im Ring um den Joystick (WL-AK-84)
  if (isMobile(page)) {
    await hooks(page, (h) => h.setTime(100));
    await expect.poll(async () => (await state(page)).rings.warmth).toBeNull();
    await hooks(page, (h) => h.setTime(500));
    await expect.poll(async () => (await state(page)).rings.warmth).not.toBeNull();
    await expect(page.locator(".wl-rings")).toContainText("🔥");
    await expectNoErrors(errors);
    return;
  }
  const bar = page.locator('.wl-bar[data-n="warmth"]');
  await hooks(page, (h) => h.setTime(100));
  await expect(bar).toBeHidden();
  await hooks(page, (h) => h.setTime(500));
  await expect(bar).toBeVisible();
  await expect(bar).toContainText("Wärme");
  await expectNoErrors(errors);
});

test("WL-AK-62: heißt jetzt „Die Gestrandeten“", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await expect(page).toHaveTitle(/^Die Gestrandeten/);
  await expect(page.getByRole("heading", { name: "Die Gestrandeten" }).first()).toBeVisible();
  expect(page.url()).toContain("/games/waldlager/");
  await expectNoErrors(errors);
});

test("WL-AK-63/64: Schafherde entdecken und Hügelhöhle finden", async ({ page }) => {
  test.setTimeout(120_000);
  // Tierbuch voll bis auf das Schaf: sonst überdecken andere „Neu entdeckt“-Meldungen
  await page.addInitScript(
    ([key, seen]) => localStorage.setItem(key as string, JSON.stringify({ v: 1, seen })),
    [BOOK_KEY, SPECIES.map((s) => s.id).filter((id) => id !== "schaf")] as const,
  );
  const errors = trackErrors(page);
  await open(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await tap("Los geht's");
  await landed(page);
  await hooks(page, (h) => h.setTime(600 * 3 + 200));
  const s0 = await state(page);
  expect(s0.herds).toHaveLength(2);
  for (const h of s0.herds) expect(h.sheep).toBeGreaterThanOrEqual(7);
  expect(s0.burrowTalk).toBe(false);
  // der Herde schrittweise nähern, bis ein Schaf entdeckt ist (Schafe stehen bis 3 Felder
  // von der Herdenmitte, tagsüber sieht man 5 Felder weit)
  const herd = s0.herds[0]!;
  let found = false;
  for (let r = 1; r <= 6 && !found; r++) {
    const moved = await page.evaluate(
      ([hx, hy, r]) => {
        const h = window.__dampf as Hooks;
        for (let dx = -r!; dx <= r!; dx++)
          for (let dy = -r!; dy <= r!; dy++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = Math.floor(hx! + dx);
            const y = Math.floor(hy! + dy);
            if (h.cell(x, y).free) {
              h.teleport(x + 0.5, y + 0.5);
              return true;
            }
          }
        return false;
      },
      [herd.x, herd.y, r],
    );
    if (!moved) continue;
    found = await expect
      .poll(async () => (await state(page)).book.includes("schaf"), { timeout: 1500 })
      .toBe(true)
      .then(() => true)
      .catch(() => false);
  }
  // entdeckt = im Tierbuch (die Meldung kann schon wieder weg sein)
  expect(found).toBe(true);
  // Hügelhöhle: Meldung und Sprechblase
  const spot = (await hooks(page, (h) => h.burrowSpot()))!;
  expect(spot).not.toBeNull();
  await page.evaluate(
    ([tx, ty, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
    spot,
  );
  await expect(page.getByText("🍵 Du hast die versteckte Hügelhöhle gefunden!")).toBeVisible();
  await expect.poll(async () => (await state(page)).burrowTalk).toBe(true);
  expect(errors).toEqual([]);
});

test("WL-AK-67: Feuerwerk aus der Hütte zünden", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(
    ([key, seen]) => localStorage.setItem(key as string, JSON.stringify({ v: 1, seen })),
    [BOOK_KEY, SPECIES.map((s) => s.id)] as const,
  );
  const errors = trackErrors(page);
  await open(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await tap("Los geht's");
  await landed(page);
  const [tx, ty, sx, sy] = (await hooks(page, (h) => h.hutSpot()))!;
  await page.evaluate(
    ([tx, ty, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
    [tx, ty, sx, sy],
  );
  // tagsüber: Hinweis, nichts wird gezündet
  await hooks(page, (h) => h.setTime(600 * 2 + 100));
  if ((await state(page)).screen === "paused") await tap("Weiterspielen");
  await tap("📦 Truhe");
  await expect(page.getByText("🚀 Feuerwerk (99)")).toBeVisible();
  await page.getByRole("button", { name: "Nehmen: 🚀" }).click();
  await expect(page.getByText("🚀 Feuerwerk (98)")).toBeVisible();
  await page.getByRole("button", { name: "Fertig" }).click();
  await expect(page.locator('[data-h="rockets"]')).toHaveText("🚀 1");
  await tap("🚀 Zünden");
  await expect(page.getByText(/^Feuerwerk sieht man nur, wenn es dunkel ist/)).toBeVisible();
  expect((await state(page)).me.rockets).toBe(1);
  // nachts: Rakete steigt, zerplatzt in Partikel
  await hooks(page, (h) => h.setTime(600 * 2 + 470));
  if ((await state(page)).screen === "paused") await tap("Weiterspielen");
  await tap("🚀 Zünden");
  await expect.poll(async () => (await state(page)).fireworks.length).toBe(1);
  expect((await state(page)).me.rockets).toBe(0);
  await expect
    .poll(async () => (await state(page)).fireworkParticles, { timeout: 15_000 })
    .toBeGreaterThan(20);
  expect((await state(page)).hutRockets).toBe(98);
  expect(errors).toEqual([]);
});

test("WL-AK-69: Wichtelring vom Hügel-Wichtel", async ({ page }) => {
  test.setTimeout(120_000);
  await page.addInitScript(
    ([key, seen]) => localStorage.setItem(key as string, JSON.stringify({ v: 1, seen })),
    [BOOK_KEY, SPECIES.map((s) => s.id)] as const,
  );
  const errors = trackErrors(page);
  await open(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await tap("Los geht's");
  await landed(page);
  await expect(page.getByRole("button", { name: "💍 Ring" })).toBeHidden();
  const spot = (await hooks(page, (h) => h.burrowSpot()))!;
  await page.evaluate(
    ([tx, ty, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
    spot,
  );
  await expect(page.getByText("Der Hügel-Wichtel schenkt dir einen Wichtelring!")).toBeVisible();
  if ((await state(page)).screen === "paused") await tap("Weiterspielen");
  const ring = page.getByRole("button", { name: "💍 Ring" });
  await expect(ring).toBeVisible();
  await tap("💍 Ring");
  await expect.poll(async () => (await state(page)).me.ringOn).toBe(true);
  await expect.poll(async () => (await state(page)).me.alpha).toBeLessThan(0.6);
  await expect(ring).toHaveText(/^💍 [01]:\d\d$/);
  await tap("💍 Ring");
  await expect.poll(async () => (await state(page)).me.ringOn).toBe(false);
  await expect.poll(async () => (await state(page)).me.alpha).toBe(1);
  expect(errors).toEqual([]);
});

async function startGame(page: Page, datum = "", seed = 0) {
  await page.addInitScript(
    ([key, seen]) => localStorage.setItem(key as string, JSON.stringify({ v: 1, seen })),
    [BOOK_KEY, SPECIES.map((s) => s.id)] as const,
  );
  const errors = trackErrors(page);
  await open(page, "", seed, datum);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await tap("Los geht's");
  await landed(page);
  const resume = async () => {
    if ((await state(page)).screen === "paused") await tap("Weiterspielen");
  };
  return { errors, tap, resume };
}

test("WL-AK-72: Wunsch des Hügel-Wichtels erfüllen und Tee trinken", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  const spot = (await hooks(page, (h) => h.burrowSpot()))!;
  await page.evaluate(
    ([tx, ty, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
    spot,
  );
  await resume();
  await tap("🍵 Wichtel");
  await expect(page.getByText(/Ich hätte so gern/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Schenken" })).toBeDisabled();
  await hooks(page, (h) =>
    h.give({ mushrooms: 5, berries: 5, apples: 5, fish: 5, wood: 5, cans: 5 }),
  );
  await expect(page.getByRole("button", { name: "Schenken" })).toBeEnabled();
  await page.getByRole("button", { name: "Schenken" }).click();
  await expect(page.getByText(/Komm morgen wieder/)).toBeVisible();
  await page.getByRole("button", { name: "Tschüss" }).click();
  await expect(page.locator('[data-h="tea"]')).toHaveText("🍵 2");
  await resume();
  await tap("Essen");
  await page.getByRole("button", { name: /^Tee trinken/ }).click();
  await expect(page.locator('[data-h="tea"]')).toHaveText("🍵 1");
  expect(errors).toEqual([]);
});

test("WL-AK-73: Glühwürmchen fangen und Laterne bauen", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  await hooks(page, (h) => h.setTime(600 * 2 + 450));
  const [x, y] = (await hooks(page, (h) => h.swarmSpot()))!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), [x, y]);
  await resume();
  await expect(page.getByRole("button", { name: "Aktion" })).toHaveText(/Glühwürmchen fangen/);
  await tap("Aktion");
  await expect(page.locator('[data-h="fireflies"]')).toHaveText("✨ 1");
  expect((await state(page)).fireflyDots).toBeGreaterThan(0);
  // Laterne bauen: 5 Glühwürmchen und Holz, freies Feld vor der Figur
  const [sx, sy, fx, fy] = (await hooks(page, (h) => h.buildSpot()))!;
  await page.evaluate(
    ([sx, sy, fx, fy]) => {
      const h = window.__dampf as Hooks;
      h.teleport(sx! + 0.5, sy! + 0.5, fx, fy);
      h.give({ fireflies: 5, wood: 2 });
    },
    [sx, sy, fx, fy],
  );
  await resume();
  await tap("Bauen");
  await tap(/Laterne/);
  await expect.poll(async () => (await state(page)).lanterns).toBe(1);
  await expect(page.locator('[data-h="fireflies"]')).toBeHidden();
  expect(errors).toEqual([]);
});

test("WL-AK-77: Weihnachtszeit – Geschenke, Schneemann, Schnee", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page, "2026-12-05");
  const s0 = await state(page);
  expect(s0.xmas).toEqual({ year: 2026, trees: 24, opened: 0 });
  expect(s0.snow).toBe(true);
  const [tx, ty, sx, sy] = (await hooks(page, (h) => h.xmasSpot()))!;
  await page.evaluate(
    ([tx, ty, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
    [tx, ty, sx, sy],
  );
  await resume();
  await expect(page.getByRole("button", { name: "Aktion" })).toHaveText(/Geschenke öffnen/);
  await tap("Aktion");
  await expect(page.getByText(/1 von 24 Weihnachtsbäumen/)).toBeVisible();
  await expect(page.locator('[data-h="sweets"]')).toHaveText(/^🍬 [12]$/);
  // Schneemann
  const [bx, by, fx, fy] = (await hooks(page, (h) => h.buildSpot()))!;
  await page.evaluate(
    ([bx, by, fx, fy]) => {
      const h = window.__dampf as Hooks;
      h.teleport(bx! + 0.5, by! + 0.5, fx, fy);
      h.give({ wood: 3 });
    },
    [bx, by, fx, fy],
  );
  await resume();
  await tap("Bauen");
  await tap(/Schneemann/);
  await expect.poll(async () => (await state(page)).snowmen).toBe(1);
  expect(errors).toEqual([]);
});

test("WL-AK-77: außerhalb der Weihnachtszeit nichts davon", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap } = await startGame(page, "2026-11-01");
  const s0 = await state(page);
  expect(s0.xmas).toBeNull();
  expect(s0.snow).toBe(false);
  await tap("Bauen");
  await expect(page.getByRole("button", { name: /Schneemann/ })).toBeHidden();
  expect(errors).toEqual([]);
});

test("WL-AK-78: Handy – Aktionsrad, Joystick-Tippen, kompakte Anzeige", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  const vp = page.viewportSize()!;
  const t = (await hooks(page, (h) => h.nearestTree()))!;
  await page.evaluate(
    (t) =>
      (window.__dampf as Hooks).teleport(t[2]! + 0.5, t[3]! + 0.5, t[0]! - t[2]!, t[1]! - t[3]!),
    t,
  );
  await resume();
  const act = page.getByRole("button", { name: "Aktion" });
  await expect(act).toContainText("🪓");
  await expect(act).toContainText("Holz hacken");
  // großer runder Knopf rechts unten, kleine runde Knöpfe im Rad um ihn
  const main = (await act.boundingBox())!;
  expect(Math.abs(main.width - main.height)).toBeLessThan(2);
  expect(main.width).toBeGreaterThan(70);
  for (const name of ["Essen", "Bauen"]) {
    const b = (await page.getByRole("button", { name }).boundingBox())!;
    expect(Math.abs(b.width - b.height)).toBeLessThan(2);
    expect(b.width).toBeLessThan(60);
    expect(b.x).toBeGreaterThanOrEqual(vp.width - 230 - 14);
    expect(b.y).toBeGreaterThanOrEqual(vp.height - 230 - 14);
  }
  // kompakte Anzeige oben links
  const hud = (await page.locator(".wl-hud").boundingBox())!;
  expect(hud.height).toBeLessThanOrEqual(110);
  // kurz auf den Joystick tippen = Aktion (hacken)
  const stick = (await page.getByRole("slider", { name: "Laufen" }).boundingBox())!;
  const cx = stick.x + stick.width / 2;
  const cy = stick.y + stick.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const stumps0 = (await state(page)).stumps;
  for (let i = 0; i < 4; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: cx, y: cy }],
    });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(120);
  }
  await expect.poll(async () => (await state(page)).stumps).toBe(stumps0 + 1);
  // Ziehen hackt nicht
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: cx, y: cy }],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: cx + 30, y: cy }],
  });
  await page.waitForTimeout(300);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  expect((await state(page)).stumps).toBe(stumps0 + 1);
  // ☰ öffnet das Menü
  await expect(page.getByRole("button", { name: "Menü" })).toContainText("☰");
  await tap("Menü");
  await expect(page.getByRole("button", { name: "Weiterspielen" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-78: am Computer bleibt die Bedienung wie bisher", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const { errors } = await startGame(page);
  await expect(page.locator(".wl-layer.wl-mobile")).toHaveCount(0);
  await expect(page.locator('[data-b="build"] .t')).toBeVisible();
  await expect(page.locator('[data-b="build"] .e')).toBeHidden();
  const b = (await page.getByRole("button", { name: "Aktion" }).boundingBox())!;
  expect(b.width).toBeGreaterThan(b.height * 1.5);
  expect(errors).toEqual([]);
});

test("WL-AK-82: Handy – kein Vergrößern", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  const { errors, tap } = await startGame(page);
  const meta = await page.locator('meta[name="viewport"]').getAttribute("content");
  expect(meta).toContain("maximum-scale=1");
  for (const sel of ['[data-b="build"]', '[data-b="eat"]', '[data-b="act"]', ".wl-stick"])
    expect(await page.locator(sel).evaluate((el) => getComputedStyle(el).touchAction)).toBe("none");
  await tap("Bauen");
  expect(
    await page.locator('[data-b="tent"]').evaluate((el) => getComputedStyle(el).touchAction),
  ).toBe("none");
  await tap("✕");
  // schnell mehrfach tippen: auf Rad-Knöpfe und auf die Spielfläche
  const vp = page.viewportSize()!;
  for (let i = 0; i < 4; i++) {
    await page.touchscreen.tap(vp.width / 2, vp.height / 2);
    await page.touchscreen.tap(vp.width - 50, vp.height - 50);
  }
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1);
  expect(errors).toEqual([]);
});

test("WL-AK-83: Bau-Vorschau mit Rahmen, auch im Schnee", async ({ page }) => {
  test.setTimeout(120_000);
  // feste Insel: dort gibt es sicher einen Bauplatz in der Nähe
  const { errors, tap, resume } = await startGame(page, "2026-12-05", 4242);
  const [sx, sy, fx, fy] = (await hooks(page, (h) => h.buildSpot()))!;
  await page.evaluate(
    ([sx, sy, fx, fy]) => (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, fx, fy),
    [sx, sy, fx, fy],
  );
  await resume();
  expect((await state(page)).ghost).toBeNull();
  await tap("Bauen");
  await expect.poll(async () => (await state(page)).ghost).toBe("ok");
  // vor Wasser: geht nicht
  // lakeSpot: [Ufer x, y, See x, y] – Blick aufs Wasser
  const [rx, ry, lx, ly] = (await hooks(page, (h) => h.lakeSpot()))!;
  await page.evaluate(
    ([x, y, lx, ly]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, lx! - x!, ly! - y!),
    [rx, ry, lx, ly],
  );
  await expect.poll(async () => (await state(page)).ghost).toBe("bad");
  await tap("✕");
  await expect.poll(async () => (await state(page)).ghost).toBeNull();
  expect(errors).toEqual([]);
});

test("WL-AK-84: Handy – Statusring um den Joystick", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  const { errors } = await startGame(page);
  await hooks(page, (h) => h.setNeeds({ hunger: 50, rest: 20, fitness: 100 }));
  await expect.poll(async () => (await state(page)).rings.hunger?.fill).toBe(0.5);
  const r = (await state(page)).rings;
  expect(r.rest).toEqual({ fill: 0.2, low: true });
  expect(r.fitness).toEqual({ fill: 1, low: false });
  expect(r.warmth).toBeNull();
  const svg = page.locator(".wl-rings");
  await expect(svg).toBeVisible();
  // fünfteilig (WL-AK-102): Hunger, Durst, Müdigkeit, Fitness, Wärme (nur abends)
  await expect
    .poll(async () => {
      const shown = Object.values((await state(page)).rings).filter(Boolean).length;
      return (await svg.locator("path.fg").count()) === shown && shown >= 4;
    })
    .toBe(true);
  await expect(svg.locator("path.low")).toHaveCount(1);
  for (const e of ["🍗", "💧", "😴", "💪"]) await expect(svg).toContainText(e);
  expect(r.thirst!.fill).toBeGreaterThan(0.9);
  // Leisten oben links weg, Anzeige flach
  await expect(page.locator('.wl-bar[data-n="hunger"]')).toBeHidden();
  expect((await page.locator(".wl-hud").boundingBox())!.height).toBeLessThanOrEqual(50);
  // nachts kommt das Wärme-Viertel dazu
  await hooks(page, (h) => h.setTime(600 * 2 + 450));
  await expect.poll(async () => (await state(page)).rings.warmth).not.toBeNull();
  await expect
    .poll(async () => {
      const shown = Object.values((await state(page)).rings).filter(Boolean).length;
      return (await svg.locator("path.fg").count()) === shown && shown >= 4;
    })
    .toBe(true);
  expect(errors).toEqual([]);
});

test("WL-AK-84: am Computer Leisten statt Ring", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const { errors } = await startGame(page);
  await expect(page.locator(".wl-rings")).toBeHidden();
  await expect(page.locator('.wl-bar[data-n="hunger"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-85: Schnee nehmen und Schneeball werfen", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page, "2026-12-05");
  const spot = (await hooks(page, (h) => h.snowSpot()))!;
  expect(spot).not.toBeNull();
  await page.evaluate(
    ([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, 1, 0),
    spot,
  );
  await resume();
  await expect(page.getByRole("button", { name: "Aktion" })).toContainText("Schnee nehmen");
  await tap("Aktion");
  await expect(page.locator('[data-h="snowballs"]')).toHaveText("❄️ 1");
  await tap("❄️ Werfen");
  await expect.poll(async () => (await state(page)).me.snowballs).toBe(0);
  await expect(page.locator('[data-h="snowballs"]')).toBeHidden();
  expect(errors).toEqual([]);
});

test("WL-AK-79: Notfall-Ausrüstung – Karte nach der Landung, Taschenlampe", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page, "", 0, "", "&ausruestung");
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await tap("Los geht's");
  await page.evaluate(() => (window.__dampf as Hooks).finishLanding());
  await expect(page.getByRole("heading", { name: /Notfall-Ausrüstung/ })).toBeVisible();
  for (const t of ["Axt", "Taschenlampe", "Solarpanel"])
    await expect(page.getByText(t).first()).toBeVisible();
  await tap("Los geht's");
  await expect(page.getByRole("heading", { name: /Notfall-Ausrüstung/ })).toBeHidden();
  expect((await state(page)).me.kitSeen).toBe(true);
  // im Menü wieder abrufbar
  await tap("Menü");
  await tap("🎒 Ausrüstung");
  await expect(page.getByRole("heading", { name: /Notfall-Ausrüstung/ })).toBeVisible();
  await tap("Los geht's");
  await tap("Weiterspielen");
  // Taschenlampe nachts an: Kegel und Akku sinkt
  await hooks(page, (h) => h.setTime(600 * 2 + 430));
  await tap("🔦 Lampe");
  await expect.poll(async () => (await state(page)).me.flashOn).toBe(true);
  await expect.poll(async () => (await state(page)).flashCones).toBe(1);
  await expect
    .poll(async () => (await state(page)).me.battery, { timeout: 10_000 })
    .toBeLessThan(100);
  await expect(page.locator('[data-h="battery"]')).toContainText("🔦");
  await tap("🔦 Lampe");
  await expect.poll(async () => (await state(page)).me.flashOn).toBe(false);
  expect(errors).toEqual([]);
});

test("WL-AK-86: Handlaterne aus Glühwürmchen", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  await hooks(page, (h) => h.setTime(600 * 2 + 450));
  await hooks(page, (h) => h.give({ fireflies: 5 }));
  await resume();
  await tap("Bauen");
  await tap(/Handlaterne/);
  await expect.poll(async () => (await state(page)).me.handLantern).toBe(true);
  await expect(page.locator('[data-h="hand"]')).toBeVisible();
  expect((await state(page)).me.fireflies).toBe(0);
  expect(errors).toEqual([]);
});

test("WL-AK-88: Handy – Rad wird beim Laufen kleiner", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  const { errors } = await startGame(page);
  const [sx, sy] = (await hooks(page, (h) => h.buildSpot()))!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), [sx, sy]);
  const eat = page.getByRole("button", { name: "Essen" });
  await page.waitForTimeout(400);
  const still = (await eat.boundingBox())!;
  const stick = (await page.getByRole("slider", { name: "Laufen" }).boundingBox())!;
  const cx = stick.x + stick.width / 2;
  const cy = stick.y + stick.height / 2;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: cx, y: cy }],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: cx + 40, y: cy }],
  });
  await expect(page.locator(".wl-layer.wl-walking")).toHaveCount(1);
  await page.waitForTimeout(400);
  const walking = (await eat.boundingBox())!;
  expect(walking.width).toBeLessThan(still.width * 0.85);
  const main = (await page.getByRole("button", { name: "Aktion" }).boundingBox())!;
  const dist = (b: { x: number; y: number; width: number; height: number }) =>
    Math.hypot(
      b.x + b.width / 2 - (main.x + main.width / 2),
      b.y + b.height / 2 - (main.y + main.height / 2),
    );
  expect(dist(walking)).toBeLessThan(dist(still));
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.locator(".wl-layer.wl-walking")).toHaveCount(0);
  await page.waitForTimeout(400);
  expect((await eat.boundingBox())!.width).toBeCloseTo(still.width, 0);
  expect(errors).toEqual([]);
});

test("WL-AK-89: Handy – Vorräte im 🎒 Beutel", async ({ page }) => {
  const { errors, tap } = await startGame(page);
  const bag = page.getByRole("button", { name: "🎒 Vorräte" });
  const wood = page.locator('[data-h="wood"]');
  if (!isMobile(page)) {
    await expect(bag).toBeHidden();
    await expect(wood).toBeVisible();
    expect(errors).toEqual([]);
    return;
  }
  await expect(bag).toBeVisible();
  await expect(wood).toBeHidden();
  await expect(page.locator('[data-h="battery"]')).toBeVisible();
  await tap("🎒 Vorräte");
  await expect(wood).toBeVisible();
  await expect(bag).toHaveAttribute("aria-expanded", "true");
  await tap("🎒 Vorräte");
  await expect(wood).toBeHidden();
  expect(errors).toEqual([]);
});

test("WL-AK-80: Burgruine mit Schatztruhe und Steinkreis", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  const c = (await hooks(page, (h) => h.castleSpot()))!;
  expect(c).not.toBeNull();
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), c);
  await expect(page.getByText(/Eine alte Burgruine!/)).toBeVisible();
  await resume();
  await tap("📦 Truhe");
  await expect(page.getByRole("heading", { name: /Schatztruhe in der Burgruine/ })).toBeVisible();
  await expect(page.getByText("🚀 Feuerwerk (5)")).toBeVisible();
  await tap("Fertig");
  const sc = (await hooks(page, (h) => h.stoneSpot()))!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), sc);
  await expect(page.getByText(/uralter Steinkreis/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-90: Handy – Tippen trifft auch direkt nach dem Laufen, genau einmal", async ({
  page,
}) => {
  test.skip(!isMobile(page), "nur Mobile");
  test.setTimeout(120_000);
  const { errors, tap } = await startGame(page);
  const [sx0, sy0] = (await hooks(page, (h) => h.buildSpot()))!;
  await page.evaluate(
    ([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5),
    [sx0, sy0],
  );
  const cdp = await page.context().newCDPSession(page);
  const stick = (await page.getByRole("slider", { name: "Laufen" }).boundingBox())!;
  const sx = stick.x + stick.width / 2;
  const sy = stick.y + stick.height / 2;
  for (let i = 0; i < 6; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: sx, y: sy, id: 1 }],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: sx + 30, y: sy, id: 1 }],
    });
    await page.waitForTimeout(400);
    const bb = (await page.getByRole("button", { name: "Bauen" }).boundingBox())!;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(260);
    const p = { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2, id: 2 };
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [p] });
    await page.waitForTimeout(120);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => (await state(page)).building, { timeout: 2000 }).toBe(true);
    await tap("✕");
    await expect.poll(async () => (await state(page)).building).toBe(false);
  }
  // ein Tipp löst genau einmal aus: die Essens-Leiste geht auf und bleibt offen
  await hooks(page, (h) => h.give({ berries: 2, apples: 2 }));
  await tap("Essen");
  await expect(page.locator(".wl-eatbar")).toBeVisible();
  await page.waitForTimeout(500);
  await expect(page.locator(".wl-eatbar")).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-90: Handy – Startbildschirm liegt über den Rad-Knöpfen", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  test.setTimeout(120_000);
  // Rad-Knöpfe, die an ihrer Mitte zu treffen sind (ein Fenster darüber verdeckt sie)
  const onTop = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLButtonElement>(".wl-actions button, .wl-bottom button")]
        .filter((b) => {
          const r = b.getBoundingClientRect();
          if (!r.width || !r.height) return false;
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !!hit && b.contains(hit);
        })
        .map((b) => b.dataset.b ?? b.textContent),
    );
  // Startbildschirm
  const errors0 = trackErrors(page);
  await open(page);
  await expect(page.getByRole("button", { name: "Los geht's" })).toBeVisible();
  expect(await onTop()).toEqual([]);
  expect(errors0).toEqual([]);
});

test("WL-AK-90: Handy – Karte liegt über den Rad-Knöpfen", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  test.setTimeout(120_000);
  const onTop = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLButtonElement>(".wl-actions button, .wl-bottom button")]
        .filter((b) => {
          const r = b.getBoundingClientRect();
          if (!r.width || !r.height) return false;
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !!hit && b.contains(hit);
        })
        .map((b) => b.dataset.b ?? b.textContent),
    );
  const { errors, tap, resume } = await startGame(page, "2026-12-05");
  const [cx, cy] = (await state(page)).plane.cells[0]!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! - 1.5, y! + 0.5), [cx, cy]);
  await expect.poll(async () => (await state(page)).me.radio).toBe(true);
  await resume();
  await tap("🗺️ Karte");
  await expect(page.getByRole("list", { name: "Legende" })).toBeVisible();
  expect(await onTop()).toEqual([]);
  expect(errors).toEqual([]);
});

test("WL-AK-90: Handy – kein Knopf verdeckt einen anderen, auch beim Laufen", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  test.setTimeout(120_000);
  const { errors } = await startGame(page, "2026-12-05", 4242);
  const h = (await hooks(page, (h) => h.hutSpot()))!;
  await page.evaluate(([tx, ty, sx, sy]) => {
    const d = window.__dampf as Hooks;
    d.teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!);
    d.give({ rockets: 2, snowballs: 2, wood: 10, berries: 3 });
  }, h);
  const covered = () =>
    page.evaluate(() => {
      const bad: string[] = [];
      const btns = [...document.querySelectorAll<HTMLButtonElement>(".wl-layer button")].filter(
        (x) => x.offsetParent !== null && !x.closest(".wl-panel"),
      );
      for (const btn of btns) {
        const r = btn.getBoundingClientRect();
        for (const [fx, fy] of [
          [0.5, 0.5],
          [0.35, 0.35],
          [0.65, 0.35],
          [0.35, 0.65],
          [0.65, 0.65],
        ]) {
          const el = document.elementFromPoint(r.left + r.width * fx!, r.top + r.height * fy!);
          if (el?.closest("button") !== btn) bad.push(btn.getAttribute("aria-label") ?? "?");
        }
      }
      return [...new Set(bad)];
    });
  await page.waitForTimeout(600);
  expect(await covered()).toEqual([]);
  const st = (await page.getByRole("slider", { name: "Laufen" }).boundingBox())!;
  const cdp = await page.context().newCDPSession(page);
  const c = { x: st.x + st.width / 2, y: st.y + st.height / 2 };
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [c] });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: c.x + 40, y: c.y }],
  });
  await page.waitForTimeout(600);
  expect(await covered()).toEqual([]);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  expect(errors).toEqual([]);
});

test("WL-AK-91: Kokosnuss von der Palme schütteln", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page, "", 4242);
  const [tx, ty, sx, sy] = (await hooks(page, (h) => h.palmSpot()))!;
  await page.evaluate(
    ([tx, ty, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
    [tx, ty, sx, sy],
  );
  await resume();
  await expect(page.getByRole("button", { name: "Aktion" })).toContainText("Kokosnuss schütteln");
  await tap("Aktion");
  await expect(page.locator('[data-h="coconuts"]')).toHaveText("🥥 1");
  expect(errors).toEqual([]);
});

test("WL-AK-93: Leuchtturm – Wärter rufen, Korb am Seil, Lichtstrahl", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  await hooks(page, (h) => h.setTime(600 * 2 + 100));
  const spot = (await hooks(page, (h) => h.lighthouseSpot()))!;
  expect(spot).not.toBeNull();
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), spot);
  await expect(page.getByText(/Ein Leuchtturm!/)).toBeVisible();
  await resume();
  await hooks(page, (h) => h.give({ fish: 1 }));
  await tap("🗼 Rufen");
  await expect(page.getByRole("heading", { name: "🗼 Leuchtturm" })).toBeVisible();
  await expect(page.getByText(/^🗼 „/)).toBeVisible();
  await page.getByRole("button", { name: "🐟 in den Korb" }).click();
  await expect.poll(async () => (await state(page)).basket.at).not.toBeNull();
  await expect(page.getByText(/Der Korb ist oben/)).toBeVisible();
  await page.getByRole("button", { name: "Tschüss" }).click();
  await resume();
  const t = (await state(page)).total;
  await page.evaluate((t) => (window.__dampf as Hooks).setTime(t + 31), t);
  await expect(page.getByText(/Der Korb kommt runter: Danke für den Fisch!/)).toBeVisible();
  expect((await state(page)).basket.at).toBeNull();
  // nachts dreht sich der Lichtstrahl
  await hooks(page, (h) => h.setTime(600 * 3 + 500));
  await resume();
  await expect.poll(async () => (await state(page)).beam).toBe(true);
  expect(errors).toEqual([]);
});

test("WL-AK-94: Schlossgespenst – Sache aufheben und zurückgeben", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  await hooks(page, (h) => h.setTime(600 * 2 + 500));
  const [rx, ry, sx, sy] = (await hooks(page, (h) => h.relicSpot()))!;
  await page.evaluate(
    ([rx, ry, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, rx! - sx! || 1, ry! - sy!),
    [rx, ry, sx, sy],
  );
  await resume();
  await expect.poll(async () => (await state(page)).relics.glints).toBeGreaterThan(0);
  await expect(page.getByRole("button", { name: "Aktion" })).toContainText("Aufheben");
  await tap("Aktion");
  await expect(page.getByText(/Gehört das vielleicht jemandem in der Burgruine/)).toBeVisible();
  expect((await state(page)).relics.held).toBe(1);
  const c = (await hooks(page, (h) => h.castleSpot()))!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), c);
  await resume();
  await expect.poll(async () => (await state(page)).castleGhost).toBe(true);
  await tap("👻 Gespenst");
  await expect(page.getByRole("heading", { name: "👻 Schlossgespenst" })).toBeVisible();
  await page.getByRole("button", { name: "Zurückgeben" }).click();
  await expect(page.getByText(/vor langer Zeit war ich der Koch/)).toBeVisible();
  await expect(page.locator('[data-h="rockets"]')).toHaveText("🚀 1");
  expect((await state(page)).relics.back).toBe(1);
  expect(errors).toEqual([]);
});

test("WL-AK-95: Orte auf der Karte mit Legende", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  const [cx, cy] = (await state(page)).plane.cells[0]!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! - 1.5, y! + 0.5), [cx, cy]);
  await expect.poll(async () => (await state(page)).me.radio).toBe(true);
  await resume();
  const pois = (await state(page)).mapPois;
  expect(pois.map((o) => o.icon).sort()).toEqual(["✈", "🏠", "🏰", "🗼", "🪨"].sort());
  expect(pois.find((o) => o.icon === "🗼")!.seen).toBe(false);
  await tap("🗺️ Karte");
  const legend = page.getByRole("list", { name: "Legende" });
  for (const t of ["🏠 Hütte", "✈ Flugzeug", "🗼 Leuchtturm", "🏰 Burgruine", "🪨 Steinkreis"])
    await expect(legend.getByText(t)).toBeVisible();
  await expect(legend.getByText(/Hügelhöhle/)).toHaveCount(0);
  await expect(legend.getByText("🗼 Leuchtturm")).toHaveClass("new");
  await page.getByRole("button", { name: "Zurück" }).click();
  const spot = (await hooks(page, (h) => h.burrowSpot()))!;
  await page.evaluate(
    ([tx, ty, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
    spot,
  );
  await expect
    .poll(async () => (await state(page)).mapPois.some((o) => o.icon === "🍵"))
    .toBe(true);
  await resume();
  await tap("🗺️ Karte");
  await expect(legend.getByText("🍵 Hügelhöhle")).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-110: Inselkarte vom Leuchtturmwärter", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  expect((await state(page)).me.radio).toBe(false);
  await expect(page.getByRole("button", { name: "🗺️ Karte" })).toBeHidden();
  const spot = (await hooks(page, (h) => h.lighthouseSpot()))!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), spot);
  await expect.poll(async () => (await state(page)).me.islandMap).toBe(true);
  await expect(page.getByText(/Leuchtturmwärter schickt dir eine Inselkarte/)).toBeVisible();
  expect((await state(page)).me.radio).toBe(false);
  await resume();
  await tap("🗺️ Karte");
  await expect(
    page.getByRole("list", { name: "Spieler" }).getByText(/X \d+ · Y \d+/),
  ).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Legende" }).getByText("🗼 Leuchtturm"),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-97: Computer des Wichtels zeigt die Flugtafel", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  await expect(page.getByRole("button", { name: "💻 Computer" })).toBeHidden();
  const now = Date.now();
  const row = (min: number, status: string, city: string) => ({
    time: now + min * 60_000,
    code: "EW",
    airline: "Eurowings",
    flight: "EW 9542",
    city,
    type: "A320",
    typeName: "Airbus A320",
    status,
  });
  await page.evaluate((r) => (window.__dampf as Hooks).board(r), {
    live: true,
    at: now,
    arrivals: [row(-2, "gelandet", "Palma"), row(6, "im Anflug", "London")],
    departures: [row(3, "rollt zur Bahn", "Berlin")],
    source: "test",
  });
  const spot = (await hooks(page, (h) => h.burrowSpot()))!;
  await page.evaluate(
    ([tx, ty, sx, sy]) =>
      (window.__dampf as Hooks).teleport(sx! + 0.5, sy! + 0.5, tx! - sx!, ty! - sy!),
    spot,
  );
  await resume();
  await expect.poll(async () => (await state(page)).desk).toBe(true);
  await tap("💻 Computer");
  const board = page.getByRole("dialog", { name: "Flugtafel Düsseldorf" });
  await expect(board).toBeVisible();
  await expect(board.getByText("🛬 Ankünfte")).toBeVisible();
  await expect(board.getByText("🛫 Abflüge")).toBeVisible();
  const arr = board.locator('[data-side="arr"] tbody tr');
  await expect(arr).toHaveCount(2);
  await expect(arr.first().locator(".wl-badge")).toHaveText("EW");
  await expect(arr.first().locator(".f")).toHaveAttribute("aria-label", "EW 9542");
  await expect(arr.first().locator(".c")).toHaveAttribute("aria-label", "Palma");
  await expect(arr.first().locator(".p")).toHaveText("Airbus A320");
  await expect(arr.first().locator(".s")).toHaveText("gelandet");
  await expect(board.locator('[data-side="dep"] tbody tr .s')).toHaveText("rollt zur Bahn");
  const box = (await board.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
  expect(box.height).toBeGreaterThanOrEqual(vp.height - 1);
  await page.evaluate(() => (window.__dampf as Hooks).board(null));
  await expect(board.getByText("📡 Keine Verbindung zum Flughafen")).toBeVisible();
  await board.getByRole("button", { name: "✕ Schließen" }).click();
  await expect(board).toBeHidden();
  expect((await state(page)).boardOpen).toBe(false);
  const [cx, cy] = (await state(page)).plane.cells[0]!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! - 1.5, y! + 0.5), [cx, cy]);
  await resume();
  await expect(page.getByRole("button", { name: "💻 Computer" })).toBeHidden();
  expect(errors).toEqual([]);
});

test("WL-AK-99: Ebenezer murmelt Humbug und will seine Ruhe", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page, "2026-12-05");
  const near = async () => {
    const spot = (await hooks(page, (h) => h.ebenezerSpot()))!;
    expect(spot).not.toBeNull();
    await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), spot);
  };
  await near();
  await resume();
  await expect.poll(async () => (await state(page)).ebenezer).not.toBeNull();
  await expect
    .poll(async () => (await state(page)).ebMumble, { timeout: 15_000 })
    .toMatch(/^(Humbug!|Bah!|Pah!)$/);
  const start = (await state(page)).ebenezer!;
  await near();
  await tap("🎩 Reden");
  const dialog = page.getByRole("heading", { name: "🎩 Ebenezer" });
  await expect(dialog).toBeVisible();
  await expect(page.locator(".wl-panel [data-c=text]")).toHaveText(/^🎩 „.+“$/);
  await page.getByRole("button", { name: "Nochmal fragen" }).click();
  await expect(dialog).toBeVisible();
  await page.getByRole("button", { name: "Nochmal fragen" }).click();
  await expect(page.getByText(/Jetzt reicht's! Ich will meine Ruhe!/)).toBeVisible();
  await expect(dialog).toBeHidden();
  await expect
    .poll(async () => {
      const e = (await state(page)).ebenezer!;
      return Math.hypot(e.x - start.x, e.y - start.y);
    })
    .toBeGreaterThan(4);
  expect(errors).toEqual([]);
});

test("WL-AK-99: ohne Weihnachtszeit kein Ebenezer", async ({ page }) => {
  const { errors } = await startGame(page);
  expect((await state(page)).ebenezer).toBeNull();
  expect(await hooks(page, (h) => h.ebenezerSpot())).toBeNull();
  await expect(page.getByRole("button", { name: "🎩 Reden" })).toBeHidden();
  expect(errors).toEqual([]);
});

test("WL-AK-100: zu teure Sachen in der Bau-Leiste sind blasser", async ({ page }) => {
  const { errors, tap } = await startGame(page);
  await hooks(page, (h) => h.give({ wood: 5, fireflies: 0 }));
  await tap("Bauen");
  const tent = page.locator('.wl-buildbar [data-b="tent"]');
  const fire = page.locator('.wl-buildbar [data-b="fire"]');
  const opacity = (l: typeof tent) => l.evaluate((el) => Number(getComputedStyle(el).opacity));
  await expect.poll(() => opacity(tent)).toBeLessThan(0.6);
  expect(await opacity(fire)).toBeGreaterThan(0.9);
  await tap("Zelt (8 Holz)");
  await expect(page.getByText("Dafür brauchst du noch 3 Holz.")).toBeVisible();
  // genug Holz: wieder kräftig, ohne die Leiste zu schließen
  await hooks(page, (h) => h.give({ wood: 10 }));
  await expect.poll(() => opacity(tent)).toBeGreaterThan(0.9);
  await expect(tent).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-101: Nährwert in der Essen-Leiste, sortiert", async ({ page }) => {
  const { errors, tap } = await startGame(page);
  await hooks(page, (h) => {
    h.give({ mushrooms: 1, apples: 1, cans: 1, berries: 0 });
    h.setNeeds({ hunger: 30 });
  });
  await tap("Essen");
  const bar = page.getByRole("group", { name: "Was möchtest du essen?" });
  await expect(bar).toBeVisible();
  const texts = await bar.locator("[data-food]:not([data-food=x])").allInnerTexts();
  expect(texts.map((t) => t.match(/\+\d+ %/)?.[0])).toEqual(["+8 %", "+20 %", "+35 %"]);
  await tap(/^Apfel essen/);
  await expect(page.getByText(/\+20 % Hunger/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-102: Trinkflasche am See füllen, am Meer nur Salzwasser", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  await expect(page.locator('[data-h="flask"]')).toHaveText("🥤 5/5");
  // trinken: Schluck aus der Essen-Leiste
  await hooks(page, (h) => {
    h.give({ flask: 2, berries: 0 });
    h.setNeeds({ thirst: 40 });
  });
  await tap("Essen");
  await expect.poll(async () => (await state(page)).me.flask).toBe(1);
  expect((await state(page)).me.needs.thirst).toBeGreaterThan(60);
  // am See/Fluss füllen
  const go = async (kind: "fresh" | "sea") => {
    const spot = (await page.evaluate((k) => (window.__dampf as Hooks).waterSpot(k), kind))!;
    expect(spot).not.toBeNull();
    await page.evaluate(
      ([x, y, fx, fy]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, fx, fy),
      spot,
    );
    await resume();
    await expect.poll(async () => (await state(page)).action).toBe("fill");
  };
  await go("fresh");
  await expect(page.getByRole("button", { name: "Aktion" })).toHaveText(/Flasche füllen/);
  await tap("Aktion");
  await expect(page.locator('[data-h="flask"]')).toHaveText("🥤 5/5");
  await expect(page.getByText("Frisches Wasser! 🥤 5/5")).toBeVisible();
  await hooks(page, (h) => h.give({ flask: 1 }));
  await go("sea");
  await tap("Aktion");
  await expect(page.getByText(/Das ist Salzwasser!/)).toBeVisible();
  expect((await state(page)).me.flask).toBe(1);
  expect(errors).toEqual([]);
});

test("WL-AK-103: Hängematte zwischen zwei Bäumen aufhängen und schlafen", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  const spot = (await hooks(page, (h) => h.hammockSpot()))!;
  expect(spot).not.toBeNull();
  await page.evaluate(
    ([x, y, fx, fy]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, fx, fy),
    spot,
  );
  await resume();
  await expect.poll(async () => (await state(page)).action).toBe("hang");
  await expect(page.getByRole("button", { name: "Aktion" })).toHaveText(/Hängematte aufhängen/);
  await tap("Aktion");
  await expect
    .poll(async () => (await state(page)).me.hammock)
    .toEqual({
      x: spot[0],
      y: spot[1],
      a: expect.any(Number),
      b: expect.any(Number),
    });
  await expect.poll(async () => (await state(page)).action).toBe("hammock");
  await expect(page.getByRole("button", { name: "🪢 Abnehmen" })).toBeVisible();
  // müde, sonst wacht die Figur gleich wieder auf
  await hooks(page, (h) => h.setNeeds({ rest: 30 }));
  await expect(page.getByRole("button", { name: "Aktion" })).toHaveText(
    /In der Hängematte schlafen/,
  );
  await tap("Aktion");
  await expect.poll(async () => (await state(page)).me.sleeping).toBe(true);
  expect(errors).toEqual([]);
});

test("WL-AK-109: In der Hängematte liegen und wieder herauskommen", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  const spot = (await hooks(page, (h) => h.hammockSpot()))!;
  await page.evaluate(
    ([x, y, fx, fy]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, fx, fy),
    spot,
  );
  await resume();
  await expect.poll(async () => (await state(page)).action).toBe("hang");
  await tap("Aktion");
  await expect.poll(async () => (await state(page)).action).toBe("hammock");
  // direkt neben der Hängematte, nicht schräg
  const s0 = await state(page);
  const [ex, ey] = [Math.floor(s0.me.x), Math.floor(s0.me.y)];
  expect(Math.abs(ex - spot[0]) + Math.abs(ey - spot[1])).toBe(1);
  await hooks(page, (h) => h.setNeeds({ rest: 30 }));
  await tap("Aktion");
  await expect.poll(async () => (await state(page)).me.inHammock).toBe(true);
  // weg von der Hängematte laufen (Kachel-Richtung → Bildschirm-Richtung); steht vorne ein
  // Baum, die anderen Richtungen probieren – irgendwo muss es weitergehen
  const [tx, ty] = [ex - spot[0], ey - spot[1]];
  const dirs = [
    [tx, ty],
    [ty, tx],
    [-ty, -tx],
    [-tx, -ty],
  ];
  const mobile = isMobile(page);
  const cdp = mobile ? await page.context().newCDPSession(page) : null;
  const stick = page.getByRole("slider", { name: "Laufen" });
  if (!mobile) {
    await expect(page.getByRole("button", { name: "Aktion" })).toHaveText(/Aufstehen/);
    await tap("Aktion");
    await expect.poll(async () => (await state(page)).me.sleeping).toBe(false);
  }
  let far = 0;
  for (const [dx, dy] of dirs) {
    const [sx, sy] = [(dx! - dy!) / Math.SQRT2, (dx! + dy!) / Math.SQRT2];
    if (cdp) {
      // Joystick weckt (beim ersten Mal) und läuft
      const b = (await stick.boundingBox())!;
      const [cx, cy] = [b.x + b.width / 2, b.y + b.height / 2];
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: cx, y: cy }],
      });
      for (let i = 1; i <= 5; i++)
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: cx + sx * i * 8, y: cy + sy * i * 8 }],
        });
      await page.waitForTimeout(1500);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      const keys = [
        ...(sx > 0.3 ? ["ArrowRight"] : sx < -0.3 ? ["ArrowLeft"] : []),
        ...(sy > 0.3 ? ["ArrowDown"] : sy < -0.3 ? ["ArrowUp"] : []),
      ];
      for (const k of keys) await page.keyboard.down(k);
      await page.waitForTimeout(1500);
      for (const k of keys) await page.keyboard.up(k);
    }
    const q = (await state(page)).me;
    far = Math.hypot(q.x - (ex + 0.5), q.y - (ey + 0.5));
    if (far >= 1.5) break;
  }
  expect(far).toBeGreaterThanOrEqual(1.5);
  const s1 = await state(page);
  expect(s1.me.sleeping).toBe(false);
  expect(s1.me.inHammock).toBe(false);
  expect(errors).toEqual([]);
});

test("WL-AK-105: Handy – kein seitliches Scrollen in Fenstern", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  // offene Welten mit langen Namen vom (gestellten) Raum-Server
  await page.route("https://relay.test/rooms", (r) =>
    r.fulfill({
      contentType: "application/json",
      body: JSON.stringify(
        [1, 2, 3].map((k) => ({
          code: `ABC${k}`,
          host: "Maximilianaa",
          players: ["Maximilianaa", "Bartholomäus", "Konstantinee", "Wilhelminaaa"],
          count: 4,
          max: 6,
        })),
      ),
    }),
  );
  const tooWide = () =>
    page.evaluate(() => {
      const els = [document.documentElement, ...document.querySelectorAll(".wl-panel")];
      return els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className);
    });
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 700 });
    await open(page, "wss://relay.test");
    await expect(page.getByText("Maximilianaas Welt").first()).toBeVisible();
    expect(await tooWide()).toEqual([]);
  }
  await page.getByRole("button", { name: "Tierbuch" }).tap();
  await expect(page.locator(".wl-count")).toBeVisible();
  expect(await tooWide()).toEqual([]);
  expect(errors.filter((e) => !/relay\.test|WebSocket/.test(e))).toEqual([]);
});

test("WL-AK-108: Figur gestalten im Editor", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  const tap = (name: string | RegExp) =>
    isMobile(page)
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await tap("👕 Figur gestalten");
  await expect(page.getByRole("heading", { name: "👕 Figur gestalten" })).toBeVisible();
  for (const t of ["Kopf", "Kleidung", "Extras"])
    await expect(page.getByRole("tab", { name: t })).toBeVisible();
  const preview = page.locator('[data-e="preview"]');
  const look = async () => JSON.parse((await preview.getAttribute("data-look"))!);
  await tap("Frisur: Afro");
  await tap("Haarfarbe: Blau");
  expect(await look()).toMatchObject({ hair: "afro", hairColor: "blau" });
  await page.getByRole("tab", { name: "Extras" }).click();
  await expect(page.getByRole("button", { name: /Brille: Sonnenbrille/ })).toBeDisabled();
  await expect(page.getByRole("button", { name: /Sonnenbrille/ })).toContainText("🔒");
  await tap("Kopf: Basecap");
  // drehen
  await tap("Figur drehen");
  await expect(preview).toHaveAttribute("data-dir", "hinten");
  // Zufall ändert die Vorschau (mehrmals würfeln, falls es zufällig gleich bleibt)
  const before = JSON.stringify(await look());
  for (let k = 0; k < 5 && JSON.stringify(await look()) === before; k++) await tap("🎲 Zufall");
  expect(JSON.stringify(await look())).not.toBe(before);
  await page.getByRole("tab", { name: "Kopf" }).click();
  await tap("Frisur: Afro");
  await tap("Fertig");
  await expect(page.getByRole("heading", { name: "Die Gestrandeten" })).toBeVisible();
  await tap("Los geht's");
  await landed(page);
  const me = async () => (await state(page)).me as unknown as { look: { hair: string } };
  expect((await me()).look.hair).toBe("afro");
  // im Spiel über das Menü ändern, ohne die Welt zu verlassen
  await tap("Menü");
  await tap("👕 Figur gestalten");
  await tap("Frisur: Iro");
  await tap("Fertig");
  await expect.poll(async () => (await state(page)).screen).toBe("play");
  expect((await me()).look.hair).toBe("iro");
  // Neuladen behält das Aussehen
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  await tap("Weiterspielen");
  await expect.poll(async () => (await me()).look.hair).toBe("iro");
  await expectNoErrors(errors);
});

test("WL-AK-112: Welt-Einstellungen – Ebenezer an und aus", async ({ page }) => {
  test.setTimeout(180_000);
  const errors = trackErrors(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  const sw = page.getByRole("switch", { name: "🎩 Ebenezer" });
  // Weihnachtszeit: Vorauswahl an → ausschalten
  await open(page, "", 0, "2026-12-05", "&einstellungen");
  await tap("Los geht's");
  await expect(page.getByRole("heading", { name: "🌍 Neue Welt" })).toBeVisible();
  const box = (await page.locator(".wl-newworld").boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
  expect(box.height).toBeGreaterThanOrEqual(vp.height * 0.8);
  if (mobile)
    expect(
      await page.evaluate(() => {
        const el = document.querySelector(".wl-newworld")!;
        return (
          el.scrollWidth <= el.clientWidth &&
          document.documentElement.scrollWidth <= document.documentElement.clientWidth
        );
      }),
    ).toBe(true);
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await (mobile ? sw.tap() : sw.click());
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await tap("Los geht's");
  await landed(page);
  expect(
    ((await state(page)) as unknown as { me: { settings: unknown } }).me.settings,
  ).toMatchObject({
    ebenezer: false,
  });
  expect(await hooks(page, (h) => h.ebenezerSpot())).toBeNull();
  await expect(page.getByRole("button", { name: "🎩 Reden" })).toBeHidden();
  // Sommer: Weiterspielen zeigt das Fenster nicht; „Neue Welt“ → „Zurück“ → Startbildschirm
  await open(page, "", 0, "2026-07-01", "&einstellungen");
  await expect(page.getByRole("button", { name: "Weiterspielen" })).toBeVisible();
  await tap("Neue Welt");
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await tap("Zurück");
  await expect(page.getByRole("button", { name: "Weiterspielen" })).toBeVisible();
  await tap("Neue Welt");
  await (mobile ? sw.tap() : sw.click());
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await tap("Los geht's");
  await landed(page);
  await expect.poll(async () => await hooks(page, (h) => h.ebenezerSpot())).not.toBeNull();
  expect(errors).toEqual([]);
});

test("WL-AK-113: Einstellung – Hügelhöhle von Anfang an auf der Karte", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await open(page, "", 0, "", "&einstellungen");
  await tap("Los geht's");
  const sw = page.getByRole("switch", { name: "🍵 Hügelhöhle auf der Karte" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await (mobile ? sw.tap() : sw.click());
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await tap("Los geht's");
  await landed(page);
  const [cx, cy] = (await state(page)).plane.cells[0]!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! - 1.5, y! + 0.5), [cx, cy]);
  await expect.poll(async () => (await state(page)).me.radio).toBe(true);
  if ((await state(page)).screen === "paused") await tap("Weiterspielen");
  const pois = (await state(page)).mapPois;
  expect(pois.find((o) => o.icon === "🍵")).toEqual({ icon: "🍵", seen: false });
  await tap("🗺️ Karte");
  const legend = page.getByRole("list", { name: "Legende" });
  await expect(legend.getByText("🍵 Hügelhöhle")).toBeVisible();
  await expect(legend.getByText("🍵 Hügelhöhle")).toHaveClass("new");
  expect(errors).toEqual([]);
});

test("WL-AK-114: Hardcore – verhungern beendet das Spiel", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await open(page, "", 0, "", "&einstellungen");
  await tap("Los geht's");
  const sw = page.getByRole("switch", { name: "💀 Überleben (Hardcore)" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await (mobile ? sw.tap() : sw.click());
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await tap("Los geht's");
  await landed(page);
  const doom = page.locator(".wl-doom");
  await expect(doom).toHaveText("💀 Hardcore");
  await hooks(page, (h) => h.setNeeds({ hunger: 0 }));
  await expect(doom).toHaveText(/💀 noch \d+ s/);
  const me = async () =>
    ((await state(page)) as unknown as { me: { doom: { cause: string } | null } }).me;
  expect((await me()).doom?.cause).toBe("hunger");
  await hooks(page, (h) => h.setDoomLeft(0.5));
  await expect(page.getByRole("heading", { name: "💀 Spiel vorbei" })).toBeVisible();
  await expect(page.getByText("Du bist verhungert.")).toBeVisible();
  await expect(page.getByText(/auf der Insel überlebt/)).toBeVisible();
  await tap("Hauptmenü");
  await expect(page.getByRole("button", { name: "Los geht's" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Weiterspielen" })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("WL-AK-115: Weihnachtsmann fliegt über die Insel", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  type Santa = { x: number; y: number; route: unknown } | null;
  const santa = async () => ((await state(page)) as unknown as { santa: Santa }).santa;
  await open(page, "", 0, "2026-12-20");
  await tap("Los geht's");
  await landed(page);
  const a = (await santa())!;
  expect(a).not.toBeNull();
  expect(a.route).toBeTruthy();
  await expect
    .poll(async () => {
      const b = (await santa())!;
      return Math.hypot(b.x - a.x, b.y - a.y);
    })
    .toBeGreaterThan(0.5);
  const [cx, cy] = (await state(page)).plane.cells[0]!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! - 1.5, y! + 0.5), [cx, cy]);
  await expect.poll(async () => (await state(page)).me.radio).toBe(true);
  if ((await state(page)).screen === "paused") await tap("Weiterspielen");
  await tap("🗺️ Karte");
  const legend = page.getByRole("list", { name: "Legende" });
  await expect(legend.getByText("🛷 Weihnachtsmann")).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-115: kein Weihnachtsmann am 26.12.", async ({ page }) => {
  test.setTimeout(120_000);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  const santa = async () => ((await state(page)) as unknown as { santa: unknown }).santa;
  await open(page, "", 0, "2026-12-26");
  await tap("Los geht's");
  await landed(page);
  expect(await santa()).toBeNull();
});

test("WL-AK-115: Weihnachtsmann ausgeschaltet", async ({ page }) => {
  test.setTimeout(120_000);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  const santa = async () => ((await state(page)) as unknown as { santa: unknown }).santa;
  await open(page, "", 0, "2026-12-20", "&einstellungen");
  await tap("Los geht's");
  const sw = page.getByRole("switch", { name: "🎅 Weihnachtsmann" });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await (mobile ? sw.tap() : sw.click());
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await tap("Los geht's");
  await landed(page);
  expect(await santa()).toBeNull();
});

test("WL-AK-116: Einstellung – Karte von Anfang an", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await open(page, "", 0, "", "&einstellungen");
  await tap("Los geht's");
  const sw = page.getByRole("switch", { name: "🗺️ Karte von Anfang an" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await (mobile ? sw.tap() : sw.click());
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await tap("Los geht's");
  await landed(page);
  expect((await state(page)).me.radio).toBe(false);
  await tap("🗺️ Karte");
  await expect(page.getByRole("heading", { name: "🗺️ Karte" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Legende" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-117: Geschenk vom Schlitten", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await open(page, "", 0, "2026-12-20");
  await tap("Los geht's");
  await landed(page);
  const next = (await hooks(page, (h) => h.nextSantaGift()))!;
  expect(next).not.toBeNull();
  const [t, gx, gy, sx, sy] = next;
  await page.evaluate(([t]) => (window.__dampf as Hooks).setTime(t!), [t]);
  type Gift = { x: number; y: number } | null;
  const gift = async () => ((await state(page)) as unknown as { santaGift: Gift }).santaGift;
  await expect.poll(gift).toMatchObject({ x: gx, y: gy });
  await expect(page.getByText(/hat ein Geschenk verloren/)).toBeVisible();
  // die Karte zeigt das Geschenk (Funkgerät aus dem Flugzeug)
  const [cx, cy] = (await state(page)).plane.cells[0]!;
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! - 1.5, y! + 0.5), [cx, cy]);
  await expect.poll(async () => (await state(page)).me.radio).toBe(true);
  if ((await state(page)).screen === "paused") await tap("Weiterspielen");
  await tap("🗺️ Karte");
  await expect(
    page.getByRole("list", { name: "Legende" }).getByText("🎁 Geschenk vom Schlitten"),
  ).toBeVisible();
  await tap("Zurück");
  await page.evaluate(
    ([x, y, gx, gy]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, gx! - x!, gy! - y!),
    [sx, sy, gx, gy],
  );
  if ((await state(page)).screen === "paused") await tap("Weiterspielen");
  await expect(page.getByRole("button", { name: "Aktion" })).toHaveText(/Geschenk öffnen/);
  await tap("Aktion");
  await expect.poll(gift).toBeNull();
  const me = (await state(page)) as unknown as { me: { wardrobe: string[] } };
  expect(me.me.wardrobe).toContain("weihnachtsmuetze");
  expect(errors).toEqual([]);
});

test("WL-AK-118: Hardcore – Nächte-Zähler", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  const mobile = isMobile(page);
  const tap = (name: string | RegExp) =>
    mobile
      ? page.getByRole("button", { name }).first().tap()
      : page.getByRole("button", { name }).first().click();
  await open(page, "", 0, "", "&einstellungen");
  await tap("Los geht's");
  const sw = page.getByRole("switch", { name: "💀 Überleben (Hardcore)" });
  await (mobile ? sw.tap() : sw.click());
  await tap("Los geht's");
  await landed(page);
  const doom = page.locator(".wl-doom");
  await expect(doom).toHaveText("💀 Hardcore");
  await hooks(page, (h) => h.setTime(605));
  await expect(doom).toHaveText("💀 🌙 1 Nacht");
  await hooks(page, (h) => h.setNeeds({ hunger: 0 }));
  await expect(doom).toHaveText(/💀 noch \d+ s/);
  await hooks(page, (h) => h.setDoomLeft(0.5));
  await expect(page.getByRole("heading", { name: "💀 Spiel vorbei" })).toBeVisible();
  await expect(page.getByText("🌙 1 Nacht überlebt")).toBeVisible();
  expect(errors).toEqual([]);
});

test("WL-AK-81: Echtes Wetter – Regen, Schnee, ausschaltbar", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page, "", 0, "", "&wetter=regen");
  const mobile = isMobile(page);
  const tap = (l: ReturnType<Page["getByRole"]>) => (mobile ? l.first().tap() : l.first().click());
  await tap(page.getByRole("button", { name: "Los geht's" }));
  await landed(page);
  const clock = page.locator('[data-h="clock"]');
  await expect(clock).toContainText("🌧️");
  await expect.poll(async () => (await state(page)).weather.drops).toBeGreaterThan(0);
  expect((await state(page)).weather).toMatchObject({ kind: "regen", on: true });
  // Schnee: Flocken und Schneeschicht
  await page.evaluate(() => (window.__dampf as Hooks).setWeather("schnee"));
  await expect(clock).toContainText("❄️");
  await expect.poll(async () => (await state(page)).flakes).toBeGreaterThan(0);
  expect((await state(page)).snow).toBe(true);
  // im Menü ausschalten → Sonne
  await tap(page.getByRole("button", { name: "Menü" }));
  await tap(page.getByRole("switch", { name: /Echtes Wetter/ }));
  await expect(page.getByRole("switch", { name: /Echtes Wetter/ })).toHaveAttribute(
    "aria-checked",
    "false",
  );
  await tap(page.getByRole("button", { name: "Weiterspielen" }));
  await expect(clock).toContainText("☀️");
  await expect(clock).not.toContainText("❄️");
  expect((await state(page)).weather).toMatchObject({ kind: "sonne", on: false });
  expect((await state(page)).snow).toBe(false);
  await expectNoErrors(errors);
});

test("WL-AK-119: Tier füttern – Tierfreund folgt", async ({ page }) => {
  test.setTimeout(120_000);
  const { errors, tap, resume } = await startGame(page);
  await hooks(page, (h) => {
    h.setTime(200);
    h.give({ berries: 3 });
    h.setFriendChance(1);
  });
  await resume();
  const spot = (await hooks(page, (h) => h.friendSpot()))!;
  expect(spot).not.toBeNull();
  await page.evaluate(
    ([x, y, fx, fy]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5, fx, fy),
    spot,
  );
  await expect.poll(async () => (await state(page)).action).toBe("feed");
  if (isMobile(page)) await tap("Aktion");
  else await page.keyboard.press("e");
  await expect.poll(async () => (await state(page)).friend).not.toBeNull();
  expect((await state(page)).me.berries).toBe(2);
  await expect(page.locator(".wl-toast")).toContainText("Neuer Tierfreund");
  // ein paar Felder weiter: der Freund kommt hinterher
  const me = (await state(page)).me;
  const far = await page.evaluate(
    ([px, py]) => {
      const h = window.__dampf as Hooks;
      for (let r = 4; r <= 7; r++)
        for (const [dx, dy] of [
          [r, 0],
          [-r, 0],
          [0, r],
          [0, -r],
        ])
          if (h.cell(Math.floor(px!) + dx!, Math.floor(py!) + dy!).free)
            return [Math.floor(px!) + dx!, Math.floor(py!) + dy!];
      return null;
    },
    [me.x, me.y],
  );
  expect(far).not.toBeNull();
  await page.evaluate(([x, y]) => (window.__dampf as Hooks).teleport(x! + 0.5, y! + 0.5), far!);
  await expect
    .poll(async () => (await state(page)).friend?.dist ?? 99, { timeout: 20_000 })
    .toBeLessThan(3);
  await expectNoErrors(errors);
});
