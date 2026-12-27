/**
 * Schiffsliste (Spec Töwerland, „Schiffe“). Werte nach Wikipedia und den Pressemeldungen der
 * Reederei; geschätzte Werte sind markiert. In 1.0 nur Personenschiffe.
 */
export interface ShipType {
  id: string;
  name: string;
  art: string;
  /** Länge in m */
  length: number;
  /** Tiefgang in cm */
  draft: number;
  pax: number;
  /** Tempo in Knoten */
  knots: number;
  /** Schnellboot: direkter Weg, 45 Minuten */
  fast: boolean;
  /** Werte teilweise geschätzt */
  estimated?: boolean;
  /** Flugzeug (Stufe 0.18): fliegt unabhängig von der Tide im Flugfenster */
  air?: boolean;
  /** Flugzeit in Minuten (nur Flugzeuge) */
  flight?: number;
  /** Laderaum für Waren in Tonnen (Stufe 0.19) */
  cargo?: number;
}

export const SHIP_TYPES: ShipType[] = [
  {
    id: "inselexpress-1",
    name: "Inselexpress 1",
    art: "Schnellboot",
    length: 20,
    draft: 70,
    pax: 54,
    knots: 16,
    fast: true,
    estimated: true,
  },
  {
    id: "inselexpress-2",
    name: "Inselexpress 2",
    art: "Schnellboot",
    length: 20,
    draft: 70,
    pax: 54,
    knots: 16,
    fast: true,
    estimated: true,
  },
  {
    id: "inselexpress-3",
    name: "Inselexpress 3",
    art: "Schnellboot",
    length: 20.3,
    draft: 75,
    pax: 54,
    knots: 16,
    fast: true,
  },
  {
    id: "toewi-1",
    name: "Töwi 1",
    art: "Schnellboot",
    length: 14,
    draft: 60,
    pax: 30,
    knots: 20,
    fast: true,
    estimated: true,
  },
  {
    id: "toewi-2",
    name: "Töwi 2",
    art: "Schnellboot",
    length: 16,
    draft: 60,
    pax: 40,
    knots: 20,
    fast: true,
    estimated: true,
  },
  {
    id: "toewi-3",
    name: "Töwi 3",
    art: "Schnellboot",
    length: 18,
    draft: 70,
    pax: 50,
    knots: 20,
    fast: true,
    estimated: true,
  },
  {
    id: "frisia-e1",
    name: "Frisia E-I",
    art: "Elektro-Katamaran",
    length: 32.3,
    draft: 120,
    pax: 150,
    knots: 19,
    fast: false,
  },
  {
    id: "frisia-10",
    name: "Frisia X",
    art: "Seebäderschiff",
    length: 36.3,
    draft: 100,
    pax: 290,
    knots: 13,
    fast: false,
  },
  {
    id: "frisia-11",
    name: "Frisia XI",
    art: "Seebäderschiff",
    length: 35.4,
    draft: 100,
    pax: 375,
    knots: 11,
    fast: false,
    estimated: true,
  },
  {
    id: "frisia-9",
    name: "Frisia IX",
    art: "Seebäderschiff",
    length: 57.2,
    draft: 115,
    pax: 785,
    knots: 11.5,
    fast: false,
  },
  {
    id: "frisia-6",
    name: "Frisia VI",
    art: "Seebäderschiff",
    length: 54.9,
    draft: 145,
    pax: 1090,
    knots: 12,
    fast: false,
  },
  {
    id: "frisia-2",
    name: "Frisia II",
    art: "Seebäderschiff",
    length: 63.5,
    draft: 125,
    pax: 1340,
    knots: 12,
    fast: false,
  },
  {
    id: "frisia-1",
    name: "Frisia I",
    art: "Seebäderschiff",
    length: 63.7,
    draft: 180,
    pax: 800,
    knots: 12.5,
    fast: false,
  },
  {
    id: "frisia-4",
    name: "Frisia IV",
    art: "Seebäderschiff",
    length: 70.9,
    draft: 175,
    pax: 1350,
    knots: 12,
    fast: false,
  },
  {
    id: "frisia-3",
    name: "Frisia III",
    art: "Seebäderschiff",
    length: 74.4,
    draft: 183,
    pax: 1338,
    knots: 12,
    fast: false,
  },
];

/** Frachtschiffe (Stufe 0.19): bringen Waren für die Güterhalle */
export const CARGO_TYPES: ShipType[] = [
  {
    id: "frisia-7",
    name: "Frisia VII",
    art: "Frachtschiff",
    length: 57.5,
    draft: 143,
    pax: 0,
    knots: 10,
    fast: false,
    estimated: true,
    cargo: 300,
  },
  {
    id: "frisia-8",
    name: "Frisia VIII",
    art: "Fähre für Fracht und Fahrgäste",
    length: 61,
    draft: 140,
    pax: 12,
    knots: 11,
    fast: false,
    estimated: true,
    cargo: 60,
  },
];

/** Inselflieger (Stufe 0.18): eigene Bilder, nur eine Nummer am Rumpf, keine Logos */
export const PLANE_TYPES: ShipType[] = [
  {
    id: "flieger-4",
    name: "Kleiner Inselflieger",
    art: "Flugzeug",
    length: 8,
    draft: 0,
    pax: 4,
    knots: 100,
    fast: true,
    air: true,
    flight: 10,
  },
  {
    id: "flieger-9",
    name: "Inselflieger",
    art: "Flugzeug",
    length: 11,
    draft: 0,
    pax: 9,
    knots: 120,
    fast: true,
    air: true,
    flight: 10,
  },
  {
    id: "flieger-16",
    name: "Großer Inselflieger",
    art: "Flugzeug",
    length: 15,
    draft: 0,
    pax: 16,
    knots: 120,
    fast: true,
    air: true,
    flight: 12,
  },
];

/** Schiffe und Flugzeuge zusammen */
export const VEHICLE_TYPES: ShipType[] = [...SHIP_TYPES, ...CARGO_TYPES, ...PLANE_TYPES];
/** alle Schiffe (ohne Flugzeuge), die man dazuholen kann */
export const BOAT_TYPES: ShipType[] = [...SHIP_TYPES, ...CARGO_TYPES];

export const isPlaneType = (id: string) => PLANE_TYPES.some((p) => p.id === id);

/** Flugfenster (Stufe 0.18): Flüge nur zwischen 8 und 20 Uhr */
export const FLIGHT_FROM = 8 * 60;
export const FLIGHT_TO = 20 * 60;

export const START_SHIP = "inselexpress-1";

export function shipType(id: string): ShipType {
  const t = VEHICLE_TYPES.find((s) => s.id === id);
  if (!t) throw new Error(`unbekanntes Schiff ${id}`);
  return t;
}

/** Fahrzeit Juist ↔ Norddeich in Spielminuten (Spec: 90 min bei 12 kn, Schnellboote 45 min) */
export function tripMinutes(t: ShipType): number {
  if (t.air) return t.flight ?? 10;
  if (t.fast) return 45;
  return Math.round((90 * 12) / t.knots);
}

/** Minuten, die ein Schiff für ein Stück Fahrrinne braucht (Kacheln à 15 m, echtes Tempo) */
export function channelMinutes(t: ShipType, tiles: number, tileM = 15): number {
  return (tiles * tileM) / (t.knots * 0.5144) / 60;
}
