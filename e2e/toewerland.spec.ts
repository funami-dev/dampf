import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { expectNoErrors, isMobile, trackErrors } from "./helpers.ts";
import type { DebugHooks } from "../games/toewerland/src/debug.ts";

const state = (page: Page) =>
  page.evaluate(() => (window as unknown as { __dampf: DebugHooks }).__dampf.state());

async function load(page: Page) {
  await page.goto("/games/toewerland/?e2e");
  await expect
    .poll(() =>
      page.evaluate(() => !!(window as unknown as { __dampf?: DebugHooks }).__dampf?.ready()),
    )
    .toBe(true);
}

const press = (page: Page, id: string) =>
  isMobile(page) ? page.getByTestId(id).tap() : page.getByTestId(id).click();

/** Seite öffnen und ein neues Spiel (Kreativ, Platz 1) starten */
async function open(page: Page) {
  await load(page);
  await press(page, "start-neu");
  await press(page, "neu-los");
  await expect(page.getByTestId("menu")).toBeHidden();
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
  const base = await state(page);

  await page.getByTestId("gruppe-wege").click();
  await page.getByTestId("bau-sandweg").click();
  await expect(page.getByTestId("bau-sandweg")).toHaveAttribute("aria-pressed", "true");
  const a = await at(0, 0);
  const b = await at(5, 2);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await page.mouse.up();
  // L-Form: 6 Kacheln längs, dann 2 quer
  expect((await state(page)).paths).toBe(base.paths + 8);
  const pathAt = (dx: number, dy: number) =>
    page.evaluate(
      ([x, y]) => (window as unknown as Hooks).__dampf.pathAt(x!, y!),
      [s.x + dx, s.y + dy],
    );
  expect(await pathAt(5, 2)).toBe(1);
  expect(await pathAt(0, 2)).toBe(0);

  await page.getByTestId("gruppe-haeuser").click();
  await page.getByTestId("bau-wohnhaus").click();
  const h = await at(1, 1);
  await page.mouse.click(h.x, h.y);
  expect((await state(page)).houses).toEqual([
    ...base.houses,
    { kind: "wohnhaus", x: s.x + 1, y: s.y + 1 },
  ]);
  // ohne Weg daneben: Hinweis, kein Haus
  const far = await at(2, 3);
  await page.mouse.click(far.x, far.y);
  await expect(page.getByTestId("bau-hinweis")).toHaveText(/Kein Weg daneben/);
  expect((await state(page)).houses).toHaveLength(base.houses.length + 1);

  await page.getByTestId("bau-abriss").click();
  await page.mouse.click(h.x, h.y);
  expect((await state(page)).houses).toHaveLength(base.houses.length);
  await page.mouse.click(a.x, a.y);
  expect((await state(page)).paths).toBe(base.paths + 7);

  await page.keyboard.press("Escape");
  await expect(page.getByTestId("bau-abriss")).toHaveAttribute("aria-pressed", "false");
  expect((await state(page)).tool).toBeNull();
  await expectNoErrors(errors);
});

test("TW-AK-23/30: Mobil – Bauleiste, Weg antippen + ✓, Haus antippen + ✓", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobil");
  const errors = trackErrors(page);
  await open(page);
  for (const id of [
    "gruppe-wege",
    "gruppe-haeuser",
    "gruppe-hafen",
    "bau-abriss",
    "fahrplan-knopf",
  ]) {
    await expect(page.getByTestId(id)).toBeInViewport();
  }
  const { s, at } = await buildSite(page);
  const base = await state(page);
  await page.getByTestId("gruppe-wege").tap();
  await page.getByTestId("bau-sandweg").tap();
  const a = await at(1, 0);
  const b = await at(3, 0);
  await page.touchscreen.tap(a.x, a.y);
  await page.touchscreen.tap(b.x, b.y);
  await expect(page.getByTestId("bau-ok")).toBeInViewport();
  expect((await state(page)).paths).toBe(base.paths);
  await page.getByTestId("bau-ok").tap();
  expect((await state(page)).paths).toBe(base.paths + 3);

  await page.getByTestId("gruppe-haeuser").tap();
  await page.getByTestId("bau-wohnhaus").tap();
  const h = await at(2, 1);
  await page.touchscreen.tap(h.x, h.y);
  await page.getByTestId("bau-ok").tap();
  expect((await state(page)).houses).toEqual([
    ...base.houses,
    { kind: "wohnhaus", x: s.x + 2, y: s.y + 1 },
  ]);
  await expect(page.getByTestId("bau-ok")).toBeHidden();
  await expectNoErrors(errors);
});

test("TW-AK-31: Startbildschirm, neues Spiel mit Startort, Name und Spielart", async ({ page }) => {
  const errors = trackErrors(page);
  await load(page);
  await expect(page.getByTestId("menu")).toBeVisible();
  await expect(page.getByTestId("start-weiterspielen")).toHaveCount(0);
  const s0 = await state(page);
  await page.waitForTimeout(400);
  // Zeit steht im Startbildschirm still
  expect((await state(page)).minute).toBe(s0.minute);

  await press(page, "start-neu");
  await press(page, "neu-wirtschaft");
  await page.getByTestId("neu-name").fill("Wasd Anna");
  await press(page, "neu-platz-2");
  await press(page, "neu-los");
  await expect(page.getByTestId("menu")).toBeHidden();
  const s = await state(page);
  expect(s.player).toEqual({ name: "Wasd Anna", mode: "wirtschaft", slot: 2 });
  expect(s.houses.filter((h) => h.kind === "hotel")).toHaveLength(1);
  expect(s.houses.filter((h) => h.kind === "wohnhaus")).toHaveLength(10);
  expect(s.paths).toBeGreaterThan(20);
  await expect(page.getByTestId("spieler")).toHaveText("Wasd Anna · Wirtschaft");
  await expectNoErrors(errors);
});

test("TW-AK-32: Speichern, Neuladen, Weiterspielen und Laden aus einem Platz", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  // etwas bauen, Zeit vorspulen, im Menü speichern
  const { at } = await buildSite(page);
  await page.getByTestId("gruppe-wege").click();
  await page.getByTestId("bau-sandweg").click();
  const a = await at(0, 0);
  const b = await at(3, 0);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.press("Escape");
  await page.evaluate(() => (window as unknown as Hooks).__dampf.skip(600));
  const before = await state(page);
  await page.getByTestId("menu-knopf").click();
  await page.getByTestId("menu-speichern").click();
  await expect(page.getByTestId("menu-meldung")).toHaveText("Gespeichert.");

  await load(page);
  await expect(page.getByTestId("start-weiterspielen")).toBeVisible();
  await page.getByTestId("start-weiterspielen").click();
  const after = await state(page);
  expect(after.paths).toBe(before.paths);
  expect(after.houses).toEqual(before.houses);
  expect(Math.abs(after.minute - before.minute)).toBeLessThan(5);
  expect(after.player).toEqual(before.player);

  // Laden aus Platz 1 über das Menü
  await page.getByTestId("menu-knopf").click();
  await page.getByTestId("menu-laden").click();
  await expect(page.getByTestId("platz-1")).toContainText("Bürgermeisterin");
  await expect(page.getByTestId("platz-2")).toContainText("leer");
  await page.getByTestId("platz-1").click();
  expect((await state(page)).paths).toBe(before.paths);
  await expectNoErrors(errors);
});

