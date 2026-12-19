import { describe, expect, it } from "vitest";
import { CATEGORIES } from "./planes.ts";
import {
  STAIR_LIGHT,
  newStairLight,
  stepStairLight,
  BREATH,
  BREATH_CYCLE,
  DEFAULT_VOLUME,
  IDLE_CYCLES,
  MAX_FLASH_HZ,
  MIN_IDLE_CYCLE,
  breathPhase,
  lanternLevel,
} from "./calm.ts";
import {
  ATTIC_AT,
  DAY,
  FLOOR_AFTER_ABSENCE,
  FOODS,
  GIFTS,
  KEY,
  REWARD_TEXT,
  giftChoices,
  giftUsed,
  rewardPlaneModel,
  MAX_FOOD,
  ROOMS,
  activityInfo,
  ask,
  autoLight,
  notePlane,
  toggleLight,
  atticOpen,
  catchUp,
  chooseActivity,
  dayOf,
  foodCount,
  giftedToday,
  giveGift,
  load,
  newWichtel,
  save,
  shop,
  step,
  type Store,
} from "./wichtel.ts";

const fixed = (v: number) => () => v;
const memory = (): Store & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};

describe("WH-AK-01: neuer Wichtel und Speichern", () => {
  it("Name, Mütze, Haustier, Vorliebe; Bedürfnisse bei 80 %", () => {
    const w = newWichtel({ name: "  Pip  ", hat: "#27ae60", pet: "igel" }, fixed(0));
    expect([w.name, w.hat, w.pet, w.trait]).toEqual(["Pip", "#27ae60", "igel", "musik"]);
    expect(Object.values(w.needs)).toEqual([80, 80, 80, 80]);
    expect(newWichtel({}).name).toBe("Wichtel");
    expect(newWichtel({ hat: "#123456" }).hat).toBe("#c0392b");
  });
  it("übersteht Neuladen; kaputte Daten → null", () => {
    const s = memory();
    const w = newWichtel({ name: "Pip", pet: "drache" });
    w.food = { kuchen: 3 };
    save(s, w, 1000);
    const r = load(s)!;
    expect([r.name, r.pet, r.food.kuchen]).toEqual(["Pip", "drache", 3]);
    expect(KEY).toBe("dampf.wichtelhaus.v1");
    for (const bad of ["{", "null", '{"v":2}', '{"v":1,"name":"x","t":1,"needs":{"hunger":"x"}}'])
      expect(load({ get: () => bad, set() {} }), bad).toBeNull();
  });
});

