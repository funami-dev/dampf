import { expect, test, type Page } from "@playwright/test";
import { expectNoErrors, isMobile, trackErrors } from "./helpers.ts";

/** Spec: specs/games/wichtelhaus.md (WH-AK-07..12) */
interface WhState {
  screen: string;
  name: string | null;
  pet: string | null;
  needs: Record<string, number> | null;
  food: number;
  activity: string | null;
  friendship: number;
  letters: number;
  unread: number;
  volume: number;
  muted: boolean;
  bubble: string;
  lantern: number | null;
  calmSeconds: number | null;
  sprites: number;
  bathing: boolean;
  planes: number;
  planeTexts: string[];
  credit: boolean;
  lights: string[];
  night: boolean;
  stairSteps: number;
  scope: string;
  desk: boolean;
  board: boolean;
  zoomRoom: string | null;
  zoom: number;
  pantry: Record<string, number>;
  wantsShopping: boolean;
  glow: boolean;
  room: string | null;
  peeking: boolean;
  outside: boolean;
  follow: boolean;
  toks: number;
  dings: number;
  girl: boolean;
  laptop: boolean;
  advent: { season: boolean; calendar: boolean; open: number[]; gifts: boolean };
  planeModel: "keins" | "belohnung" | "geschenkt";
  planeFlying: boolean;
}
interface Hooks {
  state(): WhState;
  advance(s: number): void;
  setNeeds(n: Record<string, number>): void;
  setFlights(r: unknown): void;
  planePoint(i: number): { x: number; y: number } | null;
  roomPoint(r: string): { x: number; y: number } | null;
  setFriendship(n: number): void;
  setBoard(r: unknown): void;
  deskPoint(): { x: number; y: number } | null;
  doorPoint(): { x: number; y: number } | null;
  bellPoint(): { x: number; y: number } | null;
  switchPoint(r: string): { x: number; y: number } | null;
  setTime(frac: number): void;
  setFood(f: Record<string, number>): void;
  fillPlaneBook(): void;
}
declare global {
  interface Window {
    __dampf?: unknown;
  }
}
const state = (page: Page) => page.evaluate(() => (window.__dampf as Hooks).state());

async function open(page: Page, query = "") {
  await page.goto(`/games/wichtelhaus/?e2e${query}`);
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
}
const hit = (page: Page, l: ReturnType<Page["getByRole"]>) =>
  isMobile(page) ? l.tap() : l.click();
/** Knopf drücken; auf kleinen Bildschirmen liegen die Aktionen im Menü (WH-AK-14) */
async function press(page: Page, name: string | RegExp) {
  const b = page.getByRole("button", { name }).first();
  const menu = page.getByRole("button", { name: "Menü" });
  if (!(await b.isVisible()) && (await menu.isVisible())) await hit(page, menu);
  await hit(page, b);
}

/** neu laden (oder Adresse öffnen) und das erste Haus aus der Liste öffnen (WH-AK-39) */
async function reopen(page: Page, url?: string) {
  if (url) await page.goto(url);
  else await page.reload();
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  await expect.poll(async () => (await state(page)).screen).toBe("houses");
  await hit(page, page.getByRole("button", { name: / öffnen$/ }).first());
  await expect.poll(async () => (await state(page)).screen).toBe("house");
}

async function moveIn(page: Page, name = "Pip") {
  await page.getByLabel("Name des Wichtels").fill(name);
  await press(page, "Igel");
  await press(page, "Einziehen!");
  await expect.poll(async () => (await state(page)).screen).toBe("house");
}

test("WH-AK-07: Einzug, Einkaufen, Neuladen behält alles", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await expect(page.getByRole("dialog", { name: "Wer zieht ein?" })).toBeVisible();
  await moveIn(page);
  expect(await state(page)).toMatchObject({ name: "Pip", pet: "igel" });
  await expect.poll(async () => (await state(page)).bubble).toMatch(/Hallo! Ich bin Pip\./);
  const before = (await state(page)).food;
  await press(page, "Einkaufen");
  await press(page, "🍰 Kuchen");
  await press(page, "🍲 Suppe");
  expect((await state(page)).food).toBe(before + 2);
  await press(page, "Schließen");
  await reopen(page);
  expect(await state(page)).toMatchObject({ name: "Pip", pet: "igel", screen: "house" });
  expect((await state(page)).food).toBeGreaterThanOrEqual(before + 1);
  await expectNoErrors(errors);
});

test("WH-AK-08: Anklopfen bekommt eine Antwort; Brief lesen", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  await page.evaluate(() =>
    (window.__dampf as Hooks).setNeeds({ hunger: 90, energy: 90, fun: 60, clean: 90 }),
  );
  await press(page, "Anklopfen");
  await press(page, "🎵 Spiel etwas vor!");
  await expect.poll(async () => (await state(page)).bubble).toMatch(/spiele dir etwas vor|Jetzt/);
  // einen Spieltag später liegt ein Brief da
  await page.evaluate(() => (window.__dampf as Hooks).advance(400));
  await expect.poll(async () => (await state(page)).unread).toBeGreaterThan(0);
  await press(page, /Briefe/);
  await expect(
    page
      .getByRole("dialog", { name: "Briefe" })
      .getByText(/Hallo!/)
      .first(),
  ).toBeVisible();
  expect((await state(page)).unread).toBe(0);
  await expectNoErrors(errors);
});