test("TW-AK-32: Beschädigter Spielstand zeigt Hinweis statt Absturz", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await page.addInitScript(() => localStorage.setItem("dampf.toewerland.v1", "{kaputt"));
  await load(page);
  await expect(page.getByTestId("start-weiterspielen")).toHaveCount(0);
  await page.getByTestId("start-laden").click();
  await expect(page.getByTestId("platz-1")).toContainText("Spielstand beschädigt");
  await expect(page.getByTestId("platz-1")).toBeDisabled();
  await page.getByTestId("menu-zurueck").click();
  await page.getByTestId("start-neu").click();
  await page.getByTestId("neu-los").click();
  expect((await state(page)).houses).toHaveLength(11);
  await expectNoErrors(errors);
});

test("TW-AK-33: Startort hat Anleger und Fähre, Anleger nur im Hafenbecken", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  const s = await state(page);
  expect(s.piers).toHaveLength(1);
  expect(s.piers[0]!.size).toBe("klein");
  expect(s.ships.map((x) => x.type)).toEqual(["inselexpress-1"]);
  expect(s.ships[0]!.status).toBe("liegt in Juist");
  expect(s.visibleShips).toEqual(["Inselexpress 1"]);

  // Anleger an Land geht nicht
  const { at } = await buildSite(page);
  await page.getByTestId("gruppe-hafen").click();
  await page.getByTestId("bau-anleger-klein").click();
  const land = await at(1, 1);
  await page.mouse.click(land.x, land.y);
  await expect(page.getByTestId("bau-hinweis")).toHaveText(/nur ins Hafenbecken/);
  expect((await state(page)).piers).toHaveLength(1);

  // der einzige Anleger lässt sich nicht abreißen, solange das Schiff ihn braucht
  const p = s.piers[0]!;
  await page.evaluate(([x, y]) => (window as unknown as Hooks).__dampf.view(x!, y!, 2), [p.x, p.y]);
  // die Kamera übernimmt die Ansicht erst im nächsten Bild
  await expect.poll(async () => (await state(page)).center).toEqual({ x: p.x, y: p.y });
  const pc = await page.evaluate(
    ([x, y]) => (window as unknown as Hooks).__dampf.tileToClient(x!, y!),
    [p.x, p.y],
  );
  await page.getByTestId("bau-abriss").click();
  await page.mouse.click(pc.x, pc.y);
  await expect(page.getByTestId("bau-hinweis")).toHaveText(/zu wenig Liegeplätze/);
  expect((await state(page)).piers).toHaveLength(1);

  // kein zweites Schiff ohne freien Liegeplatz
  await page.keyboard.press("Escape");
  await page.getByTestId("fahrplan-knopf").click();
  await page.getByTestId("flotte-dazu").click();
  await expect(page.getByTestId("flotte-inselexpress-2")).toBeDisabled();
  await expectNoErrors(errors);
});

test("TW-AK-06/08: Fahrplan mit Vorschlag, Wasser-Hinweis und fahrendem Schiff", async ({
  page,
}) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  // Zeit anhalten: sonst zeichnet der Fahrplan neu, während der Test misst
  await page.getByTestId("tempo-0").click();
  await page.keyboard.press("f");
  await expect(page.getByTestId("fahrplan")).toBeVisible();
  const uid = (await state(page)).ships[0]!.uid;

  // Fahrt ins Trockene: Hinweis, keine Fahrt
  const s0 = await state(page);
  const d0 = Math.floor(s0.minute / 1440) * 1440;
  const dry = await page.evaluate(
    ([u, from]) => {
      const h = (window as unknown as Hooks).__dampf;
      for (let m = from!; m < from! + 1200; m += 5) if (!h.enoughWater(u!, m)) return m;
      return -1;
    },
    [uid, Math.ceil((s0.minute + 60) / 5) * 5],
  );
  expect(dry).toBeGreaterThan(0);
  await expect(page.getByTestId("fahrplan-leiste")).toBeVisible();
  const bar = (await page.getByTestId("fahrplan-leiste").boundingBox())!;
  await page.mouse.click(bar.x + ((dry - d0) / 1440) * bar.width, bar.y + bar.height - 10);
  await expect(page.getByTestId("fahrplan-hinweis")).toHaveText(/Zu wenig Wasser/);
  expect((await state(page)).ships[0]!.trips).toHaveLength(0);

  // Vorschlag füllt den Tag mit Fahrten, alle im Tide-Fenster
  await page.getByTestId("fahrplan-vorschlag").click();
  await expect(page.getByTestId("fahrt-0")).toBeVisible();
  const trips = (await state(page)).ships[0]!.trips;
  expect(trips.length).toBeGreaterThan(0);
  expect(trips[0]!.from).toBe("juist");
  for (const t of trips) {
    expect(
      await page.evaluate(
        ([u, m]) => (window as unknown as Hooks).__dampf.enoughWater(u!, m!),
        [uid, t.dep],
      ),
    ).toBe(true);
  }

  // Zeit bis kurz nach der Abfahrt vorspulen: das Schiff ist unterwegs und auf der Karte
  const now = (await state(page)).minute;
  await page.evaluate((m) => (window as unknown as Hooks).__dampf.skip(m), trips[0]!.dep - now + 5);
  await expect(page.getByTestId(`schiff-status-${uid}`)).toHaveText(/unterwegs nach Norddeich/);
  expect((await state(page)).visibleShips).toEqual(["Inselexpress 1"]);

  await page.keyboard.press("Escape");
  await expect(page.getByTestId("fahrplan")).toBeHidden();
  await expectNoErrors(errors);
});

test("TW-AK-23/33: Mobil – Fahrplan öffnen und Vorschlag antippen", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobil");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("fahrplan-knopf").tap();
  await expect(page.getByTestId("fahrplan")).toBeInViewport();
  await expect(page.getByTestId("fahrplan-vorschlag")).toBeInViewport();
  await page.getByTestId("fahrplan-vorschlag").tap();
  await expect(page.getByTestId("fahrt-0")).toBeVisible();
  await page.getByTestId("fahrplan-zu").tap();
  await expect(page.getByTestId("fahrplan")).toBeHidden();
  await expectNoErrors(errors);
});

const dampf = (page: Page) =>
  ({
    view: (x: number, y: number, z: number) =>
      page.evaluate(
        ([a, b, c]) => (window as unknown as Hooks).__dampf.view(a!, b!, c!),
        [x, y, z],
      ),
    tile: (x: number, y: number) =>
      page.evaluate(([a, b]) => (window as unknown as Hooks).__dampf.tileToClient(a!, b!), [x, y]),
    skip: (m: number) => page.evaluate((v) => (window as unknown as Hooks).__dampf.skip(v), m),
    guest: (id: number) =>
      page.evaluate((v) => (window as unknown as Hooks).__dampf.guestClient(v), id),
  }) as const;

