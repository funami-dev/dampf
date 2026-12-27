/**
 * Baut das Töwerland-Handbuch (Spec Töwerland, „Handbuch (Version 0.15)“):
 *   npm run handbuch -w games/toewerland                 Spielbilder neu aufnehmen, Seite und PDF bauen
 *   npm run handbuch -w games/toewerland -- --ohne-bilder  nur Seite und PDF (Bilder bleiben)
 * Ergebnis in public/handbuch/ (index.html, toewerland-handbuch.pdf, bilder/, schrift/).
 */
import { spawn, execSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Page } from "@playwright/test";
import { format, resolveConfig } from "prettier";
import type { DebugHooks } from "../debug.ts";
import { BILDER, handbuch, type Bild, type GameManifest } from "./inhalt.ts";

const game = join(import.meta.dirname, "../..");
const root = join(game, "../..");
const out = join(game, "public/handbuch");
const PORT = 4398;

mkdirSync(join(out, "bilder"), { recursive: true });
mkdirSync(join(out, "schrift"), { recursive: true });
const fonts = join(root, "node_modules/@fontsource");
copyFileSync(
  join(fonts, "press-start-2p/files/press-start-2p-latin-400-normal.woff2"),
  join(out, "schrift/press-start-2p.woff2"),
);
for (const w of [400, 600])
  copyFileSync(
    join(fonts, `fredoka/files/fredoka-latin-${w}-normal.woff2`),
    join(out, `schrift/fredoka-${w}.woff2`),
  );

if (!process.argv.includes("--ohne-bilder")) await bilder();

const manifest = JSON.parse(readFileSync(join(game, "game.json"), "utf8")) as GameManifest;
const css = readFileSync(join(import.meta.dirname, "handbuch.css"), "utf8");
const { html, stamp } = handbuch(manifest, css);
const htmlFile = join(out, "index.html");
// formatiert, damit `prettier --check` im Lint durchläuft
writeFileSync(htmlFile, await format(html, { ...(await resolveConfig(htmlFile)), parser: "html" }));

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(htmlFile).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForLoadState("networkidle");
await page.pdf({
  path: join(out, "toewerland-handbuch.pdf"),
  printBackground: true,
  preferCSSPageSize: true,
  displayHeaderFooter: true,
  headerTemplate: "<span></span>",
  footerTemplate: `<div style="font:8px sans-serif;color:#777;width:100%;text-align:center">Töwerland – Handbuch · Version ${manifest.version} · Seite <span class="pageNumber"></span> von <span class="totalPages"></span></div>`,
});
await browser.close();
console.log(`✓ Handbuch ${manifest.version} (Stand ${stamp}) in ${out}`);

/** Spielbilder aus dem gebauten Spiel aufnehmen */
async function bilder() {
  execSync("npx vite build", { cwd: game, stdio: "inherit" });
  const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], {
    cwd: game,
    stdio: "ignore",
  });
  const url = `http://localhost:${PORT}/games/toewerland/`;
  for (let i = 0; i < 60; i++) {
    if (
      await fetch(url).then(
        (r) => r.ok,
        () => false,
      )
    )
      break;
    await new Promise((r) => setTimeout(r, 500));
  }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await aufnehmen(page, `${url}?e2e`);
  } finally {
    await browser.close();
    server.kill();
  }
}

