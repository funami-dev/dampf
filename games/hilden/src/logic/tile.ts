// Kachel-Format „HLT1“ (erzeugt von scripts/hilden-data/build.py). Alle Längen in Dezimetern,
// x/y relativ zur Südwest-Ecke der Kachel, z relativ zum Boden des Gebäudes.

export interface Building {
  /** 0 Wohnen, 1 Gewerbe, 2 öffentlich, 3 klein (Garage, Carport) */
  kind: number;
  /** Höhe in Metern */
  height: number;
  /** x,y,z je Punkt (dm) */
  verts: Int16Array;
  /** Dachflächen → Ringe → Punktindizes */
  roofs: number[][][];
}

export interface GroundLayer {
  cls: number;
  /** x,y je Punkt (dm) */
  verts: Int16Array;
  index: Uint16Array;
}

export interface TileData {
  buildings: Building[];
  /** Die ersten `big` Gebäude sind die großen (ferne Kacheln zeigen nur diese). */
  big: number;
  ground: GroundLayer[];
  /** x,y (dm), Größe (m) je Baum */
  trees: Float32Array;
  /** x,y (dm) je Laterne */
  lamps: Int16Array;
  /** Kleinkram: x,y (dm), Art, Winkel (Grad) je Stück */
  props: Float32Array;
}

export const PROP = { BENCH: 1, BOLLARD: 2, BASKET: 3, FOUNTAIN: 4 } as const;
/** Höhe der Gehwege über der Fahrbahn (m) */
export const KERB = 0.12;

export const GROUND = {
  GRASS: 1,
  FOREST: 2,
  FARM: 3,
  WATER: 4,
  PAVE: 5,
  ROAD: 6,
  MAJOR: 7,
  PATH: 8,
  RAIL: 9,
  GREY: 10,
  PITCH: 11,
  PARKING: 12,
  SIDEWALK: 13,
  MARK: 14,
} as const;

export function parseTile(buf: ArrayBuffer): TileData {
  const dv = new DataView(buf);
  let o = 0;
  const u8 = () => dv.getUint8(o++);
  const u16 = () => {
    const v = dv.getUint16(o, true);
    o += 2;
    return v;
  };
  const u32 = () => {
    const v = dv.getUint32(o, true);
    o += 4;
    return v;
  };
  const i16s = (n: number) => {
    const a = new Int16Array(n);
    for (let k = 0; k < n; k++) a[k] = dv.getInt16(o + k * 2, true);
    o += n * 2;
    return a;
  };
  const magic = String.fromCharCode(u8(), u8(), u8(), u8());
  if (magic !== "HLT2") throw new Error("Kein Hilden-Kachelformat");
  const n = u16();
  const big = u16();
  const buildings: Building[] = [];
  for (let b = 0; b < n; b++) {
    const kind = u8();
    const height = u8();
    const nv = u16();
    const verts = i16s(nv * 3);
    const np = u8();
    const roofs: number[][][] = [];
    for (let p = 0; p < np; p++) {
      const nr = u8();
      const rings: number[][] = [];
      for (let r = 0; r < nr; r++) {
        const len = u16();
        const ids: number[] = [];
        for (let k = 0; k < len; k++) ids.push(u16());
        rings.push(ids);
      }
      roofs.push(rings);
    }
    buildings.push({ kind, height, verts, roofs });
  }
  const nl = u8();
  const ground: GroundLayer[] = [];
  for (let l = 0; l < nl; l++) {
    const cls = u8();
    const nv = u16();
    const verts = i16s(nv * 2);
    const ni = u32();
    const index = new Uint16Array(ni);
    for (let k = 0; k < ni; k++) index[k] = u16();
    ground.push({ cls, verts, index });
  }
  const nt = u32();
  const trees = new Float32Array(nt * 3);
  for (let t = 0; t < nt; t++) {
    trees[t * 3] = dv.getInt16(o, true);
    trees[t * 3 + 1] = dv.getInt16(o + 2, true);
    trees[t * 3 + 2] = (dv.getUint8(o + 4) * 4) / 10;
    o += 5;
  }
  const lamps = i16s(u32() * 2);
  const np = u32();
  const props = new Float32Array(np * 4);
  for (let k = 0; k < np; k++) {
    props[k * 4] = dv.getInt16(o, true);
    props[k * 4 + 1] = dv.getInt16(o + 2, true);
    props[k * 4 + 2] = dv.getUint8(o + 4);
    props[k * 4 + 3] = (dv.getUint8(o + 5) / 256) * 360;
    o += 6;
  }
  if (o !== buf.byteLength) throw new Error(`Kachel hat ${buf.byteLength - o} Byte zu viel`);
  return { buildings, big, ground, trees, lamps, props };
}