/** Ansicht auf eine Kachel und warten, bis die Kamera dort ist */
async function lookAt(page: Page, x: number, y: number) {
  await dampf(page).view(x, y, 2);
  await expect.poll(async () => (await state(page)).center).toEqual({ x, y });
}

test("TW-AK-34: Wohnhaus antippen, vermietete Zimmer einstellen, Einheimische zählen", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await open(page);
  await press(page, "tempo-0");
  await expect(page.getByTestId("leute")).toHaveText(/^👥 30 · 🧳 0 · 🛏 \d+ frei$/);
  const s = await state(page);
  expect(s.people).toMatchObject({ locals: 30, beds: 40, norddeich: 8 });
  const h = s.houses.find((x) => x.kind === "wohnhaus")!;
  await lookAt(page, h.x, h.y);
  const p = await dampf(page).tile(h.x, h.y);
  if (isMobile(page)) await page.touchscreen.tap(p.x, p.y);
  else await page.mouse.click(p.x, p.y);
  await expect(page.getByTestId("info")).toBeVisible();
  await expect(page.getByTestId("info-titel")).toHaveText("Wohnhaus");
  const rented = Number(await page.getByTestId("info-vermietet").textContent());
  await press(page, "info-plus");
  await expect(page.getByTestId("info-vermietet")).toHaveText(String(rented + 1));
  await expect(page.getByTestId("info-einheimische")).toHaveText(String(4 - rented - 1));
  expect((await state(page)).people.locals).toBe(29);
  if (isMobile(page)) await expect(page.getByTestId("info")).toBeInViewport();
  await press(page, "leute");
  await expect(page.getByTestId("leute-details")).toContainText("Einheimische: 29");
  await press(page, "info-zu");
  await expect(page.getByTestId("info")).toBeHidden();
  await expectNoErrors(errors);
});

test("TW-AK-35/36: Gäste kommen mit der Fähre, laufen sichtbar, Antippen zeigt den Gast", async ({
  page,
}) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("tempo-0").click();
  // ohne Fahrt kommt niemand
  await dampf(page).skip(240);
  await expect.poll(async () => (await state(page)).people.onIsland).toBe(0);

  await page.getByTestId("fahrplan-knopf").click();
  await page.getByTestId("fahrplan-vorschlag").click();
  const s = await state(page);
  const arrive = s.ships[0]!.trips.find((t) => t.from === "norddeich")!;
  await dampf(page).skip(arrive.dep + 45 - s.minute + 2);
  await expect.poll(async () => (await state(page)).people.onIsland).toBe(8);
  // Fahrtenliste nennt die Gäste der Fahrt
  await expect(page.getByTestId("fahrplan")).toContainText("8 Gäste");
  await page.getByTestId("fahrplan-zu").click();

  const s2 = await state(page);
  expect(s2.visibleGuests.length).toBe(8);
  const g = s2.guests.find((x) => x.id === s2.visibleGuests[0])!;
  expect(g.state).toBe("kommt");
  await lookAt(page, s2.piers[0]!.x, s2.piers[0]!.y);
  const c = (await dampf(page).guest(g.id))!;
  expect(c).not.toBeNull();
  await page.mouse.click(c.x, c.y);
  await expect(page.getByTestId("info-titel")).toHaveText(/\S+ \S+/);
  const name = await page.getByTestId("info-titel").textContent();
  expect(s2.guests.some((x) => x.name === name)).toBe(true);
  await expect(page.getByTestId("info-art")).toHaveText("Gast");
  await expect(page.getByTestId("info-naechte")).toHaveText(/^Nacht 1 von [3-7]$/);
  await expect(page.getByTestId("info-tut")).toHaveText("geht zur Unterkunft");

  // später ist niemand mehr auf dem Weg zur Unterkunft (im Zimmer oder schon am Strand)
  await dampf(page).skip(90);
  await expect
    .poll(async () => (await state(page)).guests.filter((x) => x.state === "kommt").length)
    .toBe(0);
  await expect(page.getByTestId("info-tut")).toHaveText(/ist im Zimmer|Strand/);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("info")).toBeHidden();

  // gespeichert und wieder geladen
  await page.getByTestId("menu-knopf").click();
  await page.getByTestId("menu-speichern").click();
  await load(page);
  await page.getByTestId("start-weiterspielen").click();
  const s3 = await state(page);
  expect(s3.people.onIsland).toBe(8);
  expect(s3.guests.map((x) => x.name).sort()).toEqual(s2.guests.map((x) => x.name).sort());
  await expectNoErrors(errors);
});

/** neues Spiel im Modus Wirtschaft */
async function openEconomy(page: Page) {
  await load(page);
  await press(page, "start-neu");
  await press(page, "neu-wirtschaft");
  await press(page, "neu-los");
  await expect(page.getByTestId("menu")).toBeHidden();
}

test("TW-AK-37: Kasse in Wirtschaft, Bauen kostet, Kreativ ohne Kasse", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await openEconomy(page);
  await page.getByTestId("tempo-0").click();
  await expect(page.getByTestId("kasse")).toHaveText("💰 15,0 Mio. €");
  const { at } = await buildSite(page);
  await page.getByTestId("gruppe-wege").click();
  await page.getByTestId("bau-sandweg").click();
  const a = await at(0, 0);
  const b = await at(5, 0);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 6 });
  await expect(page.getByTestId("bau-hinweis")).toHaveText("Kosten: 1.200 €");
  await page.mouse.up();
  await page.getByTestId("gruppe-haeuser").click();
  await page.getByTestId("bau-wohnhaus").click();
  const h = await at(1, 1);
  await page.mouse.move(h.x, h.y);
  await expect(page.getByTestId("bau-hinweis")).toHaveText("Kosten: 250.000 €");
  await page.mouse.click(h.x, h.y);
  const m = (await state(page)).money;
  expect(m.cash).toBe(15_000_000 - 1200 - 250_000);
  expect(m.month.out.bau).toBe(251_200);
  await expect(page.getByTestId("kasse")).toHaveText("💰 14,7 Mio. €");

  // Kreativ: keine Kasse (Platz 1 ist belegt → überschreiben)
  await load(page);
  await page.getByTestId("start-neu").click();
  await page.getByTestId("neu-los").click();
  await page.getByTestId("ueberschreiben-ja").click();
  await expect(page.getByTestId("menu")).toBeHidden();
  await expect(page.getByTestId("kasse")).toBeHidden();
  expect((await state(page)).money.hasCash).toBe(false);
  await expectNoErrors(errors);
});

