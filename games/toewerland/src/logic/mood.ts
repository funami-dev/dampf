/**
 * Laune und Balken (Spec Töwerland, „Siebte Stufe: Laune und Balken“). Laune 0–100 aus Gründen;
 * Balken Gäste, Einheimische und Kasse mit Tendenz. Reine Logik ohne Grafik.
 */
import { sizeOf, type House, type World } from "./build.ts";
import type { Economy } from "./economy.ts";
import type { Guest } from "./guests.ts";
import { ENV_TEXT, environment, natureLocal, type EnvPart } from "./env.ts";
import {
  BONUS_TEXT,
  CHAR_TEXT,
  character,
  charLocal,
  partText,
  type CharPart,
} from "./character.ts";

export const MOOD_START = 60;

export interface Reason {
  key: string;
  text: string;
  value: number;
}

/** Gründe, die ein Gast im Lauf seines Aufenthalts sammelt */
export const GUEST_NOTES = {
  strand: "Strandbesuch",
  korb: "Strandkorb gemietet",
  aufsicht: "Badeaufsicht am Strand",
  voll: "Strand war voll",
  weg: "Weg vom Anleger",
  preise: "Preise",
  natur: "Natur",
  charakter: "Inselcharakter",
  rad: "Fahrrad",
  spielzeug: "Im Spielzeugladen gestöbert",
  blumen: "Im Blumenladen gewesen",
  leuchtturm: "Am Leuchtturm gewesen",
  restaurant: "Lecker gegessen",
  flug: "Mit dem Inselflieger gekommen",
  regale: "Leere Regale",
  fruehstueck: "Frühstück fehlt",
} as const;
export type GuestNote = keyof typeof GUEST_NOTES;
export const GUEST_NOTE_KEYS = Object.keys(GUEST_NOTES) as GuestNote[];

export const LOCAL_TEXT = {
  vermietet: "Zimmer im eigenen Haus vermietet",
  nachbarn: "Ferienhäuser/Hotels in der Nähe",
  gaeste: "viele Gäste auf der Insel",
  fahrpreis: "hoher Fahrpreis",
  hafen: "hohe Hafengebühr",
  natur: "Natur leidet",
  charakter: "Insel verliert ihren Charakter",
  apotheke: "Apotheke auf der Insel",
  keineapotheke: "Keine Apotheke auf der Insel",
  blumen: "Blumenladen um die Ecke",
  fluglaerm: "Fluglärm",
} as const;

/** Läden für Einheimische (Stufe 0.17) */
export const APOTHEKE_MOOD = 5;
export const BLUMEN_MOOD = 3;
export const BLUMEN_RANGE = 5;
/** Flugplatz (Stufe 0.18): Wohnhäuser bis 8 Kacheln von der Landebahn hören den Lärm */
export const NOISE_MOOD = 5;
export const NOISE_RANGE = 8;

export const WAIT_TEXT = "Warten am Anleger";

export const clampMood = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
export const moodOf = (reasons: Reason[]) =>
  clampMood(MOOD_START + reasons.reduce((a, r) => a + r.value, 0));

/** Gesicht zur Laune */
export const face = (m: number) => (m >= 65 ? "😊" : m >= 40 ? "😐" : "☹️");

/** „Strandkorb gemietet +5“ */
export const reasonText = (r: Reason) => `${r.text} ${r.value > 0 ? "+" : "−"}${Math.abs(r.value)}`;

/** Wert für das Warten am Anleger: −5 je angefangene Stunde, höchstens −30 */
export const waitValue = (minutes: number) =>
  minutes > 0 ? -Math.min(30, 5 * Math.ceil(minutes / 60)) : 0;

/** Wert für den Weg vom Anleger zur Unterkunft (Kacheln) */
export function wayValue(tiles: number): number {
  if (tiles <= 20) return 5;
  if (tiles > 60) return -10;
  if (tiles > 40) return -5;
  return 0;
}

/** Wert für die Preise aus dem Preisfaktor */
export const priceValue = (factor: number) =>
  Math.max(-20, Math.min(20, Math.round((factor - 1) * 40)));

