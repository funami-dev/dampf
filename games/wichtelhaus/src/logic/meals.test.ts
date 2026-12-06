import { describe, expect, it } from "vitest";
import {
  COMPLAINTS,
  DAY,
  MAX_FOOD,
  MEALS,
  catchUp,
  foodCount,
  load,
  newWichtel,
  save,
  shop,
  step,
  type Store,
  type World,
} from "./wichtel.ts";

const fixed = (v: number) => () => v;
const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
/** einen ganzen Spieltag laufen lassen, Sprechblasen sammeln */
function runDay(w: World, from = 0) {
  w.t = DAY * 3 + from;
  w.lastMeal = 3 * MEALS.length - 1;
  const said: string[] = [];
  for (let s = 0; s < DAY - from; s++) {
    const t = step(w, 1, fixed(0.5));
    if (t) said.push(t);
    // wach halten, damit keine Mahlzeit ausfällt
    if (w.activity.kind === "schlafen")
      w.activity = { kind: "bummeln", room: "wohnzimmer", left: 5 };
    w.needs.energy = 90;
  }
  return said;
}

describe("WH-AK-34: Küchenschrank und fünf Mahlzeiten", () => {
  it("genau fünf Mahlzeiten am Tag, je ein Vorrat", () => {
    const w = newWichtel({}, fixed(0.5));
    w.food = { brot: 4, suppe: 4, kuchen: 2 };
    w.needs.hunger = 100;
    const said = runDay(w);
    const meals = said.filter((t) => /Zeit f/.test(t));
    expect(meals).toEqual(MEALS.map((m) => `${m.icon} ${m.say}`));
    expect(foodCount(w)).toBe(10 - 5);
    // nachmittags lieber Kuchen
    expect(w.food.kuchen).toBe(1);
    for (const v of Object.values(w.needs)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });

  it("schlafend fällt die Mahlzeit aus", () => {
    const w = newWichtel({}, fixed(0.5));
    w.food = { brot: 5 };
    w.t = DAY * 2 + DAY * 0.36;
    w.lastMeal = 2 * MEALS.length + 1;
    w.activity = { kind: "schlafen", room: "schlafzimmer", left: 100 };
    w.needs.energy = 10;
    step(w, DAY * 0.02, fixed(0.5));
    expect(w.food.brot).toBe(5);
    expect(w.activity.kind).toBe("schlafen");
  });

  it("leerer Schrank: Beschwerde, nie zweimal dieselbe; Einkaufen beendet den Hinweis", () => {
    const w = newWichtel({}, fixed(0.5));
    w.food = {};
    w.needs.hunger = 100;
    const said = runDay(w).filter((t) => COMPLAINTS.includes(t));
    expect(said).toHaveLength(5);
    for (let k = 1; k < said.length; k++) expect(said[k]).not.toBe(said[k - 1]);
    expect(w.wantsShopping).toBe(true);
    expect(shop(w, "brot")).toMatch(/Brot/);
    expect(w.wantsShopping).toBe(false);
  });

  it("voll ist voll", () => {
    const w = newWichtel({});
    w.food = { brot: MAX_FOOD };
    expect(shop(w, "obst")).toBe("Der Schrank ist voll!");
    expect(foodCount(w)).toBe(MAX_FOOD);
  });

  it("Abwesenheit verbraucht höchstens fünf Vorräte; Speichern/Laden behält den Stand", () => {
    const w = newWichtel({}, fixed(0.5));
    w.food = { brot: 10 };
    w.savedAt = 0;
    catchUp(w, 10 * DAY * 1000, fixed(0.5));
    expect(10 - foodCount(w)).toBeLessThanOrEqual(5);
    w.wantsShopping = true;
    const st = memory();
    save(st, w);
    const l = load(st)!;
    expect(l.lastMeal).toBe(w.lastMeal);
    expect(l.wantsShopping).toBe(true);
    // ältere Stände: keine Mahlzeiten nachholen
    const old = JSON.parse(st.get("dampf.wichtelhaus.v1")!);
    delete old.lastMeal;
    delete old.wantsShopping;
    st.set("dampf.wichtelhaus.v1", JSON.stringify(old));
    const o = load(st)!;
    expect(o.wantsShopping).toBe(false);
    expect(o.lastMeal).toBe(w.lastMeal);
  });
});