test("WH-AK-09: Mobile – Haus und Knöpfe sichtbar, kein Querscrollen", async ({ page }) => {
  test.skip(!isMobile(page), "nur Mobile");
  await open(page);
  await moveIn(page);
  const vw = page.viewportSize()!.width;
  const vh = page.viewportSize()!.height;
  await page.getByRole("button", { name: "Menü" }).tap();
  for (const name of ["Einkaufen", "Geschenk", "Anklopfen", "Ruhe", /Briefe/]) {
    const b = (await page.getByRole("button", { name }).first().boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width).toBeLessThanOrEqual(vw);
    expect(b.y + b.height).toBeLessThanOrEqual(vh);
  }
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
  ).toBeLessThanOrEqual(0);
  await expect(page.locator("canvas").first()).toBeVisible();
});

test("WH-AK-14: Menü-Knopf auf dem Handy, Knopfreihe am Desktop", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  const menu = page.getByRole("button", { name: "Menü" });
  const shop = page.getByRole("button", { name: "Einkaufen" });
  if (!isMobile(page)) {
    await expect(menu).toBeHidden();
    await expect(shop).toBeVisible();
    return;
  }
  await expect(shop).toBeHidden();
  await expect(menu).toBeVisible();
  const vw = page.viewportSize()!.width;
  const vh = page.viewportSize()!.height;
  const m = (await menu.boundingBox())!;
  expect(m.x + m.width).toBeGreaterThan(vw * 0.7);
  expect(m.y + m.height).toBeGreaterThan(vh * 0.8);
  await menu.tap();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  const before = (await state(page)).food;
  await shop.tap();
  await expect(shop).toBeHidden();
  await press(page, "🍰 Kuchen");
  expect((await state(page)).food).toBe(before + 1);
  await press(page, "Schließen");
  // Tipp daneben schließt das Menü
  await menu.tap();
  await expect(shop).toBeVisible();
  await page.mouse.click(vw * 0.3, vh * 0.5);
  await expect(shop).toBeHidden();
  await expectNoErrors(errors);
});

test("WH-AK-16: feinere Bilder für Räume, Möbel, Wichtel und Haustier", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  // 6 Räume, 16 Möbel, Wichtel und Haustier
  await expect.poll(async () => (await state(page)).sprites).toBeGreaterThanOrEqual(24);
  await expect(page.locator("canvas").first()).toBeVisible();
  await expectNoErrors(errors);
});

test("WH-AK-17: Baden auf Bitte, Geschenke einzeln pro Tag", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  // jedes Geschenk einmal am Tag
  await press(page, "Geschenk");
  await press(page, "🧸 Teddy");
  await expect.poll(async () => (await state(page)).bubble).toMatch(/Teddy/);
  await press(page, "Geschenk");
  await expect(page.getByRole("button", { name: "🧸 Teddy" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "📖 Buch" })).toBeEnabled();
  await expect(page.locator(".wh-gifts button")).toHaveCount(19);
  await press(page, "📖 Buch");
  // Baden
  await page.evaluate(() =>
    (window.__dampf as Hooks).setNeeds({ clean: 50, energy: 90, hunger: 90 }),
  );
  await press(page, "Anklopfen");
  await press(page, "🛁 Geh doch baden!");
  await expect.poll(async () => (await state(page)).activity).toBe("baden");
  await expect.poll(async () => (await state(page)).bathing, { timeout: 30_000 }).toBe(true);
  await expectNoErrors(errors);
});

test("WH-AK-20/22: Flugzeuge mit Testdaten, Antippen zeigt Typ, Gesellschaft und Strecke", async ({
  page,
}) => {
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  expect((await state(page)).planes).toBe(0);
  await expect(page.getByText(/Flugdaten: adsb.lol \(ODbL\)/)).toBeHidden();
  await page.evaluate(() =>
    (window.__dampf as Hooks).setFlights({
      live: true,
      runway: "west",
      source: "adsb.lol (ODbL)",
      flights: [
        {
          type: "B748",
          cat: "jumbo",
          phase: "landung",
          track: 233,
          alt: 600,
          airline: "Lufthansa",
          from: { city: "Frankfurt", country: "Deutschland" },
          to: { city: "Düsseldorf", country: "Deutschland" },
        },
      ],
    }),
  );
  await expect.poll(async () => (await state(page)).planes).toBe(1);
  await expect(page.getByText("Flugdaten: adsb.lol (ODbL) · Strecken: adsbdb.com")).toBeVisible();
  const text =
    "Lufthansa · Boeing 747-8 – Landung von Osten · von Frankfurt (Deutschland) nach Düsseldorf (Deutschland)";
  expect((await state(page)).planeTexts).toEqual([text]);
  // es kommt von rechts herein: warten, bis es gut zu sehen ist
  const vw = page.viewportSize()!.width;
  const where = () => page.evaluate(() => (window.__dampf as Hooks).planePoint(0));
  await expect
    .poll(
      async () => {
        const p = await where();
        return !!p && p.x > 40 && p.x < vw - 40;
      },
      { timeout: 20_000 },
    )
    .toBe(true);
  const pt = (await where())!;
  if (isMobile(page)) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
  // WH-AK-22: Fluggesellschaft und Strecke in der Sprechblase
  await expect(page.getByText(`✈️ ${text}`)).toBeVisible();
  // keine Daten → leerer Himmel
  await page.evaluate(() => (window.__dampf as Hooks).setFlights(null));
  await expect.poll(async () => (await state(page)).planes).toBe(0);
  await expect(page.getByText(/Flugdaten: adsb.lol \(ODbL\)/)).toBeHidden();
  await expectNoErrors(errors);
});

test("WH-AK-10: Fokusverlust pausiert", async ({ page }) => {
  await open(page);
  await moveIn(page);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect.poll(async () => (await state(page)).screen).toBe("paused");
  await press(page, "Weiterspielen");
  await expect.poll(async () => (await state(page)).screen).toBe("house");
});