export function guestReasons(g: Guest): Reason[] {
  const out: Reason[] = [];
  for (const k of GUEST_NOTE_KEYS) {
    const v = g.notes[k];
    if (v) out.push({ key: k, text: GUEST_NOTES[k], value: v });
  }
  const w = waitValue(g.waited);
  if (w) out.push({ key: "warten", text: WAIT_TEXT, value: w });
  return out;
}

export const guestMood = (g: Guest) => moodOf(guestReasons(g));

/** Gäste, die gerade auf der Insel sind (nicht in Norddeich, nicht auf der Fähre) */
export const onIsland = (g: Guest) => g.state !== "norddeich" && g.state !== "faehre";

/** Lage für die Laune der Einheimischen */
export interface LocalContext {
  guests: number;
  locals: number;
  fahrpreis: number;
  hafen: number;
  /** Umwelt-Balken (0–100) */
  env: number;
  /** Charakter-Balken (0–100); fehlt = 100 */
  char?: number;
}

export const NEIGHBOR_RANGE = 3;

export function localReasons(world: World, h: House, c: LocalContext): Reason[] {
  const out: Reason[] = [];
  const add = (key: keyof typeof LOCAL_TEXT, value: number) => {
    if (value) out.push({ key, text: LOCAL_TEXT[key], value });
  };
  add("vermietet", -10 * Math.max(0, h.rented - 1));
  let near = 0;
  for (const o of world.houses.values()) {
    if (o.kind !== "ferienhaus" && o.kind !== "hotel" && o.kind !== "kurhaus") continue;
    if (Math.max(Math.abs(o.x - h.x), Math.abs(o.y - h.y)) <= NEIGHBOR_RANGE) near++;
  }
  add("nachbarn", -Math.min(20, 5 * near));
  const ratio = c.locals > 0 ? c.guests / c.locals : 0;
  add("gaeste", ratio > 4 ? -20 : ratio > 2 ? -10 : 0);
  add("fahrpreis", -Math.max(0, Math.floor((c.fahrpreis - 40) / 2)));
  add("hafen", -Math.max(0, Math.round(3 * (c.hafen - 1))));
  add("natur", natureLocal(c.env));
  add("charakter", charLocal(c.char ?? 100));
  let apotheke = false;
  let blumen = false;
  for (const o of world.houses.values()) {
    if (o.kind === "apotheke") apotheke = true;
    if (
      o.kind === "blumenladen" &&
      Math.max(Math.abs(o.x - h.x), Math.abs(o.y - h.y)) <= BLUMEN_RANGE
    )
      blumen = true;
  }
  if (apotheke) add("apotheke", APOTHEKE_MOOD);
  else add("keineapotheke", -APOTHEKE_MOOD);
  if (blumen) add("blumen", BLUMEN_MOOD);
  if (nearAirfield(world, h)) add("fluglaerm", -NOISE_MOOD);
  return out;
}

/** Liegt das Haus höchstens 8 Kacheln von der Landebahn? */
export function nearAirfield(world: World, h: Pick<House, "x" | "y">): boolean {
  const a = world.airfield();
  if (!a) return false;
  const [w, d] = sizeOf("flugplatz", a.rot);
  // Landebahn: Rechteck von (x − w + 1, y − d + 1) bis (x, y)
  const dx = Math.max(a.x - w + 1 - h.x, 0, h.x - a.x);
  const dy = Math.max(a.y - d + 1 - h.y, 0, h.y - a.y);
  return Math.max(dx, dy) <= NOISE_RANGE;
}

export type BarId = "gaeste" | "einheimische" | "umwelt" | "charakter" | "kasse";
export const BAR_IDS: BarId[] = ["gaeste", "einheimische", "umwelt", "charakter", "kasse"];
export const BAR_NAME: Record<BarId, string> = {
  gaeste: "Gäste",
  einheimische: "Einheimische",
  umwelt: "Umwelt",
  charakter: "Charakter",
  kasse: "Kasse",
};
/** kurze Namen fürs Handy */
export const BAR_SHORT: Record<BarId, string> = {
  gaeste: "Gäste",
  einheimische: "Einh.",
  umwelt: "Umw.",
  charakter: "Char.",
  kasse: "Kasse",
};
/** Zeichen fürs Handy */
export const BAR_ICON: Record<BarId, string> = {
  gaeste: "🧳",
  einheimische: "👥",
  umwelt: "🌿",
  charakter: "🏘",
  kasse: "💰",
};

