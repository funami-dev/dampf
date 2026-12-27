import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { World } from "./build.ts";
import { computeChannel } from "./channel.ts";
import { Fleet } from "./fleet.ts";
import { JOB_REASON, NO_JOB_REASON } from "./locals.ts";
import { GUEST_NOTE_KEYS, LOCAL_TEXT } from "./mood.ts";
import {
  GUEST_SAYS,
  KEEP_ISSUES,
  LOCAL_SAYS,
  News,
  validNews,
  writeIssue,
  type NewsBase,
  type NewsInput,
  type WeekLog,
} from "./news.ts";
import { START_SHIP } from "./ships.ts";
import { buildStartTown } from "./start.ts";
import { parseIsland, type IslandMeta } from "./terrain.ts";
import { NORDERNEY_RIFFGAT as M } from "./tide.ts";

const dir = join(import.meta.dirname, "../../public/data");
const meta = JSON.parse(readFileSync(join(dir, "insel.json"), "utf8")) as IslandMeta;
const buf = readFileSync(join(dir, "insel.bin"));
const map = parseIsland(meta, buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const sill = computeChannel(map).sill;

const week = (o: Partial<WeekLog> = {}): WeekLog => ({
  arrived: 20,
  cancelled: 0,
  maxWait: 0,
  beachFull: 0,
  full: false,
  peak: 30,
  movedIn: [],
  movedOut: [],
  empty: 0,
  freight: 0,
  firstFreight: false,
  ...o,
});
const base = (o: Partial<NewsBase> = {}): NewsBase => ({
  counts: { wohnhaus: 10, hotel: 1, anleger: 1, wege: 50 },
  ships: ["Inselexpress 1"],
  bars: { gaeste: 60, einheimische: 60, umwelt: 90, charakter: 100 },
  record: 40,
  ...o,
});
const input = (o: Partial<NewsInput> = {}): NewsInput => ({
  day: 7,
  bars: [
    { id: "gaeste", value: 62 },
    { id: "einheimische", value: 58 },
    { id: "umwelt", value: 90 },
    { id: "charakter", value: 100 },
  ],
  guests: [
    { id: 4, name: "Anna Weber", reasons: [{ key: "korb", text: "", value: 5 }] },
    { id: 9, name: "Tom Krüger", reasons: [{ key: "warten", text: "", value: -15 }] },
  ],
  locals: [{ id: 2, name: "Ole Janssen", reasons: [{ ...NO_JOB_REASON }] }],
  tides: ["Heute: Hochwasser 10:30, Niedrigwasser 16:40"],
  result: null,
  ...o,
});
const now = (o: Partial<{ counts: Record<string, number>; ships: string[] }> = {}) => ({
  counts: base().counts,
  ships: base().ships,
  ...o,
});

describe("TW-AK-54: Juister Klatschblatt", () => {
  it("TW-AK-62: Meldungen zu leeren Regalen und zur ersten Frachtfahrt", () => {
    expect(writeIssue(1, input(), week({ empty: 2 }), base(), now()).title).toBe(
      "Leere Regale auf Juist!",
    );
    const first = writeIssue(
      1,
      input(),
      week({ firstFreight: true, freight: 12.5 }),
      base(),
      now(),
    );
    expect(first.title).toBe("Die erste Frachtfahrt ist da!");
    expect(JSON.stringify(first)).toContain("12,5 t Waren");
  });

  it("TW-AK-59: Schlagzeile, wenn der Flugplatz neu ist", () => {
    const n = now({ counts: { ...base().counts, flugplatz: 1 } });
    expect(writeIssue(1, input(), week({}), base(), n).title).toBe(
      "Juist hebt ab: Der Flugplatz ist eröffnet!",
    );
  });

  it("Schlagzeile nach Rangfolge: voll → Wegzug → Balken-Absturz → Zuzug → Bau → Rekord → ruhig", () => {
    const title = (w: Partial<WeekLog>, i: Partial<NewsInput> = {}, n = now()) =>
      writeIssue(1, input(i), week(w), base(), n).title;
    const drop = { bars: [{ id: "umwelt" as const, value: 75 }] };
    const built = now({ counts: { ...base().counts, wohnhaus: 13 } });
    expect(title({ full: true, movedOut: ["A"] })).toBe("Juist ist voll!");
    expect(title({ movedOut: ["Ole Janssen", "Eva Peters"] }, drop)).toBe(
      "2 Einheimische ziehen weg",
    );
    expect(title({ movedOut: ["Ole Janssen"] })).toBe("Ole Janssen zieht weg");
    expect(title({ movedIn: ["Eva"] }, drop)).toBe("Umwelt im Sinkflug");
    expect(title({ movedIn: ["Eva", "Jan"] }, {}, built)).toBe("2 neue Insulaner");
    expect(title({}, {}, now({ ships: ["Inselexpress 1", "Töwi 2"] }))).toBe(
      "Neues Schiff: Töwi 2",
    );
    expect(title({}, {}, built)).toBe("3 neue Häuser");
    expect(title({ peak: 41 })).toBe("Gäste-Rekord!");
    expect(title({})).toBe("Ruhige Woche auf Juist");
  });

  it("Meldungen, Stimmen, Balken, Gezeiten und Kasse kommen aus dem Spiel", () => {
    const i = writeIssue(
      3,
      input({ result: -12_000 }),
      week({ cancelled: 6, maxWait: 135, beachFull: 2, movedIn: ["Eva Peters"] }),
      base(),
      now({ counts: { ...base().counts, wohnhaus: 9, ferienhaus: 1, wege: 58 } }),
    );
    expect(i.nr).toBe(3);
    expect(i.date).toBe("Tag 8 · Frühling · Jahr 1");
    expect(i.title).toBe("Neu auf der Insel");
    expect(i.items.length).toBeGreaterThanOrEqual(3);
    expect(i.items.length).toBeLessThanOrEqual(5);
    expect(i.items).toContain("Neu gebaut: 1 Ferienhaus, 8 Wegstücke.");
    expect(i.items).toContain("Abgerissen: 1 Wohnhaus.");
    expect(i.items).toContain("20 Gäste sind diese Woche angereist.");
    expect(i.items).toContain("6 Gäste haben abgesagt: Auf der Fähre war kein Platz.");
    expect(i.items).toContain("Rekord-Wartezeit: Ein Gast wartete 2 Std. 15 Min. am Anleger.");
    expect(i.money).toBe("Kasse: Die Gemeinde macht 12.000 € Verlust.");
    expect(i.tides).toEqual(["Heute: Hochwasser 10:30, Niedrigwasser 16:40"]);
    expect(i.bars.map((b) => `${b.name} ${b.value} ${b.trend}`)).toEqual([
      "Gäste 62 ↑",
      "Einheimische 58 ↓",
      "Umwelt 90 →",
      "Charakter 100 →",
    ]);
    // Stimmen: echte Figur, Satz zum stärksten Grund
    const [g, l] = i.voices;
    expect(["Anna Weber", "Tom Krüger"]).toContain(g!.name);
    expect(g!.text).toBe(g!.name === "Anna Weber" ? GUEST_SAYS.korb![0] : GUEST_SAYS.warten![1]);
    expect(l).toEqual({
      name: "Ole Janssen",
      who: "wohnt auf Juist",
      text: LOCAL_SAYS.keinearbeit![1],
    });
    // ohne Wirtschaft keine Kasse; wenig los → Füllmeldung der Jahreszeit
    const quiet = writeIssue(1, input(), week({ arrived: 0 }), base(), now());
    expect(quiet.money).toBeNull();
    expect(quiet.items.length).toBe(3);
  });

  it("gleicher Stand → gleiche Zeitung; jeder Laune-Grund hat einen Satz", () => {
    const a = writeIssue(5, input(), week(), base(), now());
    const b = writeIssue(5, input(), week(), base(), now());
    expect(a).toEqual(b);
    for (const k of [...GUEST_NOTE_KEYS, "warten"]) expect(GUEST_SAYS[k], k).toBeDefined();
    for (const k of [...Object.keys(LOCAL_TEXT), JOB_REASON.key, NO_JOB_REASON.key])
      expect(LOCAL_SAYS[k], k).toBeDefined();
  });

  it("sammelt die Woche, vergleicht mit der letzten Ausgabe, hebt 8 Ausgaben auf und speichert", () => {
    const world = new World(map);
    buildStartTown(world);
    const fleet = new Fleet(M, sill, world);
    fleet.addShip(START_SHIP);
    const news = new News(world, fleet);
    news.reset();
    news.note({ k: "arrived" });
    news.note({ k: "arrived" });
    news.note({ k: "left", waited: 70 });
    news.note({ k: "day", onIsland: 12, full: false });
    news.note({ k: "in", name: "Eva Peters" });
    const i1 = news.publish(input({ guests: [], locals: [] }));
    expect(i1.title).toBe("Neu auf der Insel");
    expect(i1.items).toContain("Rekord-Wartezeit: Ein Gast wartete 1 Std. 10 Min. am Anleger.");
    expect(i1.items).toContain("2 Gäste sind diese Woche angereist.");
    expect(i1.voices).toEqual([]);
    expect(news.week.arrived).toBe(0);
    // nächste Woche: nichts Neues mehr
    const i2 = news.publish(input());
    expect(i2.nr).toBe(2);
    expect(i2.title).toBe("Ruhige Woche auf Juist");
    for (let k = 0; k < 10; k++) news.publish(input());
    expect(news.issues.length).toBe(KEEP_ISSUES);
    expect(news.latest!.nr).toBe(12);

    const saved = JSON.parse(JSON.stringify(news.save()));
    expect(validNews(saved)).toBe(true);
    const back = new News(world, fleet);
    back.load(saved);
    expect(back.issues).toEqual(news.issues);
    expect(validNews({ ...saved, issues: [{ nr: -1 }] })).toBe(false);
    // alter Spielstand ohne Zeitung: leeres Archiv
    back.load(undefined);
    expect(back.issues).toEqual([]);
  });
});
