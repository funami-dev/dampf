/** Isometrische Umrechnung 2:1 (Bodenkachel 128 × 64 Pixel). */
export const TILE_W = 128;
export const TILE_H = 64;

/** Kachel (x, y) → Bildschirm (Mitte der Raute) in Welt-Pixeln. */
export function tileToScreen(x: number, y: number): { sx: number; sy: number } {
  return { sx: ((x - y) * TILE_W) / 2, sy: ((x + y) * TILE_H) / 2 };
}

/** Bildschirm (Welt-Pixel) → Kachel (ganzzahlig, die Raute, in der der Punkt liegt). */
export function screenToTile(sx: number, sy: number): { x: number; y: number } {
  const a = sx / (TILE_W / 2);
  const b = sy / (TILE_H / 2);
  return { x: Math.floor((a + b) / 2 + 0.5), y: Math.floor((b - a) / 2 + 0.5) };
}

/**
 * Kachelbereich, der ein Bildschirm-Rechteck (Welt-Pixel) überdeckt, begrenzt auf die Karte.
 * Für das Ausschnitt-Zeichnen.
 */
export function visibleRange(
  left: number,
  top: number,
  right: number,
  bottom: number,
  w: number,
  h: number,
  margin = 2,
): { x0: number; x1: number; y0: number; y1: number } {
  const corners = [
    screenToTile(left, top),
    screenToTile(right, top),
    screenToTile(left, bottom),
    screenToTile(right, bottom),
  ];
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  return {
    x0: Math.max(0, Math.min(...xs) - margin),
    x1: Math.min(w - 1, Math.max(...xs) + margin),
    y0: Math.max(0, Math.min(...ys) - margin),
    y1: Math.min(h - 1, Math.max(...ys) + margin),
  };
}