test("TW-AK-38/39: Regler, Monatsbericht und Speichern", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await openEconomy(page);
  await page.getByTestId("tempo-0").click();
  await page.getByTestId("geld-knopf").click();
  await expect(page.getByTestId("geld")).toBeVisible();
  await expect(page.getByTestId("preisfaktor")).toHaveText(/100 %/);
  await page.getByTestId("regler-kurtaxe").fill("6");
  await expect(page.getByTestId("wert-kurtaxe")).toHaveText("6,00 €");
  await page.getByTestId("regler-fahrpreis").fill("60");
  await expect(page.getByTestId("wert-fahrpreis")).toHaveText("60 €");
  const m = (await state(page)).money;
  expect(m.prices).toEqual({ kurtaxe: 6, fahrpreis: 60, hafen: 1, strandkorb: 12, radmiete: 10 });
  await expect(page.getByTestId("strandfaktor")).toHaveText(/Strand: 100 %/);
  await page.getByTestId("regler-strandkorb").fill("15");
  await expect(page.getByTestId("wert-strandkorb")).toHaveText("15 €");
  expect(m.factor).toBeLessThan(1);
  await expect(page.getByTestId("preisfaktor")).not.toHaveText(/100 %/);
  await expect(page.getByTestId("bericht-zeigen")).toBeDisabled();
  await page.getByTestId("geld-zu").click();

  // eine Spielwoche vorspulen: Unterhalt wird abgebucht, Bericht erscheint
  for (let d = 0; d < 7; d++) {
    await page.evaluate(() => (window as unknown as Hooks).__dampf.skip(1440));
    await expect.poll(async () => (await state(page)).day).toBe(d + 2);
  }
  // erst die Zeitung (mit Kassen-Meldung), nach dem Schließen der Bericht
  await expect(page.getByTestId("zeitung")).toBeVisible();
  await expect(page.getByTestId("zeitung-kasse")).toHaveText(
    /^Kasse: Die Gemeinde macht [\d.]+ € Verlust\.$/,
  );
  await expect(page.getByTestId("bericht")).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("bericht")).toBeVisible();
  await expect(page.getByTestId("bericht")).toContainText("Monatsbericht – Monat 1");
  await expect(page.getByTestId("bericht-ergebnis")).toHaveText(/^−[\d.]+ €$/);
  await expect(page.getByTestId("bericht-verlauf")).toBeVisible();
  const after = (await state(page)).money;
  expect(after.reports).toEqual([1]);
  expect(after.cash).toBeLessThan(15_000_000);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("bericht")).toBeHidden();
  await page.getByTestId("geld-knopf").click();
  await page.getByTestId("bericht-zeigen").click();
  await expect(page.getByTestId("bericht")).toBeVisible();
  await page.getByTestId("bericht-zu").click();

  // gespeichert und wieder geladen
  await page.keyboard.press("Escape");
  await page.getByTestId("menu-knopf").click();
  await page.getByTestId("menu-speichern").click();
  await load(page);
  await page.getByTestId("start-weiterspielen").click();
  const loaded = (await state(page)).money;
  expect(loaded.prices).toEqual({
    kurtaxe: 6,
    fahrpreis: 60,
    hafen: 1,
    strandkorb: 15,
    radmiete: 10,
  });
  expect(loaded.reports).toEqual([1]);
  expect(Math.abs(loaded.cash - after.cash)).toBeLessThan(1000);
  await expectNoErrors(errors);
});

test("TW-AK-23/38: Mobil – Geld-Fenster mit Reglern", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobil");
  const errors = trackErrors(page);
  await openEconomy(page);
  await expect(page.getByTestId("kasse")).toBeInViewport();
  await page.getByTestId("geld-knopf").tap();
  await expect(page.getByTestId("geld")).toBeInViewport();
  await expect(page.getByTestId("regler-kurtaxe")).toBeInViewport();
  await page.getByTestId("regler-hafen").fill("2");
  await expect(page.getByTestId("wert-hafen")).toHaveText("2,00 €");
  await page.getByTestId("geld-zu").tap();
  await expect(page.getByTestId("geld")).toBeHidden();
  await expectNoErrors(errors);
});

/** Kachel anklicken, nachdem die Kamera dort ist */
async function clickTile(page: Page, x: number, y: number) {
  await lookAt(page, x, y);
  const c = await dampf(page).tile(x, y);
  await page.mouse.click(c.x, c.y);
}

test("TW-AK-40/41/42: Strand im Startort, Verleih und Aufsicht bauen, Gäste am Strand", async ({
  page,
}) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("tempo-0").click();
  const s = await state(page);
  expect(s.beach.crossings).toHaveLength(1);
  expect(s.beach.sections).toHaveLength(1);
  const sec = s.beach.sections[0]!;
  expect(sec.tiles).toHaveLength(10);
  expect(sec.rental).toBeNull();
  expect(s.beach.factor).toBe(1);

  // Strandkorbverleih und Badeaufsicht bauen
  await page.getByTestId("gruppe-strand").click();
  await page.getByTestId("bau-korbverleih").click();
  const [a, b] = [sec.tiles[0]!, sec.tiles[5]!];
  await clickTile(page, a.x, a.y);
  await expect.poll(async () => (await state(page)).beach.sections[0]!.rental).toEqual(a);
  expect((await state(page)).beach.sections[0]!.baskets).toBe(50);
  await page.getByTestId("bau-badeaufsicht").click();
  await clickTile(page, a.x, a.y);
  await expect(page.getByTestId("bau-hinweis")).toHaveText(
    "Den gibt es auf diesem Abschnitt schon",
  );
  await clickTile(page, b.x, b.y);
  await expect.poll(async () => (await state(page)).beach.sections[0]!.guard).toEqual(b);
  expect((await state(page)).beach.factor).toBe(1.1);
  // Strandübergang gehört nicht auf den Strand
  await page.getByTestId("bau-uebergang").click();
  await clickTile(page, sec.tiles[2]!.x, sec.tiles[2]!.y);
  await expect(page.getByTestId("bau-hinweis")).toHaveText(
    "Auf den Strand kommen nur Strandbauten",
  );
  await page.keyboard.press("Escape");

  // Gäste kommen mit der Fähre und gehen am nächsten Tag an den Strand
  await page.getByTestId("fahrplan-knopf").click();
  await page.getByTestId("fahrplan-vorschlag").click();
  await page.getByTestId("fahrplan-zu").click();
  const now = (await state(page)).minute;
  await dampf(page).skip(1440 + 12 * 60 + 30 - now);
  await expect.poll(async () => (await state(page)).beach.sections[0]!.guests).toBeGreaterThan(0);
  const s2 = await state(page);
  expect(s2.beach.sections[0]!.rented).toBeGreaterThan(0);
  // je Korb und Tag 12 € (auch Paare, die schon wieder gegangen sind, haben gezahlt)
  const rent = s2.money.month.in.strandkorb;
  expect(rent % 12).toBe(0);
  expect(rent).toBeGreaterThanOrEqual(s2.beach.sections[0]!.rented * 12);
  const g = s2.guests.find((x) => x.state === "strand")!;
  expect(s2.visibleGuests).toContain(g.id);
  const t = s2.beach.sections[0]!.tiles[0]!;
  await lookAt(page, t.x, t.y);
  const c = (await dampf(page).guest(g.id))!;
  await page.mouse.click(c.x, c.y);
  await expect(page.getByTestId("info-tut")).toHaveText("ist am Strand");
  await page.keyboard.press("Escape");

  // gespeichert und wieder geladen
  await page.getByTestId("menu-knopf").click();
  await page.getByTestId("menu-speichern").click();
  await load(page);
  await page.getByTestId("start-weiterspielen").click();
  const s3 = await state(page);
  expect(s3.beach.sections[0]!.rental).toEqual(a);
  expect(s3.beach.sections[0]!.guard).toEqual(b);
  expect(s3.beach.crossings).toEqual(s.beach.crossings);

  // im Winter sind die Körbe eingelagert
  await page.getByTestId("tempo-0").click();
  await dampf(page).skip(84 * 1440);
  await expect.poll(async () => (await state(page)).season).toBe("Winter");
  expect((await state(page)).beach.sections[0]!.baskets).toBe(0);
  await expectNoErrors(errors);
});

