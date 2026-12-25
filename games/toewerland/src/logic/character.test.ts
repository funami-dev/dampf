import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { World, type HouseKind } from "./build.ts";
import {
  buildCharacter,
  charFactor,
  charLocal,
  charNote,
  charText,
  character,
  characterOf,
} from "./character.ts";
import { localReasons } from "./mood.ts";
import { buildStartTown } from "./start.ts";
import { parseIsland, type IslandMeta } from "./terrain.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));

const house = (kind: HouseKind, x: number, y: number) => ({
  kind,
  x,
  y,
  rooms: kind === "wohnhaus" ? 4 : kind === "hotel" ? 10 : 3,
  rented: kind === "wohnhaus" ? 1 : kind === "hotel" ? 10 : 3,
});

/** Häuser weit auseinander (nicht eng) */
const spread = (kinds: HouseKind[]) => kinds.map((k, i) => house(k, i * 10, 0));

describe("Charakter", () => {
  it("Startort hat Charakter 100", () => {
    const w = new World(map);
    buildStartTown(w);
    expect(character(w)).toEqual({
      value: 100,
      parts: { ferien: 0, hotels: 0, gaeste: 0, eng: 0 },
      bonus: {},
    });
  });

  it("Abzüge nach der Tabelle", () => {
    // 6 Wohnhäuser, 4 Ferienhäuser: 40 % → −20
    const f = characterOf(spread([...Array(6).fill("wohnhaus"), ...Array(4).fill("ferienhaus")]));
    expect(f.parts.ferien).toBe(20);
    // 4 Hotels → ab dem 3. je −5 = −10; dazu Betten je Einheimischem
    const h = characterOf(spread([...Array(20).fill("wohnhaus"), ...Array(4).fill("hotel")]));
    expect(h.parts.hotels).toBe(10);
    // 20 Wohnhäuser: 60 Einheimische, Betten 40 + 80 = 120 → 2 je Einheimischem, kein Abzug
    expect(h.parts.gaeste).toBe(0);
    // ein Wohnhaus, ein Hotel: 3 Einheimische, 22 Betten → 7,33 → −30 (höchstens)
    expect(characterOf(spread(["wohnhaus", "hotel"])).parts.gaeste).toBe(30);
    // Block 3 × 3: das mittlere Haus hat 8 Nachbarn, die Kanten 5, die Ecken 3
    const block = [];
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) block.push(house("wohnhaus", x, y));
    expect(characterOf(block).parts.eng).toBe(5);
    expect(characterOf(block).value).toBe(95);
  });

  it("Wirkung, Hinweise und Laune der Einheimischen", () => {
    expect(charFactor(100)).toBe(1);
    expect(charFactor(50)).toBeCloseTo(0.9);
    expect(charNote(100)).toBe(6);
    expect(charNote(70)).toBe(0);
    expect(charNote(0)).toBe(-10);
    expect(charLocal(80)).toBe(0);
    expect(charLocal(60)).toBe(-5);
    expect(charLocal(40)).toBe(-10);
    expect(charText(-1)).toBe("Charakter −1");
    const w = new World(map);
    buildStartTown(w);
    const h = [...w.houses.values()].find((x) => x.kind === "wohnhaus")!;
    const ctx = { guests: 0, locals: 30, fahrpreis: 40, hafen: 1, env: 100 };
    expect(localReasons(w, h, { ...ctx, char: 45 })).toContainEqual({
      key: "charakter",
      text: "Insel verliert ihren Charakter",
      value: -10,
    });
    expect(localReasons(w, h, { ...ctx, char: 90 }).some((r) => r.key === "charakter")).toBe(false);
    // ein Ferienhaus mehr: 1 von 11 → unter 20 %, keine Änderung
    expect(buildCharacter(w, "ferienhaus", 0, 0, 3)).toBe(0);
    for (let k = 0; k < 3; k++) w.restoreHouse({ ...house("ferienhaus", k * 10, 5) });
    w.version++;
    // 3 von 13 Ferienhäusern = 23 % → −3; eins mehr: 4 von 14 = 29 % → −9,
    // dazu 6 Betten mehr: 64 je 30 Einheimische = 2,13 → −1,3
    expect(character(w).parts.ferien).toBe(3);
    expect(buildCharacter(w, "ferienhaus", 50, 5, 3)).toBe(-7);
  });
});