test("WH-AK-11: Lautstärke startet bei 30 %, Stumm bleibt nach Neuladen", async ({ page }) => {
  await open(page);
  await moveIn(page);
  expect((await state(page)).volume).toBeCloseTo(0.3);
  await press(page, "Klang");
  await expect(page.getByText("🎧 Am schönsten mit Kopfhörern.")).toBeVisible();
  await page.getByLabel("Stumm").check();
  expect((await state(page)).muted).toBe(true);
  await reopen(page);
  expect((await state(page)).muted).toBe(true);
});

test("WH-AK-12: Ruhemoment – Laterne heller und dunkler; Bürsten per Halten", async ({ page }) => {
  test.setTimeout(60_000);
  await open(page);
  await moveIn(page);
  await press(page, "Ruhe");
  await press(page, /Ruhemoment/);
  const dlg = page.getByRole("dialog", { name: "Ruhemoment" });
  await expect(dlg).toBeVisible();
  await expect(dlg.getByText("Einatmen")).toBeVisible();
  const l0 = (await state(page)).lantern!;
  await expect
    .poll(async () => (await state(page)).lantern!, { timeout: 6000 })
    .toBeGreaterThan(l0 + 0.3);
  await expect(dlg.getByText("Ausatmen")).toBeVisible({ timeout: 7000 });
  await press(page, "Fertig");
  await expect(dlg).toBeHidden();
  // Haustier bürsten: Knopf 3 s halten
  await press(page, "Ruhe");
  const brush = page.getByRole("button", { name: /Haustier bürsten/ });
  const box = (await brush.boundingBox())!;
  const f0 = (await state(page)).friendship;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect
    .poll(async () => (await state(page)).friendship, { timeout: 6000 })
    .toBeGreaterThan(f0);
  await page.mouse.up();
  await expect.poll(async () => (await state(page)).bubble).toMatch(/das mag es/);
});

test("WH-AK-25: Treppenhaus, Licht an/aus per Lichtschalter, Flugzeuge nachts", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  // müde → er geht ins Schlafzimmer oben und nimmt dabei das Treppenhaus
  await page.evaluate(() =>
    (window.__dampf as Hooks).setNeeds({ energy: 5, hunger: 90, fun: 90, clean: 90 }),
  );
  await expect
    .poll(async () => (await state(page)).stairSteps, { timeout: 40_000 })
    .toBeGreaterThan(0);
  // Nacht
  await page.evaluate(() => (window.__dampf as Hooks).advance(200));
  const tap = async (room: string) => {
    const p = (await page.evaluate((r) => (window.__dampf as Hooks).switchPoint(r), room))!;
    if (isMobile(page)) await page.touchscreen.tap(p.x, p.y);
    else await page.mouse.click(p.x, p.y);
  };
  expect((await state(page)).lights).not.toContain("werkstatt");
  await tap("werkstatt");
  await expect.poll(async () => (await state(page)).lights).toContain("werkstatt");
  await tap("werkstatt");
  await expect.poll(async () => (await state(page)).lights).not.toContain("werkstatt");
  await tap("bad");
  await expect.poll(async () => (await state(page)).lights).toContain("bad");
  await reopen(page);
  // das Bad-Licht bleibt (die Werkstatt kann der Wichtel inzwischen selbst angemacht haben)
  expect((await state(page)).lights).toContain("bad");
  // nachts sind Flugzeuge als Umriss zu sehen und antippbar
  await page.evaluate(() =>
    (window.__dampf as Hooks).setFlights({
      live: true,
      runway: "ost",
      source: "adsb.lol (ODbL)",
      flights: [{ type: "A320", cat: "kurz", phase: "start", track: 53, alt: 800 }],
    }),
  );
  await expect.poll(async () => (await state(page)).planes).toBe(1);
  expect((await state(page)).night).toBe(true);
  const vw = page.viewportSize()!.width;
  const where = () => page.evaluate(() => (window.__dampf as Hooks).planePoint(0));
  await expect
    .poll(
      async () => {
        const p = await where();
        return !!p && p.x > 40 && p.x < vw - 40;
      },
      { timeout: 20_000 },
    )
    .toBe(true);
  const pt = (await where())!;
  if (isMobile(page)) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
  await expect(page.getByText("✈️ Airbus A320 – Start Richtung Osten")).toBeVisible();
  await expectNoErrors(errors);
});

test("WH-AK-26: Bild-Knöpfe, Wichtel im Menü-Knopf, Status unten links", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  const vw = page.viewportSize()!.width;
  const vh = page.viewportSize()!.height;
  const st = (await page.getByRole("status", { name: "So geht es dem Wichtel" }).boundingBox())!;
  expect(st.x).toBeLessThan(vw / 3);
  expect(st.y).toBeGreaterThan(vh / 2);
  expect(st.width).toBeLessThanOrEqual(160);
  if (isMobile(page)) {
    const menu = page.getByRole("button", { name: "Menü" });
    await expect(menu.locator("img")).toHaveAttribute("src", /^data:image\/png/);
    await menu.tap();
  }
  for (const name of ["Einkaufen", "Geschenk", "Anklopfen", "Ruhe", "Briefe"]) {
    const b = page.getByRole("button", { name, exact: true });
    await expect(b).toBeVisible();
    await expect(b).toHaveAttribute("title", name);
    expect((await b.innerText()).replace(/\d/g, "").trim()).not.toMatch(/[A-Za-zÄÖÜäöü]/);
  }
  await expectNoErrors(errors);
});