async function aufnehmen(page: Page, url: string) {
  type W = { __dampf: DebugHooks };
  /** Debug-Haken des Spiels aufrufen (ohne Funktionen zu übertragen) */
  const call = <K extends keyof DebugHooks>(m: K, ...a: unknown[]) =>
    page.evaluate(
      ([name, args]) => {
        const d = (window as unknown as W).__dampf as unknown as Record<
          string,
          (...x: unknown[]) => unknown
        >;
        return d[name as string]!(...(args as unknown[]));
      },
      [m, a] as const,
    ) as Promise<ReturnType<DebugHooks[K]>>;
  const state = () => call("state");
  const wait = async (ok: () => Promise<boolean>, what: string) => {
    for (let i = 0; i < 100; i++) {
      if (await ok()) return;
      await page.waitForTimeout(100);
    }
    throw new Error(`Handbuch-Bilder: ${what} klappt nicht`);
  };
  const shot = async (b: Bild) => {
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(out, "bilder", `${b}.jpg`), type: "jpeg", quality: 80 });
    console.log(`  Bild: ${BILDER[b]}`);
  };
  const lookAt = async (x: number, y: number) => {
    await call("view", x, y, 2);
    await wait(async () => {
      const c = (await state()).center;
      return c.x === x && c.y === y;
    }, "Kamera");
  };
  const click = async (p: { x: number; y: number } | null) => {
    if (!p) throw new Error("Handbuch-Bilder: Figur nicht gefunden");
    await page.mouse.click(p.x, p.y);
  };
  const testid = (id: string) => page.getByTestId(id);

  await page.goto(url);
  await wait(() => call("ready"), "Laden");
  await shot("start");

  await testid("start-neu").click();
  await testid("neu-los").click();
  await testid("tempo-0").click();

  // Einheimische auf dem Weg zur Arbeit (7:55 Uhr)
  await call("skip", 115);
  await wait(async () => (await state()).visibleLocals.length > 0, "Einheimische");
  const v = (await state()).visibleLocals[0]!;
  await lookAt(Math.round(v.x), Math.round(v.y));
  await click(await call("localClient", v.id));
  await testid("info").waitFor();
  await shot("einheimisch");
  await testid("info-zu").click();

  // Fahrplan mit Vorschlag
  await testid("fahrplan-knopf").click();
  await testid("fahrplan-vorschlag").click();
  await shot("fahrplan");
  await testid("fahrplan-zu").click();

  // ein Gast auf der Insel
  // ersten sichtbaren Gast suchen, Bildschirmpunkt in eine Kachel umrechnen, dorthin schauen
  let id: number | undefined;
  for (let i = 0; i < 900 && id === undefined; i++) {
    await call("skip", 2);
    id = (await state()).visibleGuests[0];
  }
  if (id === undefined) throw new Error("Handbuch-Bilder: kein Gast zu sehen");
  const { center } = await state();
  const o = await call("tileToClient", center.x, center.y);
  const ex = await call("tileToClient", center.x + 1, center.y);
  const ey = await call("tileToClient", center.x, center.y + 1);
  const p0 = (await call("guestClient", id))!;
  const [ax, ay, bx, by] = [ex.x - o.x, ex.y - o.y, ey.x - o.x, ey.y - o.y];
  const [dx, dy] = [p0.x - o.x, p0.y - o.y];
  const det = ax * by - bx * ay;
  await lookAt(
    Math.round(center.x + (dx * by - bx * dy) / det),
    Math.round(center.y + (ax * dy - dx * ay) / det),
  );
  const g = await call("guestClient", id);
  await click(g);
  await testid("info").waitFor();
  await shot("gast");
  await testid("info-zu").click();

  // die Zeitung am Ende der ersten Woche
  await call("skip", 7 * 1440 - (await state()).minute + 1);
  await testid("zeitung").waitFor();
  await shot("zeitung");
  await testid("zeitung-zu").click();

  // der Ort mit Kopfzeile und Balken
  await lookAt(616, 82);
  await shot("ort");

  await testid("balken-gaeste").click();
  await testid("balken-gruende").waitFor();
  await shot("balken");
  await testid("balken-gaeste").click();

  await testid("geld-knopf").click();
  await testid("geld").waitFor();
  await shot("geld");
  await testid("geld-zu").click();

  // Bauen: Wohnhaus mit grüner Vorschau
  const site = (await call("houseSite"))!;
  await lookAt(site.x, site.y);
  await testid("gruppe-haeuser").click();
  await testid("bau-wohnhaus").click();
  const c = await call("tileToClient", site.x, site.y);
  await page.mouse.move(c.x, c.y);
  await shot("bauen");
  await page.keyboard.press("Escape");

  // Läden und Leuchtturm im Ort
  let first: { x: number; y: number } | null = null;
  await testid("gruppe-ort").click();
  for (const kind of ["spielzeugladen", "blumenladen", "restaurant", "apotheke", "leuchtturm"]) {
    const s = (await call("houseSite"))!;
    first ??= s;
    await lookAt(s.x, s.y);
    await testid(`bau-${kind}`).click();
    const p = await call("tileToClient", s.x, s.y);
    await page.mouse.click(p.x, p.y);
  }
  await page.keyboard.press("Escape");
  await lookAt(first!.x, first!.y);
  await shot("laeden");

  // die Ansicht Norddeich
  await call("norddeich", true);
  await page.waitForTimeout(800);
  await shot("norddeich");
  await call("norddeich", false);
}
