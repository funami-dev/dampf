import { describe, expect, it } from "vitest";
import { applySnap, toSnap } from "./protocol.ts";
import { load, save, type Store } from "./save.ts";
import { EBENEZER } from "./ebenezer.ts";
import {
  addPlayer,
  applySettings,
  burrowOnMap,
  createState,
  defaultSettings,
  ebenezerAt,
  free,
  nearEbenezer,
  setSeason,
  talkEbenezer,
} from "./sim.ts";
import { T, generateWorld, idx, reachable } from "./world.ts";

const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};
function setup(ebenezer: boolean | undefined, year: number | null, seed = 21) {
  const w = generateWorld(seed);
  const s = createState(w);
  const p = addPlayer(w, s, "me", "Kim", "#e74c3c");
  p.landing = 0;
  if (ebenezer !== undefined) applySettings(w, s, { ebenezer });
  setSeason(w, s, year);
  return { w, s, p };
}

describe("WL-AK-111: Welt-Einstellung Ebenezer", () => {
  it("an: auch außerhalb der Weihnachtszeit genau einer, mit denselben Regeln", () => {
    for (const seed of [1, 21, 42]) {
      const { w, s, p } = setup(true, null, seed);
      expect(s.xmas).toBeNull();
      const eb = s.ebAll!.eb!;
      const i = idx(w, eb.x, eb.y);
      expect([T.GRASS, T.FOREST]).toContain(w.terrain[i]);
      expect(reachable(w, true)[i]).toBeTruthy();
      for (let t = 0; t < 200; t += 3) {
        s.total = t;
        const e = ebenezerAt(w, s)!;
        expect(Math.hypot(e.x - (eb.x + 0.5), e.y - (eb.y + 0.5))).toBeLessThanOrEqual(
          EBENEZER.roam + 1,
        );
      }
      expect(free(w, s, eb.x, eb.y)).toBe(true);
      const e = ebenezerAt(w, s)!;
      Object.assign(p, { x: e.x + 1, y: e.y });
      expect(nearEbenezer(w, s, p)).toBe(true);
      expect(talkEbenezer(w, s, p).text).toMatch(/^🎩/);
      // auch in der Weihnachtszeit genau einer (der ganzjährige), nicht neben einem Baum
      setSeason(w, s, 2026);
      const at = s.ebAll!.eb!;
      for (const tr of s.xmas!.trees)
        expect(Math.hypot(tr.x - at.x, tr.y - at.y)).toBeGreaterThanOrEqual(EBENEZER.away);
      expect(ebenezerAt(w, s)).not.toBeNull();
    }
  });

  it("aus: nie, auch nicht in der Weihnachtszeit; ohne Einstellung wie bisher", () => {
    expect(ebenezerAt(setup(false, 2026).w, setup(false, 2026).s)).toBeNull();
    const off = setup(false, 2026);
    expect(ebenezerAt(off.w, off.s)).toBeNull();
    const old = setup(undefined, 2026);
    expect(ebenezerAt(old.w, old.s)).not.toBeNull();
    const oldSummer = setup(undefined, null);
    expect(ebenezerAt(oldSummer.w, oldSummer.s)).toBeNull();
  });

  it("Vorauswahl je nach Datum", () => {
    expect(defaultSettings(2026)).toMatchObject({ ebenezer: true });
    expect(defaultSettings(null)).toMatchObject({ ebenezer: false });
  });

  it("Speichern/Laden und Schnappschuss", () => {
    const { w, s } = setup(true, null);
    const eb = { ...s.ebAll!.eb! };
    const st = memory();
    save(st, 21, s, "me");
    const r = load(st)!;
    expect(r.state.settings).toEqual({ ebenezer: true });
    expect(r.state.ebAll!.eb).toEqual(eb);
    const g = addPlayer(w, s, "gast", "Ben", "#3498db");
    const snap = JSON.parse(JSON.stringify(toSnap(w, s, [g])));
    const gs = createState(w);
    applySnap(gs, snap, "gast", true, w);
    expect(gs.settings).toEqual({ ebenezer: true });
    expect(ebenezerAt(w, gs)).toEqual(ebenezerAt(w, s));
    // aus bleibt aus
    const o = setup(false, 2026);
    save(st, 21, o.s, "me");
    expect(load(st)!.state.settings).toEqual({ ebenezer: false });
    // alte Stände ohne Einstellung
    const raw = JSON.parse(st.get("dampf.waldlager.v1")!);
    delete raw.state.settings;
    st.set("dampf.waldlager.v1", JSON.stringify(raw));
    expect(load(st)!.state.settings).toEqual({});
  });
});

describe("WL-AK-113: Einstellung Hügelhöhle auf der Karte", () => {
  it("an → schon vor dem Fund; aus bzw. alte Welt → erst danach; Vorauswahl aus", () => {
    expect(defaultSettings(null).burrowMap).toBe(false);
    const on = setup(undefined, null);
    applySettings(on.w, on.s, { burrowMap: true });
    expect(burrowOnMap(on.s, on.p)).toBe(true);
    const off = setup(false, null);
    expect(burrowOnMap(off.s, off.p)).toBe(false);
    off.p.burrowSeen = true;
    expect(burrowOnMap(off.s, off.p)).toBe(true);
  });

  it("übersteht Speichern/Laden und Schnappschuss", () => {
    const { w, s, p } = setup(undefined, null);
    applySettings(w, s, { ebenezer: false, burrowMap: true });
    const st = memory();
    save(st, 21, s, "me");
    const r = load(st)!;
    expect(r.state.settings).toEqual({ ebenezer: false, burrowMap: true });
    const g = addPlayer(w, s, "gast", "Ben", "#3498db");
    const snap = JSON.parse(JSON.stringify(toSnap(w, s, [g])));
    const gs = createState(w);
    applySnap(gs, snap, "gast", true, w);
    expect(burrowOnMap(gs, gs.players.gast ?? p)).toBe(true);
  });
});
