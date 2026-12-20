import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import MagazinBox from "./MagazinBox.astro";
import { neuesteZuerst } from "../lib/magazin.ts";

const nr1 = {
  nr: 1,
  datum: "2026-12-20",
  titel: "Tagebuch eines Gestrandeten",
  themen: ["Hilden-Rallye", "Poster"],
  seiten: 16,
};

describe("MagazinBox (Spec 005)", () => {
  it("MAG-AK-06: neueste Ausgabe mit Titelbild, PDF und Archiv-Link", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(MagazinBox, { props: { ausgabe: nr1 } });
    expect(html).toContain("Dampf-Magazin");
    expect(html).toContain("Nr. 1");
    expect(html).toContain("20. Dezember 2026");
    expect(html).toContain("Tagebuch eines Gestrandeten");
    expect(html).toContain('href="/magazin/dampf-01.pdf"');
    expect(html).toContain('src="/magazin/dampf-01.jpg"');
    expect(html).toContain('href="/magazin/"');
  });

  it("ohne Ausgabe entfällt der Kasten", async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(MagazinBox, { props: { ausgabe: undefined } });
    expect(html).not.toContain("Dampf-Magazin");
  });

  it("MAG-AK-08: neueste zuerst", () => {
    expect(neuesteZuerst([nr1, { ...nr1, nr: 3 }, { ...nr1, nr: 2 }]).map((a) => a.nr)).toEqual([
      3, 2, 1,
    ]);
  });
});
