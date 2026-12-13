import { describe, expect, it } from "vitest";
import { christmas, openDoor, openable, parseYmd, season, xmasGreeting } from "./advent.ts";
import { load, newWichtel, save } from "./wichtel.ts";

const day = (s: string) => parseYmd(s)!;

describe("WH-AK-38: Adventskalender und Weihnachtsbaum", () => {
  it("Zeitraum 1. Dezember bis 6. Januar", () => {
    expect(season(day("2026-11-30"))).toBe(false);
    expect(season(day("2026-12-01"))).toBe(true);
    expect(season(day("2027-01-06"))).toBe(true);
    expect(season(day("2027-01-07"))).toBe(false);
    expect(season(day("2026-02-01"))).toBe(false);
    expect(christmas(day("2026-12-23"))).toBe(false);
    expect(christmas(day("2026-12-24"))).toBe(true);
    expect(christmas(day("2027-01-02"))).toBe(true);
    expect(parseYmd("2026-13-01")).toBeNull();
    expect(parseYmd("quatsch")).toBeNull();
  });

  it("heute und verpasste Türchen gehen auf, spätere nicht; ab 24. alle", () => {
    const t = day("2026-12-05");
    for (let n = 1; n <= 5; n++) expect(openable(t, n)).toBe(true);
    expect(openable(t, 6)).toBe(false);
    for (let n = 1; n <= 24; n++) expect(openable(day("2026-12-24"), n)).toBe(true);
    expect(openable(day("2026-12-24"), 25)).toBe(false);
  });

  it("jedes Türchen nur einmal, Überraschung wirkt, je Jahr neu", () => {
    const w = newWichtel({ name: "Pip", pet: "igel" }, () => 0.2);
    w.needs = { hunger: 50, energy: 80, fun: 50, clean: 80 };
    const t = day("2026-12-05");
    const choc = openDoor(w, t, 1); // Schokolade
    expect(choc.ok).toBe(true);
    expect(w.needs.fun).toBe(65);
    expect(openDoor(w, t, 1).ok).toBe(false);
    expect(w.needs.fun).toBe(65);
    expect(openDoor(w, t, 3).ok).toBe(true); // Plätzchen
    expect(w.needs.hunger).toBe(65);
    const late = openDoor(w, t, 6);
    expect(late).toEqual({ ok: false, text: "Noch nicht – erst am 6.!" });
    expect(w.advent).toEqual({ year: 2026, open: [1, 3] });
    // Januar gehört noch zum Kalender des Vorjahres
    openDoor(w, day("2027-01-02"), 20);
    expect(w.advent.open).toEqual([1, 3, 20]);
    // nächster Advent: neuer Kalender
    openDoor(w, day("2027-12-01"), 1);
    expect(w.advent).toEqual({ year: 2027, open: [1] });
  });

  it("geöffnete Türchen bleiben nach dem Speichern", () => {
    const w = newWichtel({ name: "Pip", pet: "igel" }, () => 0.2);
    openDoor(w, day("2026-12-05"), 5);
    const m = new Map<string, string>();
    const store = {
      get: (k: string) => m.get(k) ?? null,
      set: (k: string, v: string) => void m.set(k, v),
    };
    save(store, w);
    expect(load(store)?.advent).toEqual({ year: 2026, open: [5] });
  });

  it("„Frohe Weihnachten!“ einmal je Weihnachten", () => {
    const w = newWichtel({ name: "Pip", pet: "igel" }, () => 0.2);
    w.activity = { kind: "lesen", room: "wohnzimmer", left: 10 };
    expect(xmasGreeting(w, day("2026-12-23"))).toBeNull();
    expect(xmasGreeting(w, day("2026-12-24"))).toMatch(/Frohe Weihnachten/);
    expect(xmasGreeting(w, day("2026-12-25"))).toBeNull();
  });
});
