// Dampf-Magazin (Spec 005): prüft die gebauten Hefte in apps/portal/public/magazin/
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const out = join(root, "apps/portal/public/magazin");
interface Ausgabe {
  nr: number;
  datum: string;
  titel: string;
  themen: string[];
  seiten: number;
}
const ausgaben = JSON.parse(readFileSync(join(root, "magazin/ausgaben.json"), "utf8")) as Ausgabe[];
const nn = (nr: number) => String(nr).padStart(2, "0");
const norm = (s: string) => s.replace(/\s+/g, " ");
const zahl = (n: number) => n.toLocaleString("de-DE");

describe("MAG-AK-07: Ausgabenliste", () => {
  it("Nummern lückenlos ab 1, jedes Datum ein Sonntag, Seitenzahl durch 4 teilbar", () => {
    expect(ausgaben.map((a) => a.nr).sort((a, b) => a - b)).toEqual(ausgaben.map((_, i) => i + 1));
    for (const a of ausgaben) {
      expect(new Date(`${a.datum}T12:00:00Z`).getUTCDay(), `Nr. ${a.nr}`).toBe(0);
      expect(a.seiten % 4, `Nr. ${a.nr}`).toBe(0);
      expect(a.seiten).toBeGreaterThanOrEqual(4);
      expect(a.titel.length).toBeGreaterThan(0);
    }
  });

  it("zu jeder Ausgabe gibt es PDF und Titelbild", () => {
    for (const a of ausgaben) {
      expect(existsSync(join(out, `dampf-${nn(a.nr)}.pdf`)), `PDF Nr. ${a.nr}`).toBe(true);
      expect(existsSync(join(out, `dampf-${nn(a.nr)}.jpg`)), `Titelbild Nr. ${a.nr}`).toBe(true);
    }
  });
});

for (const a of ausgaben) {
  describe(`Ausgabe ${a.nr}`, async () => {
    const file = join(out, `dampf-${nn(a.nr)}.pdf`);
    const pdf = await getDocumentProxy(new Uint8Array(readFileSync(file)));
    const { totalPages, text } = await extractText(pdf, { mergePages: false });
    const pages = text.map(norm);
    const all = pages.join(" ");
    const links = new Set<string>();
    for (let i = 1; i <= totalPages; i++)
      for (const an of await (await pdf.getPage(i)).getAnnotations())
        if (typeof an.url === "string") links.add(an.url);
    const dir = join(root, "magazin", nn(a.nr));
    const fakten = JSON.parse(readFileSync(join(dir, "fakten.json"), "utf8"));
    const heft = (await import(pathToFileURL(join(dir, "heft.ts")).href)) as {
      INHALT: [number, string][];
      SITE: string;
    };

    it("MAG-AK-01: Seitenzahl wie geplant, höchstens 15 MB", () => {
      expect(totalPages).toBe(a.seiten);
      expect(statSync(file).size).toBeLessThanOrEqual(15 * 1024 * 1024);
    });

    it("MAG-AK-02: jedes Spiel steht drin, mit Link auf seine Seite", () => {
      for (const s of fakten.spiele as { slug: string; titel: string }[]) {
        expect(all, s.titel).toContain(s.titel);
        expect(links, s.slug).toContain(`${heft.SITE}/games/${s.slug}/`);
      }
    });

    it("MAG-AK-03: Seitenzahlen im Inhaltsverzeichnis stimmen", () => {
      for (const [seite, titel] of heft.INHALT) {
        // „Poster: Alle Dampf-Figuren“ → auf dem Poster steht „Alle Dampf-Figuren“
        const kern = titel.includes(": ") ? titel.split(": ").at(-1)! : titel;
        expect(pages[seite - 1], `Seite ${seite}`).toContain(kern);
      }
    });

    it("MAG-AK-04: Zahlen kommen aus fakten.json", () => {
      expect(all).toContain(`${fakten.spiele.length} Spiele`);
      expect(all).toContain(zahl(fakten.updatesGesamt));
      expect(all).toContain(`${fakten.feedback.umgesetzt} Wünsche`);
      if (fakten.hilden) {
        expect(all).toContain(zahl(fakten.hilden.gebaeude));
        expect(all).toContain(zahl(fakten.hilden.baeume));
        expect(all).toContain(zahl(fakten.hilden.haltestellen));
      }
      for (const s of fakten.spiele as { titel: string; version: string }[])
        if (all.includes(s.titel)) expect(all, s.titel).toContain(s.version);
    });

    it("MAG-AK-05: Quellen genannt, keine Feedback-IDs und keine E-Mail-Adressen", () => {
      expect(all).toContain("OpenStreetMap");
      expect(all).toContain("DELFI");
      expect(all).toContain("CC BY 4.0");
      expect(all).not.toMatch(/fb_[a-z0-9]{6,}/);
      expect(all).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    });
  });
}
