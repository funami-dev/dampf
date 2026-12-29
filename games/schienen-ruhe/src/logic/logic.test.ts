import { describe, expect, it } from "vitest";
import { G_MAX, R_MIN, SEG, Strecke, TEMPO } from "./strecke.ts";
import { ABSCHNITT, HINTEN, LANDSCHAFTEN, VORNE, Welt, abgleich, fenster } from "./welt.ts";
import { Himmel, JAHRESZEIT_S, TAG_S, WERTE, sonnenhoehe, tageslicht } from "./himmel.ts";
import { ORTE, PLAETZE, begrenzen, weg } from "./plaetze.ts";
import { benutzen, neuesAbteil, schritt, SALON_DINGE, TEE_KOCHEN_S } from "./abteil.ts";

describe("SR-AK-01 Strecke", () => {
  it("ist je Seed gleich", () => {
    const a = new Strecke(5);
    const b = new Strecke(5);
    for (const s of [0, 123, 999, 4321]) expect(a.bei(s)).toEqual(b.bei(s));
    expect(new Strecke(6).bei(3000)).not.toEqual(a.bei(3000));
  });
  it("ist stetig, ohne Sprünge und Knicke; sanfte Kurven und Steigungen", () => {
    const st = new Strecke(42);
    let alt = st.bei(0);
    for (let s = 1; s < 20000; s += 1) {
      const p = st.bei(s);
      const d = Math.hypot(p.x - alt.x, p.y - alt.y, p.z - alt.z);
      expect(d).toBeGreaterThan(0.95);
      expect(d).toBeLessThan(1.05);
      expect(Math.abs(p.richtung - alt.richtung)).toBeLessThan(1 / R_MIN + 1e-6);
      expect(Math.abs(p.kruemmung)).toBeLessThanOrEqual(1 / R_MIN + 1e-9);
      expect(Math.abs(p.steigung)).toBeLessThanOrEqual(G_MAX + 1e-9);
      alt = p;
    }
  });
  it("hat Kurven und gerade Stücke", () => {
    const st = new Strecke(7);
    let kurve = 0;
    let gerade = 0;
    for (let s = 0; s < 30000; s += 50) {
      const k = Math.abs(st.bei(s).kruemmung);
      if (k > 0.5 / R_MIN) kurve++;
      if (k < 0.1 / R_MIN) gerade++;
    }
    expect(kurve).toBeGreaterThan(20);
    expect(gerade).toBeGreaterThan(20);
  });
  it("verwirft alte Segmente; Speicher bleibt klein", () => {
    const st = new Strecke(1);
    for (let s = 0; s < 200000; s += 500) {
      st.bei(s + VORNE);
      st.verwerfen(s - HINTEN);
    }
    expect(st.anzahl).toBeLessThan((VORNE + HINTEN) / SEG + 25);
  });
});

describe("SR-AK-02 Abschnitte", () => {
  it("vorne mindestens 1 km, hinten höchstens etwa 1 km", () => {
    for (const s of [0, 50, 1234, 99999]) {
      const { von, bis } = fenster(s);
      expect((bis + 1) * ABSCHNITT - s).toBeGreaterThanOrEqual(VORNE);
      expect(s - von * ABSCHNITT).toBeLessThanOrEqual(HINTEN);
    }
  });
  it("Anzahl bleibt begrenzt, auch nach sehr langer Fahrt", () => {
    const da = new Set<number>();
    for (let s = 0; s < 500000; s += TEMPO * 5) {
      const { neu, weg } = abgleich(da, s);
      for (const i of neu) da.add(i);
      for (const i of weg) da.delete(i);
      expect(da.size).toBeLessThanOrEqual((VORNE + HINTEN) / ABSCHNITT + 2);
    }
    const { von } = fenster(500000);
    expect(Math.min(...da)).toBeGreaterThanOrEqual(von - 1);
  });
});

describe("SR-AK-03 Geschwindigkeit", () => {
  it("ist fest", () => {
    expect(TEMPO).toBeGreaterThan(3);
    expect(TEMPO).toBeLessThan(10);
    expect(Object.isFrozen(TEMPO) || typeof TEMPO === "number").toBe(true);
  });
});