test("TW-AK-23/40: Mobil – Strand-Gruppe in der Bauleiste", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobil");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("gruppe-strand").tap();
  for (const id of ["uebergang", "strandabschnitt", "korbverleih", "badeaufsicht"]) {
    await expect(page.getByTestId(`bau-${id}`)).toBeInViewport();
  }
  await page.getByTestId("bau-korbverleih").tap();
  expect((await state(page)).tool).toBe("korbverleih");
  await expectNoErrors(errors);
});

test("TW-AK-43/44/45: Laune im Infofenster, Balken mit Gründen", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("tempo-0").click();
  // Kreativ: Gäste und Einheimische, keine Kasse
  await expect(page.getByTestId("balken")).toBeVisible();
  await expect(page.getByTestId("balken-wert-gaeste")).toHaveText("– →");
  await expect(page.getByTestId("balken-kasse")).toHaveCount(0);
  const s = await state(page);
  const local = s.bars.find((b) => b.id === "einheimische")!;
  expect(local.value).toBeGreaterThan(0);
  await expect(page.getByTestId("balken-wert-einheimische")).toHaveText(`${local.value} →`);

  // Wohnhaus nur ohne Apotheke auf der Insel (Stufe 0.17): Laune 55; mehr vermieten senkt sie
  const quiet = s.houseMoods.find((m) => m.mood === 55)!;
  await clickTile(page, quiet.x, quiet.y);
  await expect(page.getByTestId("info-laune")).toHaveText("😐 55");
  await expect(page.getByTestId("info-gruende")).toHaveText("Keine Apotheke auf der Insel −5");
  await page.getByTestId("info-plus").click();
  await expect(page.getByTestId("info-laune")).toHaveText("😐 45");
  await expect(page.getByTestId("info-gruende")).toContainText(
    "Zimmer im eigenen Haus vermietet −10",
  );
  await page.getByTestId("info-zu").click();
  await expect(page.getByTestId("balken-wert-einheimische")).toHaveText(/↓$/);
  await page.getByTestId("balken-einheimische").click();
  await expect(page.getByTestId("balken-gruende")).toContainText(
    /Keine Apotheke auf der Insel \(\d+\)/,
  );
  await page.getByTestId("balken-einheimische").click();
  await expect(page.getByTestId("balken-gruende")).toBeHidden();

  // Gäste kommen an: Laune mit Weg und Preisen
  await page.getByTestId("fahrplan-knopf").click();
  await page.getByTestId("fahrplan-vorschlag").click();
  await page.getByTestId("fahrplan-zu").click();
  const s1 = await state(page);
  const arrive = s1.ships[0]!.trips.find((t) => t.from === "norddeich")!;
  await dampf(page).skip(arrive.dep + 45 - s1.minute + 2);
  await expect.poll(async () => (await state(page)).people.onIsland).toBe(8);
  const s2 = await state(page);
  const g = s2.guests.find((x) => x.state === "kommt")!;
  expect(g.notes.weg).toBeDefined();
  await expect(page.getByTestId("balken-wert-gaeste")).toHaveText(/^\d+ →$/);
  await lookAt(page, s2.piers[0]!.x, s2.piers[0]!.y);
  const c = (await dampf(page).guest(g.id))!;
  await page.mouse.click(c.x, c.y);
  await expect(page.getByTestId("info-laune")).toHaveText(new RegExp(`^\\S+ ${g.mood}$`));
  await expect(page.getByTestId("info-gruende")).toContainText("Weg vom Anleger");
  await page.keyboard.press("Escape");

  // gespeichert und wieder geladen
  await page.getByTestId("menu-knopf").click();
  await page.getByTestId("menu-speichern").click();
  await load(page);
  await page.getByTestId("start-weiterspielen").click();
  const s3 = await state(page);
  const g3 = s3.guests.find((x) => x.name === g.name)!;
  expect(g3.notes).toEqual(g.notes);
  expect(s3.bars.find((b) => b.id === "einheimische")!.trend).toBe("↓");
  await expectNoErrors(errors);
});

test("TW-AK-45: Kasse-Balken nur in Wirtschaft", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await openEconomy(page);
  await expect(page.getByTestId("balken-wert-kasse")).toHaveText("50 →");
  await page.getByTestId("balken-kasse").click();
  await expect(page.getByTestId("balken-gruende")).toContainText("Kasse: 50");
  await expectNoErrors(errors);
});

test("TW-AK-23/45: Mobil – Balken sichtbar und antippbar", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobil");
  const errors = trackErrors(page);
  await openEconomy(page);
  for (const id of ["gaeste", "einheimische", "umwelt", "charakter", "kasse"]) {
    await expect(page.getByTestId(`balken-${id}`)).toBeInViewport();
  }
  // alle Balken in einer Reihe
  const ys = await Promise.all(
    ["gaeste", "einheimische", "umwelt", "charakter", "kasse"].map(
      async (id) => (await page.getByTestId(`balken-${id}`).boundingBox())!.y,
    ),
  );
  expect(new Set(ys).size).toBe(1);
  await page.getByTestId("balken-einheimische").tap();
  await expect(page.getByTestId("balken-gruende")).toBeInViewport();
  await expect(page.getByTestId("tempo-0")).toBeInViewport();
  await expectNoErrors(errors);
});

test("TW-AK-46/47: Umwelt-Balken, Bau-Hinweis und Abriss", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("tempo-0").click();
  await expect(page.getByTestId("balken-wert-umwelt")).toHaveText("94 →");
  await page.getByTestId("balken-umwelt").click();
  await expect(page.getByTestId("balken-gruende")).toContainText(
    "Wege durch Dünen, Salzwiesen und Gebüsch −5,7",
  );
  await page.getByTestId("balken-umwelt").click();

  // Haus auf einer Düne: Hinweis nennt den Schaden, der Balken sinkt
  const site = (await page.evaluate(() => (window as unknown as Hooks).__dampf.duneSite()))!;
  expect(site).not.toBeNull();
  await page.getByTestId("gruppe-haeuser").click();
  await page.getByTestId("bau-wohnhaus").click();
  await lookAt(page, site.x, site.y);
  const c = await dampf(page).tile(site.x, site.y);
  await page.mouse.move(c.x, c.y);
  await expect(page.getByTestId("bau-hinweis")).toHaveText("Umwelt −2");
  await page.mouse.click(c.x, c.y);
  await expect(page.getByTestId("balken-wert-umwelt")).toHaveText("92 ↓");
  // Abriss hebt die Umwelt wieder
  await page.getByTestId("bau-abriss").click();
  await page.mouse.click(c.x, c.y);
  await expect(page.getByTestId("balken-wert-umwelt")).toHaveText("94 →");
  await expectNoErrors(errors);
});

