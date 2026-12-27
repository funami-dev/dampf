/**
 * Umwelt (Spec Töwerland, „Achte Stufe: Umwelt“): Balken 0–100 aus Häusern in der Natur, Wegen
 * durch die Natur und Bauten nahe Ruhezonen. Reine Logik ohne Grafik.
 */
import {
  HOUSE_KINDS,
  Path,
  type HouseKind,
  type PathCode,
  type Tool,
  type World,
} from "./build.ts";
import { FLAG_RUHEZONE, Terrain, idx, inBounds, type IslandMap } from "./terrain.ts";

export const HOUSE_IN_NATURE = 2;
export const PATH_IN_NATURE: Record<number, number> = {
  [Path.Pflaster]: 0.3,
  [Path.Sand]: 0.1,
  [Path.Bohlen]: 0.05,
};
export const NEAR_RUHE_HOUSE = 3;
export const NEAR_RUHE_PATH = 0.5;
export const RUHE_RANGE = 3;
/** Flugplatz (Stufe 0.18): Umwelt −5 */
export const AIRFIELD_DAMAGE = 5;

/** Häuser schaden auf Düne und Salzwiese, Wege zusätzlich im Gebüsch */
const HOUSE_NATURE = new Set<number>([Terrain.Duene, Terrain.Salzwiese]);
const PATH_NATURE = new Set<number>([Terrain.Duene, Terrain.Salzwiese, Terrain.Gebuesch]);

export const ENV_TEXT = {
  haeuser: "Häuser in Dünen und Salzwiesen",
  wege: "Wege durch Dünen, Salzwiesen und Gebüsch",
  ruhe: "Bauten nahe Ruhezonen",
  flug: "Flugplatz",
} as const;
export type EnvPart = keyof typeof ENV_TEXT;

export interface Environment {
  value: number;
  /** Abzug je Grund (positive Zahl) */
  parts: Record<EnvPart, number>;
}

/** Kacheln bis 3 Kacheln Abstand zu einer Ruhezone (außerhalb), einmal je Karte */
const nearCache = new WeakMap<IslandMap, Uint8Array>();
export function nearRuhezone(m: IslandMap): Uint8Array {
  let near = nearCache.get(m);
  if (near) return near;
  near = new Uint8Array(m.w * m.h);
  for (let y = 0; y < m.h; y++) {
    for (let x = 0; x < m.w; x++) {
      if (!(m.flags[idx(m, x, y)]! & FLAG_RUHEZONE)) continue;
      for (let dy = -RUHE_RANGE; dy <= RUHE_RANGE; dy++) {
        for (let dx = -RUHE_RANGE; dx <= RUHE_RANGE; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (!inBounds(m, nx, ny)) continue;
          const j = idx(m, nx, ny);
          if (!(m.flags[j]! & FLAG_RUHEZONE)) near[j] = 1;
        }
      }
    }
  }
  nearCache.set(m, near);
  return near;
}

/** Schaden eines Hauses auf (x, y) */
export function houseDamage(m: IslandMap, x: number, y: number): { nature: number; ruhe: number } {
  const i = idx(m, x, y);
  return {
    nature: HOUSE_NATURE.has(m.terrain[i]!) ? HOUSE_IN_NATURE : 0,
    ruhe: nearRuhezone(m)[i] ? NEAR_RUHE_HOUSE : 0,
  };
}

/** Schaden einer Wegkachel der Art `kind` auf (x, y) */
export function pathDamage(
  m: IslandMap,
  x: number,
  y: number,
  kind: PathCode,
): { nature: number; ruhe: number } {
  const i = idx(m, x, y);
  return {
    nature: PATH_NATURE.has(m.terrain[i]!) ? (PATH_IN_NATURE[kind] ?? 0) : 0,
    ruhe: nearRuhezone(m)[i] ? NEAR_RUHE_PATH : 0,
  };
}

const cache = new WeakMap<World, { version: number; env: Environment }>();

export function environment(w: World): Environment {
  const c = cache.get(w);
  if (c && c.version === w.version) return c.env;
  const m = w.map;
  const parts: Record<EnvPart, number> = { haeuser: 0, wege: 0, ruhe: 0, flug: 0 };
  for (let i = 0; i < w.paths.length; i++) {
    const k = w.paths[i]!;
    if (!k) continue;
    const x = i % m.w;
    const d = pathDamage(m, x, (i - x) / m.w, k as PathCode);
    parts.wege += d.nature;
    parts.ruhe += d.ruhe;
  }
  for (const h of w.houses.values()) {
    const d = houseDamage(m, h.x, h.y);
    parts.haeuser += d.nature;
    parts.ruhe += d.ruhe;
    if (h.kind === "flugplatz") parts.flug += AIRFIELD_DAMAGE;
  }
  const total = parts.haeuser + parts.wege + parts.ruhe + parts.flug;
  const env = { value: Math.max(0, Math.round(100 - total)), parts };
  cache.set(w, { version: w.version, env });
  return env;
}

/** Umwelt-Schaden, den ein Bau mit `tool` auf diesen (erlaubten) Kacheln anrichtet */
export function buildDamage(
  w: World,
  tool: Tool,
  tiles: { x: number; y: number }[],
  rot = false,
): number {
  const kind = TOOL_PATHS[tool];
  let n = 0;
  for (const t of tiles) {
    if (w.check(tool, t.x, t.y, rot) !== "ok") continue;
    if (kind !== undefined) {
      if (w.pathAt(t.x, t.y) !== Path.None) continue;
      const d = pathDamage(w.map, t.x, t.y, kind);
      n += d.nature + d.ruhe;
    } else if (HOUSE_KINDS.includes(tool as HouseKind)) {
      const d = houseDamage(w.map, t.x, t.y);
      n += d.nature + d.ruhe + (tool === "flugplatz" ? AIRFIELD_DAMAGE : 0);
    }
  }
  return n;
}

const TOOL_PATHS: Partial<Record<Tool, PathCode>> = {
  sandweg: Path.Sand,
  pflasterweg: Path.Pflaster,
  bohlenweg: Path.Bohlen,
};

/** Wirkung auf die Buchungen: 0,8 bis 1 */
export const envFactor = (value: number) => 0.8 + (0.2 * value) / 100;

/** Laune-Grund „Natur“ der Gäste */
export const natureNote = (value: number) =>
  Math.max(-10, Math.min(10, Math.round((value - 70) / 5)));

/** Laune-Grund „Natur leidet“ der Einheimischen */
export const natureLocal = (value: number) => (value < 50 ? -10 : value < 70 ? -5 : 0);

/** Text für den Abzug: „Umwelt −2“ (eine Nachkommastelle bei kleinen Werten) */
export function envText(n: number): string {
  const r = n >= 1 ? Math.round(n) : Math.round(n * 10) / 10;
  return `Umwelt −${String(r).replace(".", ",")}`;
}