test("WH-AK-28: Flugzeug antippen kommt ins Flugzeugbuch", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  await page.evaluate(() =>
    (window.__dampf as Hooks).setFlights({
      live: true,
      runway: "west",
      source: "adsb.lol (ODbL)",
      flights: [{ type: "B744", cat: "jumbo", phase: "landung", track: 233, alt: 700 }],
    }),
  );
  const vw = page.viewportSize()!.width;
  const where = () => page.evaluate(() => (window.__dampf as Hooks).planePoint(0));
  await expect
    .poll(
      async () => {
        const p = await where();
        return !!p && p.x > 40 && p.x < vw - 40;
      },
      { timeout: 20_000 },
    )
    .toBe(true);
  const pt = (await where())!;
  if (isMobile(page)) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
  await expect.poll(async () => (await state(page)).bubble).toBe("Neu im Flugzeugbuch: Jumbo!");
  await press(page, "Flugzeugbuch");
  const book = page.getByRole("dialog", { name: "Flugzeugbuch" });
  await expect(book.getByText("1 von 8 gesehen")).toBeVisible();
  await expect(book.getByText("Jumbo", { exact: true })).toBeVisible();
  await press(page, "Schließen");
  await reopen(page);
  await press(page, "Flugzeugbuch");
  await expect(
    page.getByRole("dialog", { name: "Flugzeugbuch" }).getByText("1 von 8 gesehen"),
  ).toBeVisible();
  await expectNoErrors(errors);
});

test("WH-AK-29: Teleskop-Blick vom Dachboden", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  await page.evaluate(() => {
    const h = window.__dampf as Hooks;
    h.setFriendship(20);
    h.setNeeds({ hunger: 90, energy: 90, fun: 50, clean: 90 });
    h.setFlights({
      live: true,
      runway: "west",
      source: "adsb.lol (ODbL)",
      flights: Array.from({ length: 5 }, () => ({
        type: "A320",
        cat: "kurz",
        phase: "ueberflug",
        track: 90,
        alt: 900,
        airline: "Pegasus",
      })),
    });
  });
  await expect.poll(async () => (await state(page)).planes).toBe(1);
  await press(page, "Anklopfen");
  await press(page, "✈️ Schau mal die Flugzeuge!");
  await expect
    .poll(async () => (await state(page)).scope, { timeout: 40_000 })
    .toBe("Airbus A320 · Pegasus");
  await expect(page.getByRole("img", { name: "Teleskop-Blick" })).toBeVisible();
  await expect.poll(async () => (await state(page)).bubble).toMatch(/^Durchs Teleskop:/);
  // fertig beobachtet → Blick schließt sich
  await page.evaluate(() => (window.__dampf as Hooks).advance(30));
  await expect.poll(async () => (await state(page)).scope).toBe("");
  await expectNoErrors(errors);
});

