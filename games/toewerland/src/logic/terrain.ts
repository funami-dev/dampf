/** Geländearten und Inselkarte (Spec Töwerland, Abschnitt „Karte“). */

export const Terrain = {
  See: 0,
  Priel: 1,
  Watt: 2,
  Strand: 3,
  Duene: 4,
  Salzwiese: 5,
  Wiese: 6,
  Gebuesch: 7,
  Suesswasser: 8,
} as const;
export type TerrainCode = (typeof Terrain)[keyof typeof Terrain];
export const TERRAIN_COUNT = 9;

export const FLAG_RUHEZONE = 1;
export const FLAG_HAFEN = 2;

export interface IslandMeta {
  w: number;
  h: number;
  tile: number;
  angleDeg: number;
  center: [number, number];
  terrain: string[];
  heights: string;
  attribution: string;
  pois: { hafen: [number, number]; ort?: [number, number] };
  labels: { name: string; tile: [number, number] }[];
}

export interface IslandMap {
  meta: IslandMeta;
  w: number;
  h: number;
  terrain: Uint8Array;
  /** Höhe in cm über NHN */
  height: Int16Array;
  flags: Uint8Array;
}

/** Liest insel.bin (Geländeart, Höhe, Merkmale; siehe data-tools/build.py). */
export function parseIsland(meta: IslandMeta, buf: ArrayBuffer): IslandMap {
  const n = meta.w * meta.h;
  if (buf.byteLength !== n * 4) {
    throw new Error(`insel.bin hat ${buf.byteLength} Bytes, erwartet ${n * 4}`);
  }
  const terrain = new Uint8Array(buf, 0, n);
  const heightBytes = new Uint8Array(buf, n, n * 2);
  // Int16 little endian; die Kopie sorgt für eine passende Ausrichtung
  const height = new Int16Array(new Uint8Array(heightBytes).buffer);
  const flags = new Uint8Array(buf, n * 3, n);
  return { meta, w: meta.w, h: meta.h, terrain, height, flags };
}

export const idx = (m: IslandMap, x: number, y: number) => y * m.w + x;

export function inBounds(m: IslandMap, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < m.w && y < m.h;
}

/** Ist die Kachel bei diesem Wasserstand (cm über NHN) überflutet? */
export function isWet(m: IslandMap, x: number, y: number, level: number): boolean {
  const i = idx(m, x, y);
  const t = m.terrain[i]!;
  if (t === Terrain.Suesswasser) return true;
  return m.height[i]! < level;
}

export type BuildKind = "land" | "strand";

/**
 * Darf hier gebaut werden? Ruhezonen sind gesperrt, Wasser und Watt auch; Strandbauten nur auf
 * Strand, Gebäude nicht auf Strand.
 */
export function canBuildOn(m: IslandMap, x: number, y: number, kind: BuildKind): boolean {
  if (!inBounds(m, x, y)) return false;
  const i = idx(m, x, y);
  if (m.flags[i]! & FLAG_RUHEZONE) return false;
  const t = m.terrain[i]!;
  if (kind === "strand") return t === Terrain.Strand;
  return (
    t === Terrain.Wiese || t === Terrain.Salzwiese || t === Terrain.Duene || t === Terrain.Gebuesch
  );
}