describe("SR-AK-04 Landschaften", () => {
  it("alle Landschaften kommen vor, Wechsel ohne direkte Wiederholung", () => {
    const w = new Welt(3);
    const gesehen = new Set<string>();
    let alt = w.landschaft(0);
    let wechsel = 0;
    for (let i = 0; i < 3000; i++) {
      const l = w.landschaft(i);
      gesehen.add(l);
      if (l !== alt) wechsel++;
      alt = l;
    }
    expect([...gesehen].sort()).toEqual([...LANDSCHAFTEN].sort());
    expect(wechsel).toBeGreaterThan(150);
  });
  it("Übergänge sind fließend (Mischung an Zonenrändern)", () => {
    const w = new Welt(4);
    let misch = 0;
    for (let i = 0; i < 500; i++) if (w.mischung(i).t > 0) misch++;
    expect(misch).toBeGreaterThan(30);
  });
  it("Tunnel nur in Hügeln, Bahnhof nur im Dorf, höchstens eins pro Abschnitt", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const w = new Welt(seed);
      const arten = new Set<string>();
      for (let i = 0; i < 2000; i++) {
        const b = w.besonderes(i);
        if (!b) continue;
        arten.add(b);
        const l = w.landschaft(i);
        if (b === "tunnel") expect(l).toBe("huegel");
        if (b === "bahnhof") expect(l).toBe("dorf");
        if (b === "bruecke" || b === "uebergang") expect(l).not.toBe("dorf");
      }
      expect(arten.size).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("SR-AK-05 Tageszeit", () => {
  it("24 Minuten = 1 Tag", () => {
    const h = new Himmel(9);
    expect(TAG_S).toBe(1440);
    expect(h.stunde(TAG_S)).toBeCloseTo(h.stunde(0));
    expect((h.stunde(60) - h.stunde(0) + 24) % 24).toBeCloseTo(1);
  });
  it("Sonne mittags hoch, nachts unter dem Horizont", () => {
    for (const j of ["fruehling", "sommer", "herbst", "winter"] as const) {
      expect(sonnenhoehe(13, j)).toBeGreaterThan(0.3);
      expect(sonnenhoehe(0, j)).toBeLessThan(0);
      expect(tageslicht(13, j)).toBe(1);
      expect(tageslicht(1, j)).toBe(0);
    }
    expect(tageslicht(19, "sommer")).toBeGreaterThan(tageslicht(19, "winter"));
  });
});

describe("SR-AK-06 Wetter", () => {
  it("wechselt zufällig, sanft, Schnee nur im Winter", () => {
    for (const seed of [1, 2, 3]) {
      const h = new Himmel(seed);
      const arten = new Set<string>();
      let alt = h.werte(0);
      for (let t = 0; t < 6 * 3600; t += 1) {
        const w = h.wetter(t);
        arten.add(w.jetzt);
        if (w.jetzt === "schnee") expect(h.jahreszeit(t)).toBe("winter");
        const v = h.werte(t);
        for (const k of Object.keys(v) as (keyof typeof v)[])
          expect(Math.abs(v[k] - alt[k]), k).toBeLessThan(0.05);
        alt = v;
      }
      expect(arten.size).toBeGreaterThanOrEqual(5);
    }
  });
  it("Sturm hat starken Wind und Regen; Gewitter nur ferner Donner", () => {
    expect(WERTE.sturm.wind).toBe(1);
    expect(WERTE.sturm.regen).toBeGreaterThan(0.7);
    expect(WERTE.gewitter.donner).toBe(1);
  });
  it("Einstellung von Hand gilt", () => {
    const h = new Himmel(1);
    const e = { stunde: 22, wetter: "nebel" as const, jahreszeit: "herbst" as const };
    expect(h.wetter(100, e).jetzt).toBe("nebel");
    expect(h.stunde(100, e)).toBe(22);
    expect(h.jahreszeit(100, e)).toBe("herbst");
  });
});

describe("SR-AK-07 Jahreszeit", () => {
  it("zufällig beim Start, wechselt alle 30 Minuten zur nächsten", () => {
    const starts = new Set<string>();
    for (let s = 0; s < 40; s++) starts.add(new Himmel(s).jahreszeit(0));
    expect(starts.size).toBe(4);
    const h = new Himmel(5);
    const a = h.jahreszeitNr(0);
    expect(h.jahreszeitNr(JAHRESZEIT_S - 1)).toBe(a);
    expect(h.jahreszeitNr(JAHRESZEIT_S)).toBe((a + 1) % 4);
  });
});

describe("SR-AK-08 Plätze", () => {
  it("7 Plätze, Lok nur über den Sims", () => {
    expect(ORTE).toHaveLength(7);
    for (const o of [1, 2, 3, 4, 5] as const) {
      const w = weg(o, 7);
      expect(w.at(-2)).toBe(6);
      expect(w.at(-1)).toBe(7);
    }
    expect(weg(7, 1)).toEqual([6, 1]);
    expect(weg(5, 6)).toEqual([1, 6]);
    expect(weg(3, 3)).toEqual([]);
  });
  it("draußen bleibt die Kamera innerhalb des Geländers", () => {
    for (const o of ORTE) {
      const p = PLAETZE[o];
      if (!p.draussen) continue;
      expect(Math.abs(p.pos[0])).toBeLessThan(p.sicher!);
    }
    const [g, n] = begrenzen(PLAETZE[3], 5, -3);
    expect(g).toBe(PLAETZE[3].gier);
    expect(n).toBe(-0.9);
  });
});

describe("SR-AK-09/13 Innenraum und Lok", () => {
  const u = {
    t: 0,
    landschaft: "wald" as const,
    wetter: "regen" as const,
    jahreszeit: "herbst" as const,
    stunde: 20,
  };
  it("alle Dinge ändern ihren Zustand", () => {
    const a = neuesAbteil();
    for (const d of SALON_DINGE) {
      const vorher = JSON.stringify(a);
      expect(benutzen(a, d, u)).toBe(true);
      expect(JSON.stringify(a), d).not.toBe(vorher);
    }
    expect(a.buch).toContain("Wald");
  });
  it("Tee: kocht, pfeift, fertig", () => {
    const a = neuesAbteil();
    benutzen(a, "tee", u);
    expect(a.tee).toBe("kocht");
    schritt(a, TEE_KOCHEN_S + 1, 1);
    expect(a.tee).toBe("pfeift");
    schritt(a, TEE_KOCHEN_S + 4, 1);
    expect(a.tee).toBe("fertig");
  });
  it("Kohle macht das Feuer heller, Pfeife zählt", () => {
    const a = neuesAbteil();
    a.feuer = 0.5;
    benutzen(a, "kohle", u);
    expect(a.feuer).toBe(1);
    expect(a.rauch).toBeGreaterThan(0);
    benutzen(a, "pfeife", u);
    expect(a.pfiffe).toBe(1);
  });
});
