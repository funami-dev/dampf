// Ortsbus O3 nach Fahrplan (Spec hilden.md, Version 2.3, HI-AK-39/40).
// Daten: public/data/o3.json (erzeugt von data-tools/o3.py aus dem Fahrplan von gtfs.de).

export interface O3Service {
  /** Montag … Sonntag, je „1“ oder „0“ */
  days: string;
  from: string;
  to: string;
  add: string[];
  remove: string[];
}
export interface O3Data {
  line: string;
  attribution: string;
  /** erster und letzter Tag der Daten (JJJJMMTT) */
  valid: [string, string];
  /** Name, x, y */
  stops: [string, number, number][];
  patterns: { stops: number[]; head: string; legs: string[] }[];
  services: O3Service[];
  /** Ankunft, Abfahrt je Haltestelle (Sekunden ab Start) */
  timings: number[][];
  /** Muster, Verkehrstage, Start (Sekunden ab Mitternacht), Zeiten */
  trips: [number, number, number, number][];
  /** Weg zwischen zwei Haltestellen: Punkte x, y */
  legs: Record<string, [number, number][]>;
}

interface Pattern {
  head: string;
  stops: number[];
  /** Weg: x, y je Punkt */
  pts: number[];
  /** Weglänge bis zu jedem Punkt */
  cum: number[];
  /** Weglänge bis zu jeder Haltestelle */
  at: number[];
}
export interface O3 {
  data: O3Data;
  patterns: Pattern[];
}

export interface Bus {
  trip: number;
  x: number;
  y: number;
  /** Fahrtrichtung in Grad (mathematisch, 0 = Osten, 90 = Norden) */
  heading: number;
  head: string;
  /** steht gerade an einer Haltestelle */
  atStop: string | null;
  nextStop: string;
}

export function prepare(data: O3Data): O3 {
  const patterns = data.patterns.map((p) => {
    const pts: number[] = [];
    const at: number[] = [0];
    for (const key of p.legs) {
      const leg = data.legs[key] ?? [];
      leg.forEach(([x, y], k) => {
        const n = pts.length;
        if (k === 0 && n && pts[n - 2] === x && pts[n - 1] === y) return;
        pts.push(x, y);
      });
      at.push(pts.length / 2 - 1);
    }
    const cum = [0];
    for (let k = 2; k < pts.length; k += 2)
      cum.push(cum[cum.length - 1]! + Math.hypot(pts[k]! - pts[k - 2]!, pts[k + 1]! - pts[k - 1]!));
    return { head: p.head, stops: p.stops, pts, cum, at: at.map((i) => cum[i] ?? 0) };
  });
  return { data, patterns };
}

/** Datum (JJJJMMTT), Wochentag (0 = Montag) und Sekunden seit Mitternacht in deutscher Zeit */
export function berlinParts(date: Date): { ymd: string; weekday: number; sec: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday!);
  return {
    ymd: `${parts.year}${parts.month}${parts.day}`,
    weekday,
    sec: Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second),
  };
}

export function serviceRuns(s: O3Service, ymd: string, weekday: number): boolean {
  if (s.remove.includes(ymd)) return false;
  if (s.add.includes(ymd)) return true;
  return ymd >= s.from && ymd <= s.to && s.days[weekday] === "1";
}

/** Liegt das Datum außerhalb der Fahrplandaten? */
export function outdated(o3: O3, date: Date): boolean {
  const { ymd } = berlinParts(date);
  return ymd < o3.data.valid[0] || ymd > o3.data.valid[1];
}

function pointAt(p: Pattern, d: number): { x: number; y: number; heading: number } {
  const { pts, cum } = p;
  let k = 0;
  while (k < cum.length - 2 && cum[k + 1]! < d) k++;
  const x0 = pts[k * 2]!;
  const y0 = pts[k * 2 + 1]!;
  const x1 = pts[k * 2 + 2] ?? x0;
  const y1 = pts[k * 2 + 3] ?? y0;
  const L = (cum[k + 1] ?? cum[k]!) - cum[k]!;
  const f = L > 0 ? Math.max(0, Math.min(1, (d - cum[k]!) / L)) : 0;
  return {
    x: x0 + (x1 - x0) * f,
    y: y0 + (y1 - y0) * f,
    heading: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI,
  };
}

/** Wo sind die Busse zur Zeit `date`? (Fahrten von heute und von gestern nach Mitternacht) */
export function busesAt(o3: O3, date: Date): Bus[] {
  const { data } = o3;
  const out: Bus[] = [];
  const days = [
    { p: berlinParts(date), shift: 0 },
    { p: berlinParts(new Date(date.getTime() - 86400000)), shift: 86400 },
  ];
  data.trips.forEach(([pi, si, start, ti], trip) => {
    const svc = data.services[si];
    const tim = data.timings[ti];
    const pat = o3.patterns[pi];
    if (!svc || !tim || !pat) return;
    for (const { p, shift } of days) {
      const t = p.sec + shift - start;
      if (t < 0 || t > tim[tim.length - 2]!) continue;
      if (!serviceRuns(svc, p.ymd, p.weekday)) continue;
      const n = tim.length / 2;
      for (let i = 0; i < n; i++) {
        const arr = tim[i * 2]!;
        const dep = tim[i * 2 + 1]!;
        const name = data.stops[pat.stops[i]!]![0];
        if (t >= arr && t <= dep) {
          const q = pointAt(pat, pat.at[i]!);
          const next = data.stops[pat.stops[Math.min(i + 1, n - 1)]!]![0];
          out.push({ trip, ...q, head: pat.head, atStop: name, nextStop: next });
          break;
        }
        const nextArr = tim[i * 2 + 2];
        if (nextArr !== undefined && t > dep && t < nextArr) {
          const f = (t - dep) / (nextArr - dep);
          const d = pat.at[i]! + (pat.at[i + 1]! - pat.at[i]!) * f;
          const q = pointAt(pat, d);
          out.push({
            trip,
            ...q,
            head: pat.head,
            atStop: null,
            nextStop: data.stops[pat.stops[i + 1]!]![0],
          });
          break;
        }
      }
      break;
    }
  });
  return out;
}