test("TW-AK-48/49/50: Einheimische mit Name, Arbeit und Tagesablauf, gespeichert", async ({
  page,
}) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("tempo-0").click();
  const s = await state(page);
  expect(s.locals.length).toBe(30);
  expect(s.jobSlots).toBe(24);
  expect(s.locals.filter((l) => l.job).length).toBe(24);
  expect(s.visibleLocals).toEqual([]);

  // Wohnhaus nennt seine Bewohner
  const home = s.locals[0]!.home!;
  await clickTile(page, home.x, home.y);
  await expect(page.getByTestId("info-titel")).toHaveText("Wohnhaus");
  await expect(page.getByTestId("info-bewohner")).toContainText(s.locals[0]!.name);
  await page.keyboard.press("Escape");

  // morgens gehen Berufstätige sichtbar zur Arbeit
  await dampf(page).skip(115); // 7:55
  await expect.poll(async () => (await state(page)).visibleLocals.length).toBeGreaterThan(0);
  const s2 = await state(page);
  const v = s2.visibleLocals[0]!;
  const who = s2.locals.find((l) => l.id === v.id)!;
  expect(who.state).toBe("zurarbeit");
  await lookAt(page, Math.round(v.x), Math.round(v.y));
  const c = (await page.evaluate(
    (id) => (window as unknown as { __dampf: DebugHooks }).__dampf.localClient(id),
    v.id,
  ))!;
  await page.mouse.click(c.x, c.y);
  await expect(page.getByTestId("info-art")).toHaveText("Einheimisch");
  await expect(page.getByTestId("info-titel")).toHaveText(who.name);
  await expect(page.getByTestId("info-tut")).toHaveText("geht zur Arbeit");
  await expect(page.getByTestId("info-arbeit")).not.toHaveText("keine Arbeit");
  await expect(page.getByTestId("info-gruende")).toContainText("Arbeit +5");
  await page.keyboard.press("Escape");

  // mittags sind alle bei der Arbeit oder zu Hause
  await dampf(page).skip(240);
  await expect.poll(async () => (await state(page)).visibleLocals.length).toBe(0);
  const s3 = await state(page);
  for (const l of s3.locals) expect(l.state).toBe(l.job ? "arbeit" : "zuhause");

  // gespeichert und wieder geladen
  await page.getByTestId("menu-knopf").click();
  await page.getByTestId("menu-speichern").click();
  await load(page);
  await page.getByTestId("start-weiterspielen").click();
  const s4 = await state(page);
  expect(s4.locals.map((l) => [l.name, l.job]).sort()).toEqual(
    s3.locals.map((l) => [l.name, l.job]).sort(),
  );
  await expectNoErrors(errors);
});

test("TW-AK-51: Charakter-Balken mit Wert und Gründen", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("tempo-0").click();
  await expect(page.getByTestId("balken-wert-charakter")).toHaveText("100 →");
  await page.getByTestId("balken-charakter").click();
  await expect(page.getByTestId("balken-gruende")).toContainText("Charakter: 100");
  // alle Zimmer eines Hauses vermieten: mehr Gästebetten je Einheimischem
  const s = await state(page);
  for (const h of s.houses.filter((x) => x.kind === "wohnhaus").slice(0, 8)) {
    await clickTile(page, h.x, h.y);
    for (let k = 0; k < 3; k++) await page.getByTestId("info-plus").click();
    await page.keyboard.press("Escape");
  }
  await expect(page.getByTestId("balken-wert-charakter")).not.toHaveText("100 →");
  await page.getByTestId("balken-charakter").click();
  await expect(page.getByTestId("balken-gruende")).toContainText(
    "Mehr Gästebetten als Einheimische",
  );
  await expectNoErrors(errors);
});

test("TW-AK-52: Fahrradverleih bauen, Gäste leihen Räder", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await openEconomy(page);
  await page.getByTestId("tempo-0").click();
  const s0 = await state(page);
  const site = (await page.evaluate(() => (window as unknown as Hooks).__dampf.houseSite()))!;
  await page.getByTestId("gruppe-wege").click();
  await page.getByTestId("bau-fahrradverleih").click();
  await lookAt(page, site.x, site.y);
  const c = await dampf(page).tile(site.x, site.y);
  await page.mouse.move(c.x, c.y);
  await expect(page.getByTestId("bau-hinweis")).toContainText("Kosten: 150.000 €");
  await page.mouse.click(c.x, c.y);
  await page.keyboard.press("Escape");
  await expect
    .poll(async () => (await state(page)).houses.some((h) => h.kind === "fahrradverleih"))
    .toBe(true);
  expect((await state(page)).houses.length).toBe(s0.houses.length + 1);

  // Gäste kommen an und leihen am nächsten Tag Räder
  await page.getByTestId("fahrplan-knopf").click();
  await page.getByTestId("fahrplan-vorschlag").click();
  await page.getByTestId("fahrplan-zu").click();
  await dampf(page).skip(24 * 60 + 6 * 60);
  await expect.poll(async () => (await state(page)).guests.some((g) => g.bike)).toBe(true);
  const rider = (await state(page)).guests.find((g) => g.bike)!;
  expect(rider.notes.rad).toBe(3);
  await clickTile(page, site.x, site.y);
  await expect(page.getByTestId("info-titel")).toHaveText("Fahrradverleih");
  await expect(page.getByTestId("info-raeder")).toHaveText(/^[1-9]\d* \/ 30$/);
  await expectNoErrors(errors);
});

test("TW-AK-53: Handbuch als Webseite und PDF, verlinkt im Menü", async ({ page, request }) => {
  const errors = trackErrors(page);
  await open(page);
  await press(page, "menu-knopf");
  const link = page.getByTestId("menu-handbuch");
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", "/games/toewerland/handbuch/");
  await expect(link).toHaveAttribute("target", "_blank");
  await expectNoErrors(errors);

  await page.goto("/games/toewerland/handbuch/");
  await expect(page.locator("h1")).toHaveText("Töwerland");
  const game = JSON.parse(readFileSync("games/toewerland/game.json", "utf8")) as {
    version: string;
  };
  await expect(page.getByTestId("handbuch-stand")).toContainText(`Version ${game.version}`);
  await expect(page.locator("section")).toHaveCount(15);
  // Bilder laden, PDF lässt sich herunterladen
  for (const img of await page.locator("figure img").all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
  }
  const pdf = await request.get("/games/toewerland/handbuch/toewerland-handbuch.pdf");
  expect(pdf.ok()).toBe(true);
  expect(pdf.headers()["content-type"]).toContain("pdf");
  // auf dem Handy kein seitliches Scrollen
  const [scroll, width] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    window.innerWidth,
  ]);
  expect(scroll).toBeLessThanOrEqual(width);
  await page.getByTestId("handbuch-zurueck").click();
  await expect(page).toHaveURL(/\/games\/toewerland\/$/);
});