test("WH-AK-30: Computer auf dem Dachboden zeigt die Flugtafel", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  expect((await state(page)).desk).toBe(false);
  // seit 1.15 ist der Knopf auch ohne Dachboden da und öffnet die Tafel (WH-AK-37)
  await press(page, "💻 Computer");
  await expect(page.getByRole("dialog", { name: "Flugtafel Düsseldorf" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Flugtafel Düsseldorf" })).toBeHidden();
  const now = Date.now();
  const row = (min: number, status: string, city: string, flight = "EW 9542") => ({
    time: now + min * 60_000,
    code: "EW",
    airline: "Eurowings",
    flight,
    city,
    type: "A320",
    typeName: "Airbus A320",
    status,
  });
  const reply = (flight: string) => ({
    live: true,
    at: now,
    arrivals: [row(-2, "gelandet", "Palma"), row(6, "im Anflug", "London", flight)],
    departures: [row(3, "rollt zur Bahn", "Berlin")],
    source: "test",
  });
  await page.evaluate((r) => {
    const h = window.__dampf as Hooks;
    h.setFriendship(20);
    h.setBoard(r);
  }, reply("BA 932"));
  await expect.poll(async () => (await state(page)).desk).toBe(true);
  const pt = (await page.evaluate(() => (window.__dampf as Hooks).deskPoint()))!;
  if (isMobile(page)) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
  const board = page.getByRole("dialog", { name: "Flugtafel Düsseldorf" });
  await expect(board).toBeVisible();
  expect((await state(page)).board).toBe(true);
  await expect(board.getByText("🛬 Ankünfte")).toBeVisible();
  await expect(board.getByText("🛫 Abflüge")).toBeVisible();
  const arr = board.locator('[data-side="arr"] tbody tr');
  await expect(arr).toHaveCount(2);
  await expect(arr.first().locator(".wh-badge-air")).toHaveText("EW");
  await expect(arr.first().locator(".f")).toHaveAttribute("aria-label", "EW 9542");
  await expect(arr.first().locator(".c")).toHaveAttribute("aria-label", "Palma");
  await expect(arr.first().locator(".p")).toHaveText("Airbus A320");
  await expect(arr.first().locator(".s")).toHaveText("gelandet");
  await expect(board.locator('[data-side="dep"] tbody tr .s')).toHaveText("rollt zur Bahn");
  const box = (await board.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
  expect(box.height).toBeGreaterThanOrEqual(vp.height - 1);
  // neue Flugnummer → Blättchen klappen einmal ruhig um (höchstens 3 Hz)
  await page.evaluate((r) => (window.__dampf as Hooks).setBoard(r), reply("LH 2026"));
  const anim = await board
    .locator(".fl.turn")
    .first()
    .evaluate((e) => {
      const cs = getComputedStyle(e);
      return { dur: parseFloat(cs.animationDuration), count: cs.animationIterationCount };
    });
  expect(anim.dur).toBeGreaterThanOrEqual(1 / 3);
  expect(anim.count).toBe("1");
  await page.evaluate(() => (window.__dampf as Hooks).setBoard(null));
  await expect(board.getByText("📡 Keine Verbindung zum Flughafen")).toBeVisible();
  await board.getByRole("button", { name: "✕ Schließen" }).click();
  await expect(board).toBeHidden();
  expect((await state(page)).board).toBe(false);
  expect((await state(page)).screen).toBe("house");
  // auch über den Knopf
  await press(page, "💻 Computer");
  await expect(board).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(board).toBeHidden();
  await expectNoErrors(errors);
});

test("WH-AK-31: Flugtafel als eigene Seite", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/games/wichtelhaus/flugtafel/?e2e");
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  await expect(page).toHaveTitle("Flugtafel Düsseldorf – Dampf");
  const board = page.getByRole("dialog", { name: "Flugtafel Düsseldorf" });
  await expect(board.getByText("📡 Keine Verbindung zum Flughafen")).toBeVisible();
  const now = Date.now();
  await page.evaluate((r) => (window.__dampf as Hooks).setBoard(r), {
    live: true,
    at: now,
    arrivals: [
      {
        time: now + 60_000,
        code: "TK",
        airline: "Turkish Airlines",
        flight: "TK 1523",
        city: "Istanbul",
        type: "A21N",
        typeName: "Airbus A321neo",
        status: "im Anflug",
      },
    ],
    departures: [],
    source: "test",
  });
  await expect(board.getByText("🛬 Ankünfte")).toBeVisible();
  await expect(board.getByText("🛫 Abflüge")).toBeVisible();
  const arr = board.locator('[data-side="arr"] tbody tr');
  await expect(arr).toHaveCount(1);
  await expect(arr.locator(".wh-badge-air")).toHaveText("TK");
  await expect(arr.locator(".c")).toHaveAttribute("aria-label", "Istanbul");
  await expect(arr.locator(".p")).toHaveText("Airbus A321neo");
  await expect(board.locator('[data-side="dep"] .wh-board-empty')).toHaveText(
    "Gerade ist es ruhig am Flughafen.",
  );
  await expect(board.locator('[data-side="dep"] .wh-board-empty')).toBeVisible();
  const box = (await board.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.width).toBeGreaterThanOrEqual(vp.width - 1);
  expect(box.height).toBeGreaterThanOrEqual(vp.height - 1);
  await hit(page, page.getByRole("link", { name: "← Zum Wichtelhaus" }));
  await expect(page).toHaveURL(/\/games\/wichtelhaus\/$/);
  await expect(page).toHaveTitle("Wichtelhaus – Dampf");
  await expectNoErrors(errors);
  // keine eigene Karte auf der Startseite
  await page.goto("/");
  await expect(page.locator('a[href*="flugtafel"]')).toHaveCount(0);
});

test("WH-AK-32: Flugtafel auf dem Handy zweizeilig", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/games/wichtelhaus/flugtafel/?e2e");
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  const now = Date.now();
  const row = (status: string, city: string, typeName: string) => ({
    time: now + 60_000,
    code: "EW",
    airline: "Eurowings",
    flight: "EW 9542",
    city,
    type: "B38M",
    typeName,
    status,
  });
  await page.evaluate((r) => (window.__dampf as Hooks).setBoard(r), {
    live: true,
    at: now,
    arrivals: [row("im Anflug", "Fuerteventura", "Boeing 737 MAX 8")],
    departures: [row("rollt zur Bahn", "Gran Canaria", "Airbus A321neo")],
    source: "test",
  });
  const board = page.getByRole("dialog", { name: "Flugtafel Düsseldorf" });
  const tr = board.locator('[data-side="dep"] tbody tr');
  await expect(tr).toHaveCount(1);
  const vw = page.viewportSize()!.width;
  const boxes: Record<string, { x: number; y: number; width: number; height: number }> = {};
  for (const c of ["t", "b", "f", "s", "c", "p"])
    boxes[c] = (await tr.locator(`td.${c}`).boundingBox())!;
  const docWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  if (isMobile(page)) {
    for (const b of Object.values(boxes)) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(vw);
    }
    const line1 = boxes.t!.y;
    for (const c of ["b", "f", "s"])
      expect(
        Math.abs(boxes[c]!.y + boxes[c]!.height / 2 - (line1 + boxes.t!.height / 2)),
      ).toBeLessThan(8);
    expect(boxes.c!.y).toBeGreaterThan(line1 + boxes.t!.height / 2);
    expect(boxes.p!.y).toBeGreaterThan(line1 + boxes.t!.height / 2);
    expect(docWidth).toBeLessThanOrEqual(vw);
    for (const s of await board.locator(".wh-board-side").all())
      expect(await s.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    await expect(board.locator("thead").first()).toBeHidden();
  } else {
    // Desktop: einzeilig mit Spaltenköpfen
    for (const c of ["b", "f", "s", "c", "p"])
      expect(
        Math.abs(boxes[c]!.y + boxes[c]!.height / 2 - (boxes.t!.y + boxes.t!.height / 2)),
      ).toBeLessThan(8);
    await expect(board.locator("thead").first()).toBeVisible();
  }
  await expectNoErrors(errors);
});

const tapAt = async (page: Page, p: { x: number; y: number }) =>
  isMobile(page) ? page.touchscreen.tap(p.x, p.y) : page.mouse.click(p.x, p.y);

test("WH-AK-33: Raum antippen zoomt auf den Raum, Licht-Knopf, zurück", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  const p = (await page.evaluate(() => (window.__dampf as Hooks).roomPoint("kueche")))!;
  await tapAt(page, p);
  await expect.poll(async () => (await state(page)).zoomRoom).toBe("kueche");
  await expect.poll(async () => (await state(page)).zoom).toBeGreaterThan(1.5);
  const light = page.getByRole("button", { name: "Licht" });
  const close = page.getByRole("button", { name: "Zurück zum Haus" });
  await expect(light).toBeVisible();
  await expect(close).toBeVisible();
  const lit = (await state(page)).lights.includes("kueche");
  await hit(page, light);
  await expect.poll(async () => (await state(page)).lights.includes("kueche")).toBe(!lit);
  // alles läuft weiter
  const t0 = (await state(page)) as unknown as { t: number };
  await page.waitForTimeout(500);
  expect(((await state(page)) as unknown as { t: number }).t).toBeGreaterThan(t0.t);
  if (isMobile(page)) {
    const noScroll = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(noScroll).toBe(true);
  }
  await hit(page, close);
  await expect.poll(async () => (await state(page)).zoom).toBe(1);
  expect((await state(page)).zoomRoom).toBeNull();
  // Esc schließt ebenso (Desktop)
  if (!isMobile(page)) {
    await tapAt(page, (await page.evaluate(() => (window.__dampf as Hooks).roomPoint("bad")))!);
    await expect.poll(async () => (await state(page)).zoomRoom).toBe("bad");
    await page.keyboard.press("Escape");
    await expect.poll(async () => (await state(page)).zoom).toBe(1);
  }
  // der Lichtschalter schaltet weiter direkt, ohne Raum-Ansicht
  const before = (await state(page)).lights.includes("werkstatt");
  await tapAt(
    page,
    (await page.evaluate(() => (window.__dampf as Hooks).switchPoint("werkstatt")))!,
  );
  await expect.poll(async () => (await state(page)).lights.includes("werkstatt")).toBe(!before);
  expect((await state(page)).zoomRoom).toBeNull();
  expectNoErrors(errors);
});

