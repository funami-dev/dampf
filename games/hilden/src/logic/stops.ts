// Bushaltestellen (Version 2.4): OSM-Haltestellen aus index.json mit den O3-Haltestellen
// zusammenführen und für die Markierungen von oben bündeln.

/** index.json „stops“: x, y, Name, Häuschen-x, Häuschen-y, Blickrichtung (Grad, zur Straße) */
export type StopRow = [number, number, string, number | null, number | null, number | null];

export interface Stop {
  x: number;
  y: number;
  name: string;
  o3: boolean;
  shelter: { x: number; y: number; deg: number } | null;
}

export interface StopMarker {
  x: number;
  y: number;
  name: string;
  o3: boolean;
}

/** O3-Haltestellen tragen kein „Hilden “ vorn – zum Vergleich weglassen */
export const bareName = (n: string) => n.replace(/^Hilden\s+/, "").trim();

const MATCH = 40;

/** OSM-Haltestellen + O3-Haltestellen ohne OSM-Gegenstück (je Name höchstens 40 m entfernt) */
export function mergeStops(rows: StopRow[], o3: [string, number, number][] = []): Stop[] {
  const out: Stop[] = rows.map(([x, y, name, sx, sy, deg]) => ({
    x,
    y,
    name,
    o3: false,
    shelter: sx !== null && sy !== null && deg !== null ? { x: sx, y: sy, deg } : null,
  }));
  for (const [name, x, y] of o3) {
    const key = bareName(name);
    let hit = false;
    for (const s of out)
      if (bareName(s.name) === key && Math.hypot(s.x - x, s.y - y) <= MATCH) {
        s.o3 = true;
        hit = true;
      }
    if (!hit) out.push({ x, y, name: key, o3: true, shelter: null });
  }
  return out;
}

/** Haltestellen gleichen Namens (beide Straßenseiten) zu einer Markierung bündeln */
export function stopMarkers(stops: Stop[], dist = 80): StopMarker[] {
  const groups: { key: string; name: string; o3: boolean; xs: number[]; ys: number[] }[] = [];
  for (const s of stops) {
    const key = bareName(s.name);
    const g = groups.find(
      (g) => g.key === key && Math.hypot(g.xs[0]! - s.x, g.ys[0]! - s.y) <= dist,
    );
    if (g) {
      g.xs.push(s.x);
      g.ys.push(s.y);
      g.o3 ||= s.o3;
    } else groups.push({ key, name: s.name, o3: s.o3, xs: [s.x], ys: [s.y] });
  }
  const avg = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  return groups.map((g) => ({ x: avg(g.xs), y: avg(g.ys), name: g.name, o3: g.o3 }));
}
