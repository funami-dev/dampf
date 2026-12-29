import { describe, expect, it } from "vitest";
import { KATALOG } from "../data/katalog.ts";
import {
  BETRAEGE,
  MARIO_BEREICHE,
  THEMEN,
  aktuell,
  aufloesen,
  aussteigen,
  einloggen,
  fuenfzig,
  gewinn,
  jokerFuenfzig,
  jokerPublikum,
  mischen,
  neuesSpiel,
  publikum,
  rng,
  stufeVon,
  waehle,
  waehlen,
  weiter,
  type Modus,
} from "./quiz.ts";

describe("QM-AK-01/02 Gewinnleiter", () => {
  it("QM-AK-01: 15 Stufen, Sicherheitsstufen 500 und 16.000", () => {
    expect(BETRAEGE).toEqual([
      50, 100, 200, 300, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 125000, 500000, 1000000,
    ]);
    expect(BETRAEGE[4]).toBe(500);
    expect(BETRAEGE[9]).toBe(16000);
  });
  it("QM-AK-02: falsch → letzte Sicherheitsstufe", () => {
    expect(gewinn(0, "falsch")).toBe(0);
    expect(gewinn(4, "falsch")).toBe(0);
    expect(gewinn(5, "falsch")).toBe(500);
    expect(gewinn(9, "falsch")).toBe(500);
    expect(gewinn(10, "falsch")).toBe(16000);
    expect(gewinn(14, "falsch")).toBe(16000);
  });
  it("QM-AK-02: Aussteigen → bisher erreicht; 15 richtig → Million", () => {
    expect(gewinn(0, "aus")).toBe(0);
    expect(gewinn(3, "aus")).toBe(200);
    expect(gewinn(12, "aus")).toBe(64000);
    expect(gewinn(15, "million")).toBe(1000000);
  });
  it("Stufen je Frage", () => {
    expect([1, 3, 4, 6, 7, 9, 10, 12, 13, 15].map(stufeVon)).toEqual([
      1, 1, 2, 2, 3, 3, 4, 4, 5, 5,
    ]);
  });
});

describe("QM-AK-03 50:50", () => {
  it("entfernt genau zwei falsche, nie die richtige", () => {
    for (let s = 0; s < 400; s++) {
      const richtig = s % 4;
      const weg = fuenfzig(richtig, rng(s));
      expect(weg).toHaveLength(2);
      expect(new Set(weg).size).toBe(2);
      expect(weg).not.toContain(richtig);
    }
  });
  it("nur einmal pro Spiel", () => {
    const sp = neuesSpiel(waehle(KATALOG, "mischung", new Set(), rng(1)).fragen, rng(1));
    expect(jokerFuenfzig(sp, rng(2))).toBe(true);
    expect(sp.entfernt).toHaveLength(2);
    expect(jokerFuenfzig(sp, rng(3))).toBe(false);
  });
});

describe("QM-AK-04 Publikum", () => {
  it("ganze Zahlen, Summe 100, entfernte bekommen 0", () => {
    for (let s = 0; s < 500; s++) {
      const r = rng(s);
      const richtig = s % 4;
      const weg = s % 2 ? fuenfzig(richtig, r) : [];
      const nr = (s % 15) + 1;
      const p = publikum(richtig, weg, nr, r);
      expect(p).toHaveLength(4);
      expect(p.every(Number.isInteger)).toBe(true);
      expect(p.reduce((a, b) => a + b, 0)).toBe(100);
      for (const i of weg) expect(p[i]).toBe(0);
    }
  });
  it("bei Stufe 1–2 liegt die richtige Antwort immer allein vorn", () => {
    for (let s = 0; s < 500; s++) {
      const richtig = s % 4;
      const nr = (s % 6) + 1;
      const p = publikum(richtig, s % 3 ? [] : fuenfzig(richtig, rng(s + 9)), nr, rng(s));
      const max = Math.max(...p);
      expect(p[richtig]).toBe(max);
      expect(p.filter((x) => x === max)).toHaveLength(1);
    }
  });
  it("ab Frage 11 irrt das Publikum in etwa 1 von 5 Fällen", () => {
    let irrt = 0;
    const n = 2000;
    for (let s = 0; s < n; s++) {
      const p = publikum(s % 4, [], 11 + (s % 5), rng(s * 7 + 1));
      if (p[s % 4] !== Math.max(...p)) irrt++;
    }
    expect(irrt / n).toBeGreaterThan(0.13);
    expect(irrt / n).toBeLessThan(0.27);
  });
  it("vor Frage 11 irrt es nie; deterministisch je Seed; nur einmal pro Spiel", () => {
    for (let s = 0; s < 300; s++) {
      const p = publikum(s % 4, [], (s % 10) + 1, rng(s));
      expect(p[s % 4]).toBe(Math.max(...p));
    }
    expect(publikum(2, [], 12, rng(42))).toEqual(publikum(2, [], 12, rng(42)));
    const sp = neuesSpiel(waehle(KATALOG, "mischung", new Set(), rng(1)).fragen, rng(1));
    expect(jokerPublikum(sp, rng(5))).toBe(true);
    expect(jokerPublikum(sp, rng(6))).toBe(false);
  });
});

