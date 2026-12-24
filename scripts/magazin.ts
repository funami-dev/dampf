// Baut eine Ausgabe des Dampf-Magazins als PDF und Titelbild (Spec 005).
//   npm run magazin [-- <Nr>]   (ohne Nummer: die neueste aus magazin/ausgaben.json)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import QRCode from "qrcode";

const root = join(import.meta.dirname, "..");
export const ausgabenFile = join(root, "magazin/ausgaben.json");
const ausgaben = JSON.parse(readFileSync(ausgabenFile, "utf8")) as { nr: number }[];
const nr = Number(process.argv[2] ?? Math.max(...ausgaben.map((a) => a.nr)));
const nn = String(nr).padStart(2, "0");
const dir = join(root, "magazin", nn);
const out = join(root, "apps/portal/public/magazin");
mkdirSync(out, { recursive: true });

const mod = (await import(pathToFileURL(join(dir, "heft.ts")).href)) as {
  heft: (f: unknown, qr: Record<string, string>) => string[];
  SITE: string;
};
const fakten = JSON.parse(readFileSync(join(dir, "fakten.json"), "utf8")) as {
  spiele: { slug: string }[];
};
const qrSvg = (url: string) =>
  QRCode.toString(url, {
    type: "svg",
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#121a26", light: "#ffffff" },
  });
const qr: Record<string, string> = { start: await qrSvg(`${mod.SITE}/`) };
for (const s of fakten.spiele) qr[s.slug] = await qrSvg(`${mod.SITE}/games/${s.slug}/`);

const pages = mod.heft(fakten, qr);
const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Dampf – Das Magazin Nr. ${nr}</title>
<link rel="stylesheet" href="../kit/magazin.css"></head><body>${pages.join("\n")}</body></html>`;
const htmlFile = join(dir, "heft.html");
writeFileSync(htmlFile, html);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
await page.goto(pathToFileURL(htmlFile).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForLoadState("networkidle");
const pdf = join(out, `dampf-${nn}.pdf`);
await page.pdf({ path: pdf, printBackground: true, preferCSSPageSize: true });
await page
  .locator(".page")
  .first()
  .screenshot({ path: join(out, `dampf-${nn}.jpg`), type: "jpeg", quality: 82 });
if (process.argv.includes("--vorschau")) {
  const pdir = join(dir, ".vorschau");
  mkdirSync(pdir, { recursive: true });
  const all = page.locator(".page");
  for (let i = 0; i < (await all.count()); i++)
    await all.nth(i).screenshot({ path: join(pdir, `s${String(i + 1).padStart(2, "0")}.png`) });
}
await browser.close();
console.log(`✓ ${pdf} (${pages.length} Seiten)`);
