// Sonnenstand für Hilden (vereinfachte NOAA-Formeln, auf etwa ein Grad genau) und Tageszeit.

export const HILDEN = { lat: 51.168, lon: 6.933 } as const;

export interface Sun {
  /** Himmelsrichtung in Grad: 0 Nord, 90 Ost, 180 Süd, 270 West */
  azimuth: number;
  /** Höhe über dem Horizont in Grad (negativ = unter dem Horizont) */
  elevation: number;
}

const rad = Math.PI / 180;

export function sunPosition(date: Date, lat: number = HILDEN.lat, lon: number = HILDEN.lon): Sun {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = ((357.528 + 0.9856003 * n) % 360) * rad;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const eps = (23.439 - 0.0000004 * n) * rad;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24;
  const lst = ((gmst * 15 + lon) * rad) % (2 * Math.PI);
  const ha = lst - ra;
  const phi = lat * rad;
  const el = Math.asin(
    Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha),
  );
  const az = Math.atan2(
    -Math.sin(ha),
    Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(ha),
  );
  return { azimuth: (((az / rad) % 360) + 360) % 360, elevation: el / rad };
}

/** Stunde (0–24, mit Nachkommastellen) in deutscher Zeit. */
export function berlinHour(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === "hour")!.value);
  const m = Number(parts.find((p) => p.type === "minute")!.value);
  return h + m / 60;
}

/** Derselbe Tag wie `now`, aber zur Uhrzeit `hour` (deutsche Zeit). */
export function atBerlinHour(now: Date, hour: number): Date {
  const diffH = hour - berlinHour(now);
  return new Date(now.getTime() + diffH * 3600000);
}

export interface Light {
  /** 0 = heller Tag, 1 = tiefe Nacht */
  night: number;
  /** Fensterlichter und Laternen an (Dämmerung oder Nacht) */
  lightsOn: boolean;
  /** Stärke der Lichter 0–1 */
  glow: number;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function lightFor(sun: Sun): Light {
  const night = smooth(6, -8, sun.elevation);
  const glow = smooth(1, -5, sun.elevation);
  return { night, lightsOn: sun.elevation < 0.5, glow };
}

export const formatHour = (h: number) => {
  const mins = Math.round(h * 60) % (24 * 60);
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
};