describe("WH-AK-02: Bedürfnisse und eigene Entscheidungen", () => {
  it("sinken mit der Zeit und bleiben zwischen 0 und 100", () => {
    const w = newWichtel({}, fixed(0.5));
    for (let k = 0; k < 5000; k++) step(w, 1, fixed(0.5));
    for (const v of Object.values(w.needs)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });
  it("wählt bei niedrigem Wert die passende Tätigkeit; ohne Vorräte traurig", () => {
    const w = newWichtel({}, fixed(0.5));
    w.t = DAY * 0.3; // Tag
    w.needs = { hunger: 15, energy: 90, fun: 90, clean: 90 };
    expect(chooseActivity(w, fixed(0.5)).kind).toBe("essen");
    w.food = {};
    expect(chooseActivity(w, fixed(0.5)).kind).toBe("traurig");
    w.needs = { hunger: 90, energy: 10, fun: 90, clean: 90 };
    expect(chooseActivity(w, fixed(0.5)).kind).toBe("schlafen");
    w.needs = { hunger: 90, energy: 90, fun: 90, clean: 10 };
    const bad = chooseActivity(w, fixed(0.5));
    expect(bad.kind).toBe("baden");
    expect(bad.room).toBe("bad");
    w.t = DAY * 0.9; // Nacht
    w.needs = { hunger: 90, energy: 70, fun: 90, clean: 90 };
    expect(chooseActivity(w, fixed(0.5)).kind).toBe("schlafen");
  });
  it("Essen verbraucht einen Vorrat und füllt Hunger je Sorte", () => {
    const w = newWichtel({}, fixed(0.5));
    w.t = DAY * 0.3;
    w.food = { suppe: 1 };
    w.needs.hunger = 30;
    w.activity = { kind: "essen", room: "kueche", left: 0.1, food: "suppe" };
    step(w, 0.2, fixed(0.5));
    expect(w.food.suppe).toBe(0);
    expect(w.needs.hunger).toBeCloseTo(30 + FOODS.suppe.hunger, 0);
  });
});

describe("WH-AK-03/04: Einkaufen, Geschenke, Bitten", () => {
  it("höchstens 10 Vorräte", () => {
    const w = newWichtel({});
    w.food = {};
    for (let k = 0; k < 12; k++) shop(w, "brot");
    expect(foodCount(w)).toBe(MAX_FOOD);
    expect(shop(w, "obst")).toBe("Der Schrank ist voll!");
  });
  it("19 Geschenke, jedes einmal pro Spieltag, mit Wirkung; Freundschaft sinkt je weiterem", () => {
    // 19 Geschenke + das Flugzeugmodell als Belohnung (WH-AK-43)
    expect(Object.keys(GIFTS)).toHaveLength(20);
    const w = newWichtel({});
    expect(giftChoices(w)).toHaveLength(19);
    w.friendship = 0;
    expect(giveGift(w, "ball")).toMatch(/Danke/);
    expect(w.friendship).toBeCloseTo(2);
    expect(giveGift(w, "ball")).toMatch(/heute schon bekommen/);
    expect(giftedToday(w, "ball")).toBe(true);
    expect(giveGift(w, "buch")).toMatch(/Danke/);
    expect(w.friendship).toBeCloseTo(3);
    w.needs.clean = 40;
    giveGift(w, "seife");
    expect(w.needs.clean).toBe(70);
    w.needs.hunger = 40;
    giveGift(w, "kakao");
    expect(w.needs.hunger).toBe(55);
    w.t += DAY;
    expect(giftedToday(w, "ball")).toBe(false);
    expect(giveGift(w, "ball")).toMatch(/Danke/);
    expect(w.gifts).toEqual(["ball", "buch", "seife", "kakao"]);
  });
  it("WH-AK-17: Baden auf Bitte", () => {
    const w = newWichtel({});
    w.t = DAY * 0.3;
    w.needs = { hunger: 80, energy: 80, fun: 80, clean: 60 };
    const yes = ask(w, "baden");
    expect(yes.ok).toBe(true);
    expect([w.activity.kind, w.activity.room]).toEqual(["baden", "bad"]);
    for (let k = 0; k < 30; k++) step(w, 1, fixed(0.5));
    expect(w.needs.clean).toBeGreaterThan(95);
    w.needs.clean = 98;
    expect(ask(w, "baden")).toEqual({ ok: false, text: "Ich bin doch ganz sauber!" });
  });
  it("WH-AK-23: Flugzeuge beobachten auf Bitte", () => {
    const w = newWichtel({});
    w.t = DAY * 0.3;
    w.needs = { hunger: 80, energy: 80, fun: 40, clean: 80 };
    w.friendship = 0;
    expect(ask(w, "flugzeuge").ok).toBe(true);
    expect([w.activity.kind, w.activity.room]).toEqual(["flugzeuge", "schlafzimmer"]);
    for (let k = 0; k < 30; k++) step(w, 1, fixed(0.5));
    expect(w.needs.fun).toBeGreaterThan(40);
    w.friendship = ATTIC_AT;
    w.needs.energy = 80;
    ask(w, "flugzeuge");
    expect(w.activity.room).toBe("dachboden");
    w.needs.energy = 10;
    expect(ask(w, "flugzeuge")).toEqual({ ok: false, text: "Jetzt nicht, ich bin so müde …" });
  });
  it("alte Spielstände: Geschenk von heute zählt, neue Felder kommen dazu", () => {
    const s = memory();
    const w = newWichtel({ name: "Pip" });
    const old = { ...w } as Partial<typeof w>;
    delete old.giftsToday;
    old.lastGiftDay = 0;
    s.set(KEY, JSON.stringify(old));
    const r = load(s)!;
    expect(r.giftsToday).toEqual({ day: 0, given: [] });
    expect(giveGift(r, "buch")).toMatch(/Danke/);
  });
  it("Bitten: immer eine Antwort; müde → freundliches Nein", () => {
    const w = newWichtel({});
    w.t = DAY * 0.3;
    w.needs = { hunger: 80, energy: 80, fun: 80, clean: 80 };
    const yes = ask(w, "musik", fixed(0.9));
    expect(yes.ok).toBe(true);
    expect(w.activity.kind).toBe("musik");
    w.needs.energy = 10;
    const no = ask(w, "basteln", fixed(0.1));
    expect(no).toEqual({ ok: false, text: "Jetzt nicht, ich bin so müde …" });
    w.needs.energy = 95;
    expect(ask(w, "schlafen").ok).toBe(false);
    for (const r of [
      "musik",
      "basteln",
      "vorlesen",
      "schlafen",
      "spielen",
      "baden",
      "flugzeuge",
    ] as const)
      expect(ask(w, r).text.length).toBeGreaterThan(5);
  });
});

describe("WH-AK-05: Abwesenheit", () => {
  it("höchstens ein Spieltag läuft nach, nichts unter 20 %", () => {
    const w = newWichtel({}, fixed(0.5));
    w.food = {};
    w.savedAt = 0;
    const t0 = w.t;
    const sim = catchUp(w, 10 * 24 * 3600 * 1000, fixed(0.5));
    expect(sim).toBe(DAY);
    expect(w.t - t0).toBeCloseTo(DAY, 0);
    for (const v of Object.values(w.needs)) expect(v).toBeGreaterThanOrEqual(FLOOR_AFTER_ABSENCE);
  });
});

describe("WH-AK-06: Briefe und Freundschaft", () => {
  it("etwa ein Brief pro Spieltag, passend zum Tag; Dachboden ab Freundschaft 10", () => {
    const w = newWichtel({}, fixed(0.5));
    w.t = DAY * 0.3;
    giveGift(w, "blume");
    for (let k = 0; k < DAY; k++) step(w, 1, fixed(0.5));
    expect(w.letters.length).toBe(1);
    expect(w.letters[0]!.text).toMatch(/Blume/);
    for (let k = 0; k < DAY * 2; k++) step(w, 1, fixed(0.5));
    expect(w.letters.length).toBe(3);
    expect(dayOf(w.t)).toBeGreaterThanOrEqual(3);
    expect(atticOpen(w)).toBe(false);
    w.friendship = ATTIC_AT;
    expect(atticOpen(w)).toBe(true);
    expect(ROOMS.dachboden.floor).toBe(2);
    expect(activityInfo("sterne").room).toBe("dachboden");
  });
});

describe("WH-AK-11/12: Ruhe-Regeln", () => {
  it("Zyklen ≥ 4 s, Atem/Laterne 10 s, Lautstärke startet bei 30 %", () => {
    for (const [k, c] of Object.entries(IDLE_CYCLES)) {
      expect(c, k).toBeGreaterThanOrEqual(MIN_IDLE_CYCLE);
      expect(1 / c).toBeLessThanOrEqual(MAX_FLASH_HZ);
    }
    expect(IDLE_CYCLES.atmen).toBe(10);
    expect(DEFAULT_VOLUME).toBe(0.3);
    expect(newWichtel({}).volume).toBe(0.3);
  });
  it("Laterne: 5 s heller, 5 s dunkler", () => {
    expect(BREATH).toEqual({ inhale: 5, exhale: 5 });
    expect(lanternLevel(0)).toBeCloseTo(0);
    expect(lanternLevel(BREATH.inhale)).toBeCloseTo(1);
    expect(lanternLevel(BREATH_CYCLE)).toBeCloseTo(0);
    expect(lanternLevel(2)).toBeLessThan(lanternLevel(4));
    expect(lanternLevel(7)).toBeLessThan(lanternLevel(6));
    expect(breathPhase(1)).toBe("Einatmen");
    expect(breathPhase(6)).toBe("Ausatmen");
  });
});

describe("WH-AK-24: Licht in jedem Raum", () => {
  it("umschalten, nicht auf dem Dachboden, gespeichert, kaputte Daten → aus", () => {
    const w = newWichtel({}, fixed(0));
    expect(w.lights).toEqual({});
    expect(toggleLight(w, "kueche")).toBe(true);
    expect(toggleLight(w, "bad")).toBe(true);
    expect(toggleLight(w, "bad")).toBe(false);
    expect(toggleLight(w, "dachboden")).toBe(false);
    expect(w.lights).toEqual({ kueche: true });
    const s = memory();
    save(s, w);
    expect(load(s)!.lights).toEqual({ kueche: true });
    const raw = JSON.parse(s.data.get(KEY)!);
    s.data.set(
      KEY,
      JSON.stringify({
        ...raw,
        lights: { kueche: "ja", bad: true, keller: true, dachboden: true },
      }),
    );
    expect(load(s)!.lights).toEqual({ bad: true });
    s.data.set(KEY, JSON.stringify({ ...raw, lights: 5 }));
    expect(load(s)!.lights).toEqual({});
  });
  it("der Wichtel macht nachts Licht an und zum Schlafen aus", () => {
    const w = newWichtel({}, fixed(0));
    const night = DAY * 0.8;
    // tagsüber: nichts
    w.t = DAY * 0.4;
    w.activity = { kind: "lesen", room: "wohnzimmer", left: 10 };
    expect(autoLight(w)).toBeNull();
    expect(w.lights.wohnzimmer).toBeUndefined();
    // nachts im dunklen Raum: an, mit Satz; brennt schon → nichts
    w.t = night;
    expect(autoLight(w)).toBe("Ich mach mal Licht an.");
    expect(w.lights.wohnzimmer).toBe(true);
    expect(autoLight(w)).toBeNull();
    // Dachboden bleibt dunkel
    w.activity = { kind: "sterne", room: "dachboden", left: 10 };
    expect(autoLight(w)).toBeNull();
    // schlafen: Schlafzimmerlicht aus, andere bleiben an
    w.lights.schlafzimmer = true;
    w.activity = { kind: "schlafen", room: "schlafzimmer", left: 10 };
    expect(autoLight(w)).toBe("Licht aus – gute Nacht!");
    expect(w.lights).toEqual({ wohnzimmer: true });
    expect(autoLight(w)).toBeNull();
  });
});

describe("WH-AK-27: Licht im Treppenhaus", () => {
  it("nachts weich an, bleibt 4 s, dann weich aus; tagsüber aus", () => {
    const s = newStairLight();
    expect(stepStairLight(s, true, false, 0.5)).toBe(0); // Tag
    for (let i = 0; i < 4; i++) stepStairLight(s, true, true, 0.25);
    expect(s.level).toBeCloseTo(1);
    // verlassen: 4 s noch an
    for (let t = 0; t < STAIR_LIGHT.hold - 0.01; t += 0.5) {
      stepStairLight(s, false, true, 0.5);
      expect(s.level).toBe(1);
    }
    stepStairLight(s, false, true, 0.5);
    stepStairLight(s, false, true, 0.5);
    expect(s.level).toBeLessThan(1);
    for (let i = 0; i < 4; i++) stepStairLight(s, false, true, 0.5);
    expect(s.level).toBe(0);
  });
});

describe("WH-AK-28: Flugzeugbuch", () => {
  it("neue Sorte einmal vermerkt, gespeichert; kaputte Daten → leer", () => {
    const w = newWichtel({}, fixed(0));
    expect(w.planesSeen).toEqual([]);
    expect(notePlane(w, "jumbo")).toBe(true);
    expect(notePlane(w, "jumbo")).toBe(false);
    expect(notePlane(w, "ufo")).toBe(false);
    expect(notePlane(w, "heli")).toBe(true);
    const s = memory();
    save(s, w);
    expect(load(s)!.planesSeen).toEqual(["jumbo", "heli"]);
    const raw = JSON.parse(s.data.get(KEY)!);
    s.data.set(KEY, JSON.stringify({ ...raw, planesSeen: ["jumbo", "jumbo", "ufo", 3] }));
    expect(load(s)!.planesSeen).toEqual(["jumbo"]);
    s.data.set(KEY, JSON.stringify({ ...raw, planesSeen: "x" }));
    expect(load(s)!.planesSeen).toEqual([]);
  });
});

describe("WH-AK-43: Flugzeugmodell als Belohnung", () => {
  const mem = () => {
    const m = new Map<string, string>();
    return {
      get: (k: string) => m.get(k) ?? null,
      set: (k: string, v: string) => void m.set(k, v),
    };
  };
  it("7 von 8 → kein Modell, mit der 8. Sorte genau einmal", () => {
    const w = newWichtel({});
    w.planesSeen = CATEGORIES.slice(0, -1);
    expect(rewardPlaneModel(w)).toBeNull();
    expect(w.planeModel).toBe("keins");
    expect(giftChoices(w)).not.toContain("flugzeug");
    expect(notePlane(w, CATEGORIES[CATEGORIES.length - 1]!)).toBe(true);
    expect(rewardPlaneModel(w)).toBe(REWARD_TEXT);
    expect(w.planeModel).toBe("belohnung");
    expect(rewardPlaneModel(w)).toBeNull();
    expect(giftChoices(w)).toContain("flugzeug");
  });

  it("gespeichert; alter Spielstand mit vollem Buch bekommt es beim Laden", () => {
    const s = mem();
    const w = newWichtel({});
    w.planesSeen = [...CATEGORIES];
    const old = { ...w } as Partial<typeof w>;
    delete old.planeModel;
    s.set(KEY, JSON.stringify(old));
    const back = load(s)!;
    expect(back.planeModel).toBe("keins");
    expect(rewardPlaneModel(back)).toBe(REWARD_TEXT);
    save(s, back);
    expect(load(s)!.planeModel).toBe("belohnung");
  });

  it("verschenken nur einmal; danach gehört es ihm", () => {
    const w = newWichtel({});
    expect(giveGift(w, "flugzeug")).toMatch(/noch gar nicht/);
    w.planeModel = "belohnung";
    expect(giftUsed(w, "flugzeug")).toBe(false);
    w.needs.fun = 50;
    expect(giveGift(w, "flugzeug")).toMatch(/nur ganz klein/);
    expect(w.planeModel).toBe("geschenkt");
    expect(w.needs.fun).toBe(70);
    expect(w.gifts).toContain("flugzeug");
    expect(giftUsed(w, "flugzeug")).toBe(true);
    w.t += DAY;
    expect(giveGift(w, "flugzeug")).toMatch(/gehört doch schon/);
    expect(giftUsed(w, "flugzeug")).toBe(true);
  });

  it("Spielen nur mit Modell, erhöht den Spaß", () => {
    const w = newWichtel({});
    w.needs = { hunger: 90, energy: 90, fun: 60, clean: 90 };
    expect(ask(w, "modellflug", () => 0).ok).toBe(false);
    w.planeModel = "geschenkt";
    const r = ask(w, "modellflug", () => 0);
    expect(r.ok).toBe(true);
    expect(w.activity.kind).toBe("modellflug");
    expect(w.activity.room).toBe("wohnzimmer");
    const fun = w.needs.fun;
    step(w, activityInfo("modellflug").seconds + 0.1, () => 0.99);
    expect(w.needs.fun).toBeGreaterThan(fun);
    expect(w.today).toContain("Ich habe mein Flugzeugmodell fliegen lassen.");
  });

  it("wählt es manchmal selbst, wenn ihm langweilig ist", () => {
    const w = newWichtel({});
    w.planeModel = "geschenkt";
    w.t = DAY * 0.3;
    w.needs = { hunger: 90, energy: 90, fun: 10, clean: 90 };
    const kinds = new Set<string>();
    for (let i = 0; i < 40; i++) kinds.add(chooseActivity(w, () => i / 40).kind);
    expect(kinds.has("modellflug")).toBe(true);
    const v = newWichtel({});
    v.t = DAY * 0.3;
    v.needs = { ...w.needs };
    for (let i = 0; i < 40; i++)
      expect(chooseActivity(v, () => i / 40).kind).not.toBe("modellflug");
  });
});