test("WH-AK-34: leerer Schrank zur Mahlzeit – Beschwerde, 🧺 leuchtet, voll ist voll", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  await page.evaluate(() => {
    const h = window.__dampf as Hooks;
    h.setFood({});
    h.setNeeds({ energy: 90, hunger: 90, fun: 90, clean: 90 });
    h.setTime(0.369); // kurz vor dem Mittagessen
  });
  await expect.poll(async () => (await state(page)).wantsShopping, { timeout: 20_000 }).toBe(true);
  await expect
    .poll(async () => (await state(page)).bubble)
    .toMatch(/Schrank ist leer|Nichts mehr da|einkaufen/i);
  await expect.poll(async () => (await state(page)).glow).toBe(true);
  await press(page, "Einkaufen");
  await press(page, "🍲 Suppe");
  await expect.poll(async () => (await state(page)).glow).toBe(false);
  expect((await state(page)).pantry.suppe).toBe(1);
  await expect(page.getByText("Schrank: 1 von 10")).toBeVisible();
  // voll ist voll
  await page.keyboard.press("Escape");
  await page.evaluate(() => (window.__dampf as Hooks).setFood({ brot: 10 }));
  await press(page, "Einkaufen");
  await expect(page.getByText(/Der Schrank ist voll!/)).toBeVisible();
  await expect(page.getByRole("button", { name: "🍞 Brot" })).toBeDisabled();
  expectNoErrors(errors);
});

test("WH-AK-35: Unter der Reformationskirche – Wichteltür, Anklopfen, Glocke", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  type Church = {
    church: boolean;
    door: { x: number; y: number; open: boolean } | null;
    doorZoom: number;
    bells: number;
  };
  const st = async () => (await state(page)) as unknown as Church & WhState;
  await expect.poll(async () => (await st()).church).toBe(true);
  expect((await st()).door?.open).toBe(false);
  await press(page, "Anklopfen");
  await expect(page.getByText(/Worum möchtest du/)).toBeVisible();
  await expect.poll(async () => (await st()).doorZoom).toBeGreaterThan(0.5);
  expect((await st()).door?.open).toBe(true);
  expect((await st()).zoom).toBeGreaterThan(1.2);
  await expect.poll(async () => (await st()).doorZoom, { timeout: 10_000 }).toBe(0);
  expect((await st()).zoom).toBe(1);
  // Glocke zur Mittagszeit
  const b0 = (await st()).bells;
  await page.evaluate(() => (window.__dampf as Hooks).setTime(0.355));
  await expect.poll(async () => (await st()).bells, { timeout: 15_000 }).toBe(b0 + 1);
  if (isMobile(page)) {
    const noScroll = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    );
    expect(noScroll).toBe(true);
  }
  expectNoErrors(errors);
});

test("WH-AK-36: Dreimal an die Wichteltür klopfen – niemand da", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  await page.evaluate(() => {
    const h = window.__dampf as Hooks;
    h.setTime(0.3);
    h.setNeeds({ hunger: 90, energy: 90, fun: 90, clean: 90 });
  });
  const tapDoor = async () => {
    const pt = (await page.evaluate(() => (window.__dampf as Hooks).doorPoint()))!;
    if (isMobile(page)) await page.touchscreen.tap(pt.x, pt.y);
    else await page.mouse.click(pt.x, pt.y);
  };
  // zweimal klopfen: nichts außer TOK!
  await tapDoor();
  expect((await state(page)).toks).toBeGreaterThanOrEqual(1);
  await tapDoor();
  await page.waitForTimeout(300);
  expect((await state(page)).activity).not.toBe("tuer");
  // drittes Mal (innerhalb von 5 s): er kommt
  await tapDoor();
  await expect.poll(async () => (await state(page)).bubble).toMatch(/Wer klopft denn da\?/);
  expect((await state(page)).activity).toBe("tuer");
  await expect.poll(async () => (await state(page)).peeking, { timeout: 60_000 }).toBe(true);
  const at = (await state(page)) as unknown as { door: { open: boolean } | null };
  expect(at.door?.open).toBe(true);
  await expect.poll(async () => (await state(page)).zoom).toBeGreaterThan(1.2);
  await expect
    .poll(async () => (await state(page)).bubble, { timeout: 15_000 })
    .toMatch(/Niemand da/);
  await expect.poll(async () => (await state(page)).activity, { timeout: 15_000 }).not.toBe("tuer");
  expect((await state(page)).peeking).toBe(false);
  expectNoErrors(errors);
});