export interface Bar {
  id: BarId;
  name: string;
  /** 0–100 oder null (kein Wert, z. B. keine Gäste) */
  value: number | null;
  trend: "↑" | "↓" | "→";
  /** häufigste Gründe nach unten und nach oben (Text mit Anzahl) */
  down: string[];
  up: string[];
}

export interface SavedBars {
  day: number;
  prev: Partial<Record<BarId, number | null>>;
}

/** Ergebnis der letzten 4 Monate auf 0–100 */
export function cashBar(results: number[]): number {
  const sum = results.slice(-4).reduce((a, b) => a + b, 0);
  return clampMood(50 + sum / 10_000);
}

/** Ruf: Gäste-Balken als Faktor auf die Buchungen (0,8–1,2) */
export const reputation = (guestBar: number | null) =>
  guestBar === null ? 1 : 0.8 + (0.4 * guestBar) / 100;

interface Tally {
  sum: number;
  weight: number;
  down: Map<string, number>;
  up: Map<string, number>;
}

const tally = (): Tally => ({ sum: 0, weight: 0, down: new Map(), up: new Map() });

function count(t: Tally, reasons: Reason[], weight: number, mood: number) {
  t.sum += mood * weight;
  t.weight += weight;
  for (const r of reasons) {
    const m = r.value < 0 ? t.down : t.up;
    m.set(r.text, (m.get(r.text) ?? 0) + weight);
  }
}

const top = (m: Map<string, number>) =>
  [...m]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([t, n]) => `${t} (${n})`);

/** Balken mit Tendenz (Vergleich mit dem Wert zu Beginn des Spieltags) */
export class Bars {
  private day = -1;
  private prev: Partial<Record<BarId, number | null>> = {};

  constructor(
    private world: World,
    private guests: { list: Guest[] },
    private econ: Economy,
    private locals?: {
      count: number;
      list: { home: number | null; state: string }[];
      mood(l: never, ctx: LocalContext): { mood: number; reasons: Reason[] };
    },
  ) {}

  localContext(): LocalContext {
    let locals = 0;
    if (this.locals) locals = this.locals.count;
    else
      for (const h of this.world.houses.values()) {
        if (h.kind === "wohnhaus") locals += h.rooms - h.rented;
      }
    return {
      guests: this.guests.list.filter(onIsland).length,
      locals,
      fahrpreis: this.econ.prices.fahrpreis,
      hafen: this.econ.prices.hafen,
      env: environment(this.world).value,
      char: character(this.world).value,
    };
  }

  /** Laune der Einheimischen eines Wohnhauses (oder null ohne Einheimische) */
  houseMood(h: House): { mood: number; reasons: Reason[] } | null {
    if (h.kind !== "wohnhaus" || h.rooms - h.rented <= 0) return null;
    const reasons = localReasons(this.world, h, this.localContext());
    return { mood: moodOf(reasons), reasons };
  }

  /** Durchschnitt der Gäste-Laune (null ohne Gäste auf der Insel) */
  guestAverage(): number | null {
    return guestAverage(this.guests.list);
  }