describe("QM-AK-05/11/12 Fragenkatalog", () => {
  const allg = KATALOG.filter((f) => !f.mario);
  const mario = KATALOG.filter((f) => f.mario);
  it("QM-AK-05: mindestens 350 Allgemein- und 75 Mario-Fragen, je Stufe genug", () => {
    expect(allg.length).toBeGreaterThanOrEqual(350);
    expect(mario.length).toBeGreaterThanOrEqual(75);
    for (const st of [1, 2, 3, 4, 5]) {
      expect(allg.filter((f) => f.stufe === st).length).toBeGreaterThanOrEqual(70);
      expect(mario.filter((f) => f.stufe === st).length).toBeGreaterThanOrEqual(15);
    }
  });
  it("QM-AK-05: jede Frage vollständig, 4 verschiedene Antworten, keine doppelten Fragen", () => {
    const ids = new Set<string>();
    const texte = new Set<string>();
    for (const f of KATALOG) {
      expect(f.text.trim().length, f.text).toBeGreaterThan(8);
      expect(f.info.trim().length, f.text).toBeGreaterThan(8);
      expect([1, 2, 3, 4, 5]).toContain(f.stufe);
      const a = [f.richtig, ...f.falsch].map((x) => x.trim().toLowerCase());
      expect(new Set(a).size, f.text).toBe(4);
      expect(a.every((x) => x.length > 0)).toBe(true);
      expect(texte.has(f.text), `doppelt: ${f.text}`).toBe(false);
      texte.add(f.text);
      ids.add(f.id);
    }
    expect(ids.size).toBe(KATALOG.length);
  });
  it("QM-AK-11: 14 Themen, je mindestens 25 (Körper 30), je Thema und Stufe mindestens 4", () => {
    expect(THEMEN).toHaveLength(14);
    for (const t of THEMEN) {
      const fs = allg.filter((f) => f.thema === t);
      expect(fs.length, t).toBeGreaterThanOrEqual(t === "koerper" ? 30 : 25);
      for (const st of [1, 2, 3, 4, 5])
        expect(fs.filter((f) => f.stufe === st).length, `${t}/${st}`).toBeGreaterThanOrEqual(4);
    }
    expect(allg.every((f) => (THEMEN as readonly string[]).includes(f.thema))).toBe(true);
  });
  it("QM-AK-12: Mario-Bereiche; Fragen zum zweiten Film mit Quelle", () => {
    expect(mario.every((f) => (MARIO_BEREICHE as readonly string[]).includes(f.thema))).toBe(true);
    const f2 = mario.filter((f) => f.thema === "film2");
    expect(f2.length).toBeGreaterThan(0);
    expect(f2.every((f) => !!f.quelle && f.quelle.includes("Galaxy"))).toBe(true);
  });
  it("QM-AK-10: keine Sendungsnamen im Katalog", () => {
    for (const f of KATALOG)
      expect(JSON.stringify(f).toLowerCase()).not.toContain("wer wird millionär");
  });
});