test("WH-AK-37: Benutz den Computer! – Laptop und Dachboden", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  const now = Date.now();
  const reply = {
    live: true,
    at: now,
    arrivals: [
      {
        time: now + 6 * 60_000,
        code: "EW",
        airline: "Eurowings",
        flight: "EW 9542",
        city: "Palma",
        type: "A320",
        typeName: "Airbus A320",
        status: "im Anflug",
      },
    ],
    departures: [],
    source: "test",
  };
  await page.evaluate((r) => {
    const h = window.__dampf as Hooks;
    h.setTime(0.3);
    h.setNeeds({ hunger: 90, energy: 90, fun: 60, clean: 90 });
    h.setFriendship(0);
    h.setBoard(r);
  }, reply);
  // ohne Dachboden: Knopf ist da, er setzt sich im Wohnzimmer an den Laptop
  await press(page, "Anklopfen");
  await press(page, "💻 Benutz den Computer!");
  await expect.poll(async () => (await state(page)).bubble).toMatch(/Flug aus Palma/);
  expect(await state(page)).toMatchObject({ activity: "computer", room: "wohnzimmer" });
  await expect.poll(async () => (await state(page)).laptop, { timeout: 30_000 }).toBe(true);
  // mit Dachboden: oben am Computer
  await page.evaluate(() => (window.__dampf as Hooks).setFriendship(20));
  await press(page, "Anklopfen");
  await press(page, "💻 Benutz den Computer!");
  await expect.poll(async () => (await state(page)).room).toBe("dachboden");
  expect((await state(page)).activity).toBe("computer");
  await expect.poll(async () => (await state(page)).laptop).toBe(false);
  expectNoErrors(errors);
});

test("WH-AK-38: Adventskalender und Weihnachtsbaum", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page, "&datum=2026-12-05");
  await moveIn(page);
  await page.evaluate(() => (window.__dampf as Hooks).setTime(0.3));
  await expect.poll(async () => (await state(page)).advent.calendar).toBe(true);
  expect((await state(page)).advent).toMatchObject({ season: true, gifts: false });
  await press(page, "📅 Adventskalender");
  const cal = page.getByRole("dialog", { name: "Adventskalender" });
  await expect(cal).toBeVisible();
  await expect(cal.getByRole("button", { name: /^Türchen \d+/ })).toHaveCount(24);
  await hit(page, cal.getByRole("button", { name: "Türchen 6", exact: true }));
  await expect.poll(async () => (await state(page)).bubble).toMatch(/Noch nicht – erst am 6\./);
  expect((await state(page)).advent.open).toEqual([]);
  await hit(page, cal.getByRole("button", { name: "Türchen 5", exact: true }));
  await expect.poll(async () => (await state(page)).advent.open).toEqual([5]);
  await expect(
    page.getByRole("dialog", { name: "Adventskalender" }).getByRole("button", {
      name: "Türchen 5 (offen)",
    }),
  ).toBeVisible();
  await reopen(page);
  expect((await state(page)).advent.open).toEqual([5]);
  // Heiligabend: Geschenke unter dem Baum
  await reopen(page, "/games/wichtelhaus/?e2e&datum=2026-12-24");
  await expect.poll(async () => (await state(page)).advent.gifts).toBe(true);
  // Februar: kein Baum, kein Kalender, kein Knopf
  await reopen(page, "/games/wichtelhaus/?e2e&datum=2026-02-01");
  await expect.poll(async () => (await state(page)).screen).toBe("house");
  expect((await state(page)).advent).toMatchObject({ season: false, calendar: false });
  await expect(page.getByRole("button", { name: "📅 Adventskalender" })).toBeHidden();
  expectNoErrors(errors);
});

test("WH-AK-39: Mehrere Wichtelhäuser", async ({ page }) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page, "Pip");
  // Neuladen → Startbildschirm mit einer Karte
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!window.__dampf), { timeout: 60_000 }).toBe(true);
  await expect.poll(async () => (await state(page)).screen).toBe("houses");
  const list = page.getByRole("dialog", { name: "Wichtelhäuser" });
  await expect(list.getByRole("button", { name: "Pip öffnen" })).toBeVisible();
  // zweites Haus
  await hit(page, list.getByRole("button", { name: "➕ Neues Wichtelhaus" }));
  await moveIn(page, "Mo");
  expect((await state(page)).name).toBe("Mo");
  // 🏠 Häuser zeigt beide, Pip öffnen
  await press(page, "🏠 Häuser");
  await expect.poll(async () => (await state(page)).screen).toBe("houses");
  await expect(list.getByRole("button", { name: /öffnen$/ })).toHaveCount(2);
  await hit(page, list.getByRole("button", { name: "Pip öffnen" }));
  await expect.poll(async () => (await state(page)).name).toBe("Pip");
  // Mo ausziehen lassen – mit Nachfrage
  await press(page, "🏠 Häuser");
  await hit(page, list.getByRole("button", { name: "Mo ausziehen" }));
  await expect(page.getByText(/Soll Mo wirklich ausziehen\?/)).toBeVisible();
  await hit(page, page.getByRole("button", { name: "Ja, ausziehen" }));
  await expect(list.getByRole("button", { name: /öffnen$/ })).toHaveCount(1);
  // nach Neuladen bleibt die Liste
  await reopen(page);
  expect((await state(page)).name).toBe("Pip");
  expectNoErrors(errors);
});