test("TW-AK-54: Juister Klatschblatt am Monatsende, Archiv und Speichern", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await press(page, "tempo-0");
  // vor der ersten Ausgabe
  await press(page, "zeitung-knopf");
  await expect(page.getByTestId("zeitung-leer")).toHaveText(
    "Die erste Ausgabe erscheint am Ende des Monats.",
  );
  await press(page, "zeitung-zu");
  await expect(page.getByTestId("zeitung")).toBeHidden();

  // eine Spielwoche vorspulen: die Zeitung erscheint von selbst (auch in Kreativ)
  const s0 = await state(page);
  await page.evaluate(
    (m) => (window as unknown as { __dampf: DebugHooks }).__dampf.skip(m),
    7 * 1440 - s0.minute + 1,
  );
  await expect(page.getByTestId("zeitung")).toBeVisible();
  await expect(page.getByTestId("zeitung-ausgabe")).toHaveText(
    "Nr. 1 · Tag 8 · Frühling · Jahr 1 · Inselzeitung für Juist",
  );
  const s1 = await state(page);
  expect(s1.news.issues).toBe(1);
  const issue = s1.news.latest!;
  await expect(page.getByTestId("zeitung-schlagzeile")).toHaveText(issue.title);
  expect(issue.items.length).toBeGreaterThanOrEqual(3);
  expect(issue.items.length).toBeLessThanOrEqual(5);
  await expect(page.getByTestId("zeitung-meldungen").locator("li")).toHaveCount(issue.items.length);
  // ohne Fahrplan ist kein Gast auf der Insel: dann spricht nur eine Einheimische/ein Einheimischer
  expect(issue.voices.length).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId("zeitung-stimmen").locator("blockquote")).toHaveCount(
    issue.voices.length,
  );
  const names = [...s1.guests.map((g) => g.name), ...s1.locals.map((l) => l.name)];
  for (const v of issue.voices) expect(names).toContain(v.name);
  await expect(page.getByTestId("zeitung-balken")).toContainText("Umwelt");
  await expect(page.getByTestId("zeitung-gezeiten").locator("li")).toHaveCount(3);
  await expect(page.getByTestId("zeitung-kasse")).toHaveCount(0);
  await press(page, "zeitung-zu");
  await expect(page.getByTestId("bericht")).toBeHidden();

  // Knopf zeigt die Ausgabe wieder; gespeichert und nach dem Neuladen noch da
  await press(page, "zeitung-knopf");
  await expect(page.getByTestId("zeitung-schlagzeile")).toHaveText(issue.title);
  await expect(page.getByTestId("zeitung-zurueck")).toBeDisabled();
  await press(page, "zeitung-zu");
  await press(page, "menu-knopf");
  await press(page, "menu-speichern");
  await expect(page.getByTestId("menu-meldung")).toHaveText("Gespeichert.");
  await load(page);
  await press(page, "start-weiterspielen");
  const s2 = await state(page);
  expect(s2.news.latest).toEqual(issue);
  await expectNoErrors(errors);
});

test("TW-AK-55: Läden und Wahrzeichen bauen, Leuchtturm nur einmal", async ({ page }) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await openEconomy(page);
  await page.getByTestId("tempo-0").click();
  const s0 = await state(page);
  /** Werkzeug der Gruppe „Ort“ wählen und auf den nächsten freien Bauplatz setzen */
  const place = async (tool: string, cost: string) => {
    const site = (await page.evaluate(() => (window as unknown as Hooks).__dampf.houseSite()))!;
    await lookAt(page, site.x, site.y);
    if (!(await page.getByTestId(`bau-${tool}`).isVisible()))
      await page.getByTestId("gruppe-ort").click();
    await page.getByTestId(`bau-${tool}`).click();
    const c = await dampf(page).tile(site.x, site.y);
    await page.mouse.move(c.x, c.y);
    await expect(page.getByTestId("bau-hinweis")).toContainText(`Kosten: ${cost}`);
    await page.mouse.click(c.x, c.y);
    await page.keyboard.press("Escape");
    return site;
  };
  const shop = await place("spielzeugladen", "200.000 €");
  await place("apotheke", "300.000 €");
  const tower = await place("leuchtturm", "1,5 Mio. €");
  const s1 = await state(page);
  expect(s1.houses.length).toBe(s0.houses.length + 3);
  expect(s1.houses.map((h) => h.kind)).toEqual(
    expect.arrayContaining(["spielzeugladen", "apotheke", "leuchtturm"]),
  );
  expect(s1.money.cash).toBe(15_000_000 - 200_000 - 300_000 - 1_500_000);
  // zweiter Leuchtturm geht nicht
  const next = (await page.evaluate(() => (window as unknown as Hooks).__dampf.houseSite()))!;
  await lookAt(page, next.x, next.y);
  if (!(await page.getByTestId("bau-leuchtturm").isVisible()))
    await page.getByTestId("gruppe-ort").click();
  await page.getByTestId("bau-leuchtturm").click();
  const c = await dampf(page).tile(next.x, next.y);
  await page.mouse.click(c.x, c.y);
  await expect(page.getByTestId("bau-hinweis")).toHaveText("Steht schon – das gibt es nur einmal");
  expect((await state(page)).houses.length).toBe(s1.houses.length);
  // Werkzeug weglegen (nochmal antippen)
  await page.getByTestId("bau-leuchtturm").click();
  expect((await state(page)).tool).toBeNull();
  // Infofenster nennt den Laden; Charakter-Balken nennt den Leuchtturm
  await clickTile(page, shop.x, shop.y);
  await expect(page.getByTestId("info-titel")).toHaveText("Spielzeugladen");
  await page.keyboard.press("Escape");
  await clickTile(page, tower.x, tower.y);
  await expect(page.getByTestId("info-titel")).toHaveText("Leuchtturm");
  await page.keyboard.press("Escape");
  await page.getByTestId("balken-charakter").click();
  await expect(page.getByTestId("balken-gruende")).toContainText("Leuchtturm +5");
  await expectNoErrors(errors);
});