describe("QM-AK-06/13 Fragenauswahl", () => {
  const modi: Modus[] = ["mischung", "allgemein", "mario"];
  it("QM-AK-06: Stufe je Frage, keine Wiederholung, Modus wird eingehalten", () => {
    for (const modus of modi)
      for (let s = 0; s < 50; s++) {
        const { fragen } = waehle(KATALOG, modus, new Set(), rng(s));
        expect(fragen).toHaveLength(15);
        expect(new Set(fragen.map((f) => f.id)).size).toBe(15);
        fragen.forEach((f, i) => expect(f.stufe).toBe(stufeVon(i + 1)));
        const m = fragen.filter((f) => f.mario).length;
        if (modus === "mario") expect(m).toBe(15);
        if (modus === "allgemein") expect(m).toBe(0);
        if (modus === "mischung") expect(m).toBe(4);
      }
  });
  it("QM-AK-06: gesehene Fragen kommen erst wieder, wenn eine Stufe aufgebraucht ist", () => {
    let gesehen = new Set<string>();
    const r = rng(9);
    const marioStufe1 = KATALOG.filter((f) => f.mario && f.stufe === 1).length;
    const runden = Math.floor(marioStufe1 / 3);
    const alle: string[] = [];
    for (let k = 0; k < runden; k++) {
      const w = waehle(KATALOG, "mario", gesehen, r);
      gesehen = w.gesehen;
      alle.push(...w.fragen.filter((f) => f.stufe === 1).map((f) => f.id));
    }
    expect(new Set(alle).size).toBe(alle.length);
    // danach geht es von vorn los, ohne Fehler
    const w = waehle(KATALOG, "mario", gesehen, r);
    expect(w.fragen).toHaveLength(15);
  });
  it("QM-AK-13: in der Mischung mindestens 6 verschiedene Themen", () => {
    for (let s = 0; s < 100; s++) {
      const { fragen } = waehle(KATALOG, "mischung", new Set(), rng(s));
      expect(
        new Set(fragen.filter((f) => !f.mario).map((f) => f.thema)).size,
      ).toBeGreaterThanOrEqual(6);
    }
  });
});

describe("QM-AK-07 Antworten gemischt", () => {
  it("richtige Antwort auf allen Plätzen etwa gleich oft", () => {
    const n = [0, 0, 0, 0];
    const r = rng(77);
    for (let k = 0; k < 4000; k++) {
      const g = mischen(KATALOG[k % KATALOG.length]!, r);
      expect(g.antworten[g.richtigIdx]).toBe(g.frage.richtig);
      n[g.richtigIdx]!++;
    }
    for (const x of n) expect(x / 4000).toBeGreaterThan(0.2);
  });
});

describe("Spielablauf", () => {
  const start = (s = 1) =>
    neuesSpiel(waehle(KATALOG, "mischung", new Set(), rng(s)).fragen, rng(s));
  const richtig = (sp: ReturnType<typeof start>) => {
    waehlen(sp, aktuell(sp).richtigIdx);
    einloggen(sp);
    aufloesen(sp);
  };
  it("15 richtige → Million", () => {
    const sp = start();
    for (let i = 0; i < 15; i++) {
      richtig(sp);
      expect(sp.korrekt).toBe(true);
      weiter(sp);
    }
    expect(sp.ende).toEqual({ art: "million", betrag: 1000000 });
  });
  it("falsch bei Frage 7 → 500 €", () => {
    const sp = start(2);
    for (let i = 0; i < 6; i++) {
      richtig(sp);
      weiter(sp);
    }
    waehlen(sp, (aktuell(sp).richtigIdx + 1) % 4);
    einloggen(sp);
    aufloesen(sp);
    expect(sp.korrekt).toBe(false);
    weiter(sp);
    expect(sp.ende).toEqual({ art: "falsch", betrag: 500 });
  });
  it("Aussteigen nach 3 richtigen → 200 €; nach dem Einloggen nicht mehr möglich", () => {
    const sp = start(3);
    for (let i = 0; i < 3; i++) {
      richtig(sp);
      weiter(sp);
    }
    waehlen(sp, 0);
    einloggen(sp);
    expect(aussteigen(sp)).toBe(false);
    aufloesen(sp);
    const sp2 = start(4);
    for (let i = 0; i < 3; i++) {
      richtig(sp2);
      weiter(sp2);
    }
    expect(aussteigen(sp2)).toBe(true);
    weiter(sp2);
    expect(sp2.ende).toEqual({ art: "aus", betrag: 200 });
  });
  it("entfernte Antworten lassen sich nicht wählen", () => {
    const sp = start(5);
    jokerFuenfzig(sp, rng(1));
    expect(waehlen(sp, sp.entfernt[0]!)).toBe(false);
  });
});

describe("QM-AK-04 Publikum und 50:50 zusammen", () => {
  it("erst Publikum, dann 50:50: entfernte 0, Summe bleibt 100", () => {
    for (let s = 0; s < 200; s++) {
      const sp = neuesSpiel(waehle(KATALOG, "mischung", new Set(), rng(s)).fragen, rng(s));
      jokerPublikum(sp, rng(s + 1));
      jokerFuenfzig(sp, rng(s + 2));
      const st = sp.stimmen!;
      expect(st.reduce((a, b) => a + b, 0)).toBe(100);
      for (const i of sp.entfernt) expect(st[i]).toBe(0);
      expect(st[aktuell(sp).richtigIdx]).toBe(Math.max(...st));
    }
  });
});