test("WH-AK-40: Stadtbummel", async ({ page }) => {
  test.setTimeout(150_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  await page.evaluate(() => {
    const h = window.__dampf as Hooks;
    h.setTime(0.3);
    h.setNeeds({ hunger: 90, energy: 90, fun: 60, clean: 90 });
  });
  await press(page, "Anklopfen");
  await press(page, "🏙️ Geh in die Stadt!");
  const s = (await state(page)).bubble;
  // an Regentagen sagt er freundlich Nein
  if (/Regen/.test(s)) {
    expect((await state(page)).activity).not.toBe("stadt");
    expectNoErrors(errors);
    return;
  }
  expect((await state(page)).activity).toBe("stadt");
  await expect.poll(async () => (await state(page)).outside, { timeout: 60_000 }).toBe(true);
  expect((await state(page)).follow).toBe(true);
  await expect.poll(async () => (await state(page)).zoom).toBeGreaterThan(1.2);
  await expect
    .poll(async () => (await state(page)).bubble, { timeout: 30_000 })
    .toMatch(/Brezeln|Kreisel/);
  await expect
    .poll(async () => (await state(page)).activity, { timeout: 40_000 })
    .not.toBe("stadt");
  expect((await state(page)).outside).toBe(false);
  await expect.poll(async () => (await state(page)).bubble).toMatch(/Wieder da!/);
  expectNoErrors(errors);
});

test("WH-AK-41: Wichtel-Mädchen beim Einzug, bleibt nach Neuladen", async ({ page }) => {
  const errors = trackErrors(page);
  await open(page);
  await page.getByLabel("Name des Wichtels").fill("Lina");
  await press(page, "👧 Wichtel-Mädchen");
  await expect(page.getByRole("button", { name: "👧 Wichtel-Mädchen" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await press(page, "Igel");
  await press(page, "Einziehen!");
  await expect.poll(async () => (await state(page)).screen).toBe("house");
  expect((await state(page)).girl).toBe(true);
  await reopen(page);
  expect((await state(page)).girl).toBe(true);
  expectNoErrors(errors);
});

test("WH-AK-42: Klingeln – DING-DONG! und er kommt an die Tür", async ({ page }) => {
  test.setTimeout(60_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  await page.evaluate(() => {
    const h = window.__dampf as Hooks;
    h.setTime(0.3);
    h.setNeeds({ hunger: 90, energy: 90, fun: 90, clean: 90 });
  });
  expect((await state(page)).girl).toBe(false);
  const pt = (await page.evaluate(() => (window.__dampf as Hooks).bellPoint()))!;
  expect(pt).not.toBeNull();
  if (isMobile(page)) await page.touchscreen.tap(pt.x, pt.y);
  else await page.mouse.click(pt.x, pt.y);
  expect((await state(page)).dings).toBe(1);
  await expect.poll(async () => (await state(page)).bubble).toMatch(/Wer klingelt denn da\?/);
  expect((await state(page)).activity).toBe("tuer");
  expectNoErrors(errors);
});

test("WH-AK-44: Flugzeugmodell – Belohnung, verschenken, damit spielen", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await open(page);
  await moveIn(page);
  await page.evaluate(() => {
    const h = window.__dampf as Hooks;
    h.setTime(0.3);
    h.setNeeds({ hunger: 90, energy: 90, fun: 90, clean: 90 });
  });
  // vorher kein Modell in der Geschenkliste
  await press(page, "Geschenk");
  await expect(page.locator(".wh-gifts button")).toHaveCount(19);
  await page.keyboard.press("Escape");
  // volles Flugzeugbuch → Belohnung
  await page.evaluate(() => (window.__dampf as Hooks).fillPlaneBook());
  await expect.poll(async () => (await state(page)).bubble).toMatch(/Flugzeugmodell für dich/);
  expect((await state(page)).planeModel).toBe("belohnung");
  await press(page, "Flugzeugbuch");
  await expect(page.getByRole("dialog", { name: "Flugzeugbuch" })).toContainText(
    "Belohnung: Flugzeugmodell",
  );
  await press(page, "Schließen");
  // verschenken
  await press(page, "Geschenk");
  await expect(page.locator(".wh-gifts button")).toHaveCount(20);
  await press(page, "✈️ Flugzeugmodell");
  await expect.poll(async () => (await state(page)).bubble).toMatch(/nur ganz klein/);
  expect((await state(page)).planeModel).toBe("geschenkt");
  await press(page, "Geschenk");
  await expect(page.getByRole("button", { name: /Flugzeugmodell – gehört jetzt/ })).toBeDisabled();
  await page.keyboard.press("Escape");
  // damit spielen
  await press(page, "Anklopfen");
  await press(page, "✈️ Spiel mit dem Flugzeug!");
  await expect.poll(async () => (await state(page)).bubble).toMatch(/Brrrm|Jetzt/);
  if ((await state(page)).activity === "modellflug")
    await expect.poll(async () => (await state(page)).planeFlying, { timeout: 30_000 }).toBe(true);
  // nach Neuladen gehört es ihm weiter
  await reopen(page);
  expect((await state(page)).planeModel).toBe("geschenkt");
  await expectNoErrors(errors);
});
