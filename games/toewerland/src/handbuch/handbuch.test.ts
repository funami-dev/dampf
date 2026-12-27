import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SLIDERS, SLIDER_IDS, euro, HOUSE_PRICE } from "../logic/balance.ts";
import { INCOMES, INCOME_TEXT } from "../logic/economy.ts";
import { BAR_IDS, BAR_NAME } from "../logic/mood.ts";
import { CARGO_TYPES, PLANE_TYPES, SHIP_TYPES } from "../logic/ships.ts";
import { GROUPS } from "../ui/buildbar.ts";
import { BILDER, STAMP, handbuch, type GameManifest } from "./inhalt.ts";

const game = join(import.meta.dirname, "../..");
const out = join(game, "public/handbuch");
const manifest = JSON.parse(readFileSync(join(game, "game.json"), "utf8")) as GameManifest;
const css = readFileSync(join(import.meta.dirname, "handbuch.css"), "utf8");
const built = handbuch(manifest, css);

describe("TW-AK-53: Handbuch", () => {
  it("Handbuch aktuell: die gebaute Seite passt zu Code und Änderungsprotokoll", () => {
    const file = readFileSync(join(out, "index.html"), "utf8");
    const stamp = STAMP.exec(file)?.[1];
    expect(
      stamp,
      "Das Handbuch ist veraltet: `npm run handbuch -w games/toewerland` ausführen und committen",
    ).toBe(built.stamp);
    expect(existsSync(join(out, "toewerland-handbuch.pdf"))).toBe(true);
    for (const b of Object.keys(BILDER))
      expect(existsSync(join(out, "bilder", `${b}.jpg`))).toBe(true);
  });

  it("Alles erklärt: jedes Werkzeug, jeder Balken, Regler und jede Einnahme kommt vor", () => {
    const text = built.html;
    const missing: string[] = [];
    const need = (s: string) => {
      if (!text.includes(s)) missing.push(s);
    };
    for (const g of GROUPS) {
      need(g.name);
      for (const [, , name] of g.tools) need(name);
    }
    need("Abriss");
    need("Zeitung");
    need("Juister Klatschblatt");
    need("Flugplatz");
    need("Fluglärm");
    need("8 und 20 Uhr");
    // TW-AK-62: Kapitel „Norddeich und Güter“
    need("Norddeich und Güter");
    need("Güterhalle");
    need("Leere Regale");
    need("Frühstück fehlt");
    need("Flugplatz Norddeich");
    for (const id of BAR_IDS) need(BAR_NAME[id]);
    for (const id of SLIDER_IDS) need(SLIDERS[id].name);
    for (const i of INCOMES) need(INCOME_TEXT[i]);
    for (const t of SHIP_TYPES) need(t.name);
    for (const t of PLANE_TYPES) need(t.name);
    for (const t of CARGO_TYPES) need(t.name);
    expect(missing).toEqual([]);
    // TW-AK-56: der alte Zeitungsname kommt nicht mehr vor
    expect(text).not.toContain("Töwer-Kurier");
  });

  it("Zahlen aus dem Code und „Was ist neu“ aus dem Änderungsprotokoll", () => {
    expect(built.html).toContain(euro(HOUSE_PRICE.wohnhaus));
    expect(built.html).toContain(`Stand: Version ${manifest.version}`);
    for (const c of manifest.changelog) {
      expect(built.html).toContain(`Version ${c.version}`);
      for (const item of c.items.slice(0, 1))
        expect(built.html).toContain(item.replace(/&/g, "&amp;").replace(/</g, "&lt;"));
    }
    // eine neue Version ändert den Fingerabdruck
    const other = handbuch({ ...manifest, version: "9.9.9" }, css);
    expect(other.stamp).not.toBe(built.stamp);
  });
});
