import { describe, expect, it } from "vitest";
import {
  DAY,
  MAX_FOOD,
  SHOP_LINES,
  chooseActivity,
  ask,
  isNight,
  newWichtel,
  rainy,
  step,
  townWalk,
  type World,
} from "./wichtel.ts";

/** ein trockener Tag, mittags */
function dryDay(w: World) {
  for (let d = 0; d < 20; d++) {
    w.t = d * DAY + DAY * 0.3;
    if (!rainy(w)) return;
  }
}
const fresh = (): World => {
  const w = newWichtel({ name: "Pip", pet: "katze" }, () => 0.3);
  dryDay(w);
  w.needs = { hunger: 90, energy: 90, fun: 50, clean: 90 };
  w.food = {};
  w.activity = { kind: "lesen", room: "wohnzimmer", left: 12 };
  return w;
};

describe("WH-AK-40: Stadtbummel", () => {
  it("tagsüber ja; nachts, bei Regen und sehr müde freundlich nein", () => {
    const w = fresh();
    expect(isNight(w.t)).toBe(false);
    expect(ask(w, "stadt").ok).toBe(true);
    expect(w.activity).toMatchObject({ kind: "stadt", room: "dachboden" });

    const n = fresh();
    n.t += DAY * 0.6; // Nacht
    expect(ask(n, "stadt")).toEqual({ ok: false, text: "Nachts bleibe ich lieber drin." });

    const r = fresh();
    for (let d = 0; d < 20 && !rainy(r); d++) r.t += DAY;
    expect(ask(r, "stadt")).toEqual({ ok: false, text: "Bei dem Regen? Lieber nicht!" });

    const m = fresh();
    m.needs.energy = 10;
    expect(ask(m, "stadt").text).toContain("müde");
    expect(m.activity.kind).toBe("lesen");
  });

  it("aus der Bäckerei bringt er ein Brot mit, Spaß +15, Satz für den Brief", () => {
    const w = fresh();
    w.activity = townWalk(w, () => 0.1);
    expect(w.activity.shop).toBe("baeckerei");
    let said: string | null = null;
    // fester Zufall: danach nicht gleich wieder in die Stadt
    for (let i = 0; i < 1000 && w.activity.kind === "stadt"; i++)
      said = step(w, 0.05, () => 0.5) ?? said;
    expect(said).toMatch(/Brot mitgebracht/);
    expect(w.food.brot).toBe(1);
    expect(w.needs.fun).toBeGreaterThan(50); // 40 s Abnahme (≈ −10) plus 15
    expect(w.today).toContain("Heute war ich in der Stadt bummeln.");
    expect(w.activity.kind).not.toBe("stadt");
  });

  it("voller Schrank: Spielzeugladen, kein Brot", () => {
    const w = fresh();
    w.food = { suppe: MAX_FOOD };
    w.activity = townWalk(w, () => 0.1);
    expect(w.activity.shop).toBe("spielzeug");
    let said: string | null = null;
    // fester Zufall: danach nicht gleich wieder in die Stadt
    for (let i = 0; i < 1000 && w.activity.kind === "stadt"; i++)
      said = step(w, 0.05, () => 0.5) ?? said;
    expect(said).toMatch(/schöner Bummel/);
    expect(w.food.brot ?? 0).toBe(0);
    expect(SHOP_LINES.spielzeug).toContain("Kreisel");
  });

  it("geht ab und zu von selbst", () => {
    const w = fresh();
    w.today = ["schon etwas erlebt"];
    expect(chooseActivity(w, () => 0.05).kind).toBe("stadt");
    expect(chooseActivity(w, () => 0.5).kind).not.toBe("stadt");
  });
});