test("TW-AK-60: Flugplatz bauen, Flugzeug holen, Flug planen, Gäste kommen mit dem Flieger", async ({
  page,
}) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("tempo-0").click();
  // Flugplatz in der Gruppe Ort: Vorschau, Drehen mit R, zurückdrehen, bauen
  const site = (await page.evaluate(() => (window as unknown as Hooks).__dampf.airfieldSite()))!;
  expect(site).not.toBeNull();
  await lookAt(page, site.x, site.y);
  await page.getByTestId("gruppe-ort").click();
  await page.getByTestId("bau-flugplatz").click();
  await expect(page.getByTestId("bau-drehen")).toBeVisible();
  await page.keyboard.press("r");
  await expect(page.getByTestId("bau-drehen")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("bau-drehen").click();
  await expect(page.getByTestId("bau-drehen")).toHaveAttribute("aria-pressed", "false");
  const c = await dampf(page).tile(site.x, site.y);
  await page.mouse.click(c.x, c.y);
  await page.keyboard.press("Escape");
  await expect
    .poll(async () => (await state(page)).houses.some((h) => h.kind === "flugplatz"))
    .toBe(true);

  // Flugzeug dazuholen
  await page.keyboard.press("f");
  await page.getByTestId("flotte-dazu").click();
  await page.getByTestId("flotte-flieger-16").click();
  const plane = (await state(page)).ships.find((s) => s.type === "flieger-16")!;
  expect(plane).toBeTruthy();
  await expect(page.getByTestId(`fahrplan-schiff-${plane.uid}`)).toContainText("✈");
  await page.getByTestId(`fahrplan-schiff-${plane.uid}`).click();
  // Flug vor 8 Uhr geht nicht, ab 8 Uhr schon (Tide egal)
  const s0 = await state(page);
  const d0 = Math.floor(s0.minute / 1440) * 1440;
  const bar = (await page.getByTestId("fahrplan-leiste").boundingBox())!;
  const at = (min: number) => bar.x + (min / 1440) * bar.width;
  await page.mouse.click(at(7 * 60 + 20), bar.y + bar.height - 10);
  await expect(page.getByTestId("fahrplan-hinweis")).toHaveText(/8 und 20 Uhr/);
  await page.getByTestId("fahrplan-vorschlag").click();
  await expect
    .poll(async () => (await state(page)).ships.find((s) => s.uid === plane.uid)!.trips.length)
    .toBeGreaterThan(1);
  const trips = (await state(page)).ships.find((s) => s.uid === plane.uid)!.trips;
  for (const t of trips) {
    expect(t.dep - d0).toBeGreaterThanOrEqual(8 * 60);
    expect(t.dep - d0).toBeLessThan(20 * 60);
  }

  // vorspulen: das Flugzeug startet sichtbar
  await page.evaluate(
    (m) => (window as unknown as Hooks).__dampf.skip(m),
    trips[0]!.dep - (await state(page)).minute + 1,
  );
  await expect(page.getByTestId(`schiff-status-${plane.uid}`)).toHaveText(/fliegt nach Norddeich/);
  expect((await state(page)).visibleShips).toContain("Großer Inselflieger");

  // nach dem Rückflug sind Gäste mit dem Inselflieger gekommen
  await page.evaluate(
    (m) => (window as unknown as Hooks).__dampf.skip(m),
    trips[1]!.dep + 13 - (await state(page)).minute,
  );
  await expect
    .poll(async () => (await state(page)).guests.filter((g) => g.notes.flug === 5).length)
    .toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expectNoErrors(errors);
});

test("TW-AK-61/62: Ansicht Norddeich mit Abfahrtstafel, Güterhalle und Frachtschiff", async ({
  page,
}) => {
  test.skip(isMobile(page), "nur Desktop");
  const errors = trackErrors(page);
  await open(page);
  await page.getByTestId("tempo-0").click();
  // Fahrplan füllen, dann nach Norddeich wechseln (Taste N)
  await page.keyboard.press("f");
  await page.getByTestId("fahrplan-vorschlag").click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("n");
  await expect.poll(async () => (await state(page)).view).toBe("norddeich");
  await expect(page.getByTestId("norddeich")).toBeVisible();
  await expect(page.getByTestId("nd-tafel")).toContainText("Ab Norddeich");
  await expect(page.getByTestId("nd-tafel")).toContainText("Inselexpress 1");
  await expect(page.getByTestId("nd-touristen")).toContainText("Wartende Gäste");
  await expect(page.getByTestId("nd-gueter")).toContainText("Noch keine Güterhalle");
  // das Fahrwasser liegt beim Öffnen nicht unter den Kästen
  const nd = (await (await page.request.get("/games/toewerland/data/norddeich.json")).json()) as {
    route: [number, number][];
  };
  const box = (await page.getByTestId("norddeich").boundingBox())!;
  const fairway = await page.evaluate(
    (r) => r.map(([x, y]) => (window as unknown as Hooks).__dampf.tileToClient(x, y)),
    nd.route,
  );
  const covered = fairway.filter((q) => q.x >= box.x && q.y >= box.y && q.y <= box.y + box.height);
  expect(covered).toEqual([]);
  // Kästen lassen sich ausblenden, damit Hafen und Fahrwasser frei sind
  await page.getByTestId("nd-einklappen").click();
  await expect(page.getByTestId("nd-tafel")).toBeHidden();
  await page.getByTestId("nd-einklappen").click();
  await expect(page.getByTestId("nd-tafel")).toBeVisible();
  // nichts bebaubar: Bau-Gruppen und Abriss sind weg, der Fahrplan bleibt
  await expect(page.getByTestId("gruppe-haeuser")).toBeHidden();
  await expect(page.getByTestId("bau-abriss")).toBeHidden();
  await expect(page.getByTestId("fahrplan-knopf")).toBeVisible();
  // das Schiff kommt in Norddeich an
  const s = await state(page);
  const t = s.ships[0]!.trips[0]!;
  await page.evaluate((m) => (window as unknown as Hooks).__dampf.skip(m), t.dep - s.minute + 40);
  await expect.poll(async () => (await state(page)).norddeichShips).toContain("Inselexpress 1");
  // zurück nach Juist mit dem Knopf
  await page.getByTestId("norddeich-knopf").click();
  await expect.poll(async () => (await state(page)).view).toBe("juist");
  await expect(page.getByTestId("norddeich")).toBeHidden();

  // Güterhalle in der Gruppe Hafen bauen
  const site = (await page.evaluate(() => (window as unknown as Hooks).__dampf.hallSite()))!;
  expect(site).not.toBeNull();
  await lookAt(page, site.x, site.y);
  await page.getByTestId("gruppe-hafen").click();
  await page.getByTestId("bau-gueterhalle").click();
  const c = await dampf(page).tile(site.x, site.y);
  await page.mouse.click(c.x, c.y);
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await state(page)).goods.hall).toBe(true);
  // Frachtschiffe stehen in der Schiffsliste
  await page.keyboard.press("f");
  await page.getByTestId("flotte-dazu").click();
  await expect(page.getByTestId("flotte-frisia-7")).toBeVisible();
  await expect(page.getByTestId("flotte-frisia-8")).toBeVisible();
  await page.keyboard.press("Escape");
  // Norddeich zeigt jetzt den Güter-Kasten mit Lager
  await page.keyboard.press("n");
  await expect(page.getByTestId("nd-gueter")).toContainText("Lager Juist");
  await expectNoErrors(errors);
});
