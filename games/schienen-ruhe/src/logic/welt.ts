import { hash } from "./strecke.ts";

/**
 * Abschnitte und Landschaften (SR-AK-02/04). Die Welt besteht aus Abschnitten von ABSCHNITT
 * Metern entlang der Strecke. Vorne ist immer mindestens VORNE Meter erzeugt, hinten bleiben
 * höchstens HINTEN Meter stehen.
 */

export const ABSCHNITT = 100;
export const VORNE = 1000;
export const HINTEN = 1000;

/** Bereich der Abschnitts-Nummern, die bei Position s da sein sollen */
export function fenster(s: number): { von: number; bis: number } {
  const von = Math.max(0, Math.floor((s - HINTEN) / ABSCHNITT) + 1);
  const bis = Math.ceil((s + VORNE) / ABSCHNITT);
  return { von, bis };
}

/** Unterschied zwischen vorhandenen und gewünschten Abschnitten */
export function abgleich(da: ReadonlySet<number>, s: number): { neu: number[]; weg: number[] } {
  const { von, bis } = fenster(s);
  const neu: number[] = [];
  for (let i = von; i <= bis; i++) if (!da.has(i)) neu.push(i);
  const weg = [...da].filter((i) => i < von || i > bis);
  return { neu, weg };
}

export type Landschaft = "wiese" | "wald" | "felder" | "huegel" | "see" | "kueste" | "dorf";
export const LANDSCHAFTEN: readonly Landschaft[] = [
  "wiese",
  "wald",
  "felder",
  "huegel",
  "see",
  "kueste",
  "dorf",
];
export type Besonderes = "tunnel" | "bruecke" | "uebergang" | "bahnhof" | null;

/** Zonen: jede ist 6–14 Abschnitte lang (600–1400 m ≈ 2–4 Minuten Fahrt). */
interface Zone {
  von: number;
  bis: number;
  art: Landschaft;
}

export class Welt {
  private zonen: Zone[] = [];
  constructor(readonly seed: number) {}

  private zoneNr(nr: number): Zone {
    while (this.zonen.length <= nr) {
      const k = this.zonen.length;
      const vorher = this.zonen[k - 1];
      const von = vorher ? vorher.bis + 1 : 0;
      const dorf = !!vorher && vorher.art === "dorf";
      const laenge = k === 0 ? 8 : 6 + Math.floor(hash(this.seed, k, 11) * 9);
      let art: Landschaft = k === 0 ? "wiese" : vorher!.art;
      for (let v = 0; art === vorher?.art || (dorf && art === "dorf"); v++)
        art = LANDSCHAFTEN[Math.floor(hash(this.seed, k * 31 + v, 12) * LANDSCHAFTEN.length)]!;
      // Dörfer sind kürzer
      const bis = von + (art === "dorf" ? Math.min(laenge, 6) : laenge) - 1;
      this.zonen.push({ von, bis, art });
    }
    return this.zonen[nr]!;
  }
  private zoneVon(i: number): { zone: Zone; nr: number } {
    // Zonen sind lückenlos und sortiert: bis i erzeugen, dann binär suchen
    while (this.zoneNr(this.zonen.length - 1 < 0 ? 0 : this.zonen.length - 1).bis < i)
      this.zoneNr(this.zonen.length);
    let lo = 0;
    let hi = this.zonen.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (this.zonen[m]!.bis < i) lo = m + 1;
      else hi = m;
    }
    return { zone: this.zonen[lo]!, nr: lo };
  }

  landschaft(i: number): Landschaft {
    return this.zoneVon(i).zone.art;
  }

  /**
   * Übergang: Landschaft am Abschnitt i, die nächste/vorige und ein Mischwert 0..1 an den
   * Zonenrändern (fließende Übergänge über je 1,5 Abschnitte).
   */
  mischung(i: number): { a: Landschaft; b: Landschaft; t: number } {
    const { zone, nr } = this.zoneVon(i);
    const nach = this.zoneNr(nr + 1);
    const randHinten = zone.bis + 1 - i;
    if (randHinten <= 1) return { a: zone.art, b: nach.art, t: 0.5 * (1 - randHinten) + 0.25 };
    if (nr > 0 && i - zone.von < 1) {
      const vor = this.zoneNr(nr - 1);
      return { a: zone.art, b: vor.art, t: 0.25 };
    }
    return { a: zone.art, b: zone.art, t: 0 };
  }

  /** höchstens eine Besonderheit pro Abschnitt, nie übereinander */
  besonderes(i: number): Besonderes {
    if (i < 3) return null;
    const { zone } = this.zoneVon(i);
    const mitte = Math.floor((zone.von + zone.bis) / 2);
    const r = hash(this.seed, i, 13);
    switch (zone.art) {
      case "dorf":
        return i === mitte ? "bahnhof" : null;
      case "huegel":
        // Tunnel: 2 Abschnitte in der Mitte der Hügelzone, wenn die Zone lang genug ist
        return zone.bis - zone.von >= 6 && (i === mitte || i === mitte + 1) ? "tunnel" : null;
      case "wiese":
      case "felder":
        if (i === zone.von + 2 && hash(this.seed, zone.von, 14) < 0.6) return "uebergang";
        if (i === mitte && hash(this.seed, zone.von, 15) < 0.5) return "bruecke";
        return null;
      case "wald":
        return i === mitte && r < 0.6 ? "bruecke" : null;
      default:
        return null;
    }
  }

  /** Seite (+1 links, −1 rechts), auf der in einer Zone das Wasser bzw. der Leuchtturm liegt */
  seite(i: number): 1 | -1 {
    return hash(this.seed, this.zoneVon(i).zone.von, 16) < 0.5 ? 1 : -1;
  }
  /** Anfang und Ende der Zone, zu der Abschnitt i gehört */
  zone(i: number): { von: number; bis: number; art: Landschaft } {
    return { ...this.zoneVon(i).zone };
  }

  /** Ist an Abschnitt i ein Tunnel (für Klang und Licht)? */
  imTunnel(i: number) {
    return this.besonderes(i) === "tunnel";
  }
}