  values(): Record<BarId, Omit<Bar, "trend">> {
    const g = tally();
    for (const x of this.guests.list) {
      if (!onIsland(x)) continue;
      const r = guestReasons(x);
      count(g, r, 1, moodOf(r));
    }
    const l = tally();
    const ctx = this.localContext();
    if (this.locals) {
      for (const p of this.locals.list) {
        if (p.home === null || p.state === "norddeich") continue;
        const m = this.locals.mood(p as never, ctx);
        count(l, m.reasons, 1, m.mood);
      }
    } else
      for (const h of this.world.houses.values()) {
        const n = h.kind === "wohnhaus" ? h.rooms - h.rented : 0;
        if (n <= 0) continue;
        const r = localReasons(this.world, h, ctx);
        count(l, r, n, moodOf(r));
      }
    const avg = (t: Tally) => (t.weight ? clampMood(t.sum / t.weight) : null);
    const e = this.econ;
    const results = e.reports.map((r) => r.result);
    return {
      gaeste: {
        id: "gaeste",
        name: BAR_NAME.gaeste,
        value: avg(g),
        down: top(g.down),
        up: top(g.up),
      },
      einheimische: {
        id: "einheimische",
        name: BAR_NAME.einheimische,
        value: avg(l),
        down: top(l.down),
        up: top(l.up),
      },
      umwelt: (() => {
        const env = environment(this.world);
        const down = (Object.keys(ENV_TEXT) as EnvPart[])
          .filter((k) => env.parts[k] > 0)
          .sort((a, b) => env.parts[b] - env.parts[a])
          .map(
            (k) =>
              `${ENV_TEXT[k]} −${String(Math.round(env.parts[k] * 10) / 10).replace(".", ",")}`,
          );
        return { id: "umwelt" as const, name: BAR_NAME.umwelt, value: env.value, down, up: [] };
      })(),
      charakter: (() => {
        const c = character(this.world);
        const down = (Object.keys(CHAR_TEXT) as CharPart[])
          .filter((k) => c.parts[k] > 0)
          .sort((a, b) => c.parts[b] - c.parts[a])
          .map((k) => partText(k, c.parts[k]));
        return {
          id: "charakter" as const,
          name: BAR_NAME.charakter,
          value: c.value,
          down,
          up: (Object.keys(c.bonus) as (keyof typeof BONUS_TEXT)[]).map(
            (k) => `${BONUS_TEXT[k]} +${c.bonus[k]}`,
          ),
        };
      })(),
      kasse: {
        id: "kasse",
        name: BAR_NAME.kasse,
        value: e.hasCash ? cashBar(results) : null,
        down: results.slice(-4).filter((r) => r < 0).length
          ? [`Monate im Minus (${results.slice(-4).filter((r) => r < 0).length})`]
          : [],
        up: results.slice(-4).filter((r) => r > 0).length
          ? [`Monate im Plus (${results.slice(-4).filter((r) => r > 0).length})`]
          : [],
      },
    };
  }

  /** zu Beginn jedes Spieltags die Werte für die Tendenz merken */
  tick(minute: number) {
    const day = Math.floor(minute / 1440);
    if (day === this.day) return;
    const v = this.values();
    this.prev = {
      gaeste: v.gaeste.value,
      einheimische: v.einheimische.value,
      umwelt: v.umwelt.value,
      charakter: v.charakter.value,
      kasse: v.kasse.value,
    };
    this.day = day;
  }

  bars(): Bar[] {
    const v = this.values();
    const out: Bar[] = [];
    for (const id of BAR_IDS) {
      const b = v[id];
      if (id === "kasse" && b.value === null) continue;
      const p = this.prev[id];
      let trend: Bar["trend"] = "→";
      if (b.value !== null && p !== undefined && p !== null) {
        if (b.value - p >= 1) trend = "↑";
        else if (b.value - p <= -1) trend = "↓";
      }
      out.push({ ...b, trend });
    }
    return out;
  }

  reset() {
    this.day = -1;
    this.prev = {};
  }

  save(): SavedBars {
    return { day: this.day, prev: { ...this.prev } };
  }

  load(s: SavedBars | undefined) {
    this.reset();
    if (!s) return;
    this.day = s.day;
    this.prev = { ...s.prev };
  }
}

export function guestAverage(list: Guest[]): number | null {
  let sum = 0;
  let n = 0;
  for (const g of list) {
    if (!onIsland(g)) continue;
    sum += guestMood(g);
    n++;
  }
  return n ? clampMood(sum / n) : null;
}

/** Prüft gespeicherte Balken (fremde Daten) */
export function validBars(x: unknown): x is SavedBars {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  if (typeof s.day !== "number" || !Number.isInteger(s.day)) return false;
  if (!s.prev || typeof s.prev !== "object") return false;
  return Object.entries(s.prev as Record<string, unknown>).every(
    ([k, v]) =>
      (BAR_IDS as string[]).includes(k) &&
      (v === null || (typeof v === "number" && v >= 0 && v <= 100)),
  );
}
