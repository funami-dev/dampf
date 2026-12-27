/**
 * Einheimische als Personen (Spec Töwerland, „Neunte Stufe: Einheimische“): Name, Wohnung,
 * Arbeit, Tagesablauf, Laune, Zuzug und Wegzug. Gerechnet in ganzen Spielminuten wie die Gäste.
 * Reine Logik ohne Grafik.
 */
import type { NewsEvent } from "./news.ts";
import type { House, World } from "./build.ts";
import { MINUTES_PER_DAY } from "./calendar.ts";
import type { Fleet } from "./fleet.ts";
import {
  FIRST,
  HOUSE_NAME,
  LAST,
  MAX_PEOPLE,
  dayHash,
  findRoute,
  nextRandom,
  straight,
  strollTiles,
  timeWalk,
  type Tile,
  type Walk,
} from "./guests.ts";
import { moodOf, type LocalContext, localReasons, type Reason } from "./mood.ts";
import { shipType, tripMinutes } from "./ships.ts";
import { arrivalTile } from "./shipview.ts";

export type LocalState =
  | "norddeich" // zieht zu, wartet auf die Fähre
  | "kommt" // geht vom Anleger zur Wohnung
  | "zuhause"
  | "zurarbeit"
  | "arbeit"
  | "heim"
  | "spaziert"
  | "geht" // zieht weg, geht zum Anleger
  | "wartet"; // wartet am Anleger auf die Fähre

export const LOCAL_STATE_TEXT: Record<LocalState, string> = {
  norddeich: "zieht bald auf die Insel",
  kommt: "zieht gerade ein",
  zuhause: "ist zu Hause",
  zurarbeit: "geht zur Arbeit",
  arbeit: "ist bei der Arbeit",
  heim: "geht nach Hause",
  spaziert: "macht einen Spaziergang",
  geht: "zieht weg",
  wartet: "wartet auf die Fähre (zieht weg)",
};

export interface Local {
  id: number;
  name: string;
  /** Wohnhaus (ID) oder null beim Wegzug */
  home: number | null;
  /** Arbeitsplatz (Schlüssel) oder null */
  job: string | null;
  state: LocalState;
  walk: Walk | null;
  at: Tile | null;
  /** Tage hintereinander mit Laune unter 30 (um 0 Uhr gezählt) */
  badDays: number;
  /** Reihenfolge des Einzugs (größer = später eingezogen) */
  moveIn: number;
  /** Tag des letzten Spaziergangs */
  walked: number;
}

export interface Job {
  key: string;
  name: string;
  /** wo gearbeitet wird */
  x: number;
  y: number;
  slots: number;
  /** nur für Bewohner dieses Hauses (Vermieten) */
  onlyHouse: number | null;
}

/** Stellen je Arbeitsplatz (Spec-Tabelle) */
export const JOB_SLOTS = {
  anleger: { klein: 3, mittel: 6, gross: 10 },
  hotel: 8,
  ferienhaus: 1,
  fahrradverleih: 2,
  spielzeugladen: 2,
  blumenladen: 2,
  restaurant: 4,
  apotheke: 2,
  leuchtturm: 1,
  kurhaus: 20,
  flugplatz: 3,
  gueterhalle: 2,
  vermieten: 1,
  korbverleih: 3,
  badeaufsicht: 2,
} as const;

export function shipSlots(type: string): number {
  if (type.startsWith("flieger")) return 1;
  if (type.startsWith("toewi")) return 2;
  if (type.startsWith("inselexpress")) return 3;
  return 6;
}

export const MAX_MOVE_IN = 5;
export const BAD_MOOD = 30;
export const BAD_DAYS = 7;
const WORK_FROM = 7 * 60 + 30;
const WORK_TO = 16 * 60 + 30;
const SPAN = 60;
const STROLL_FROM = 14 * 60;
const STROLL_SPAN = 2 * 60;
const JOB_MINUTE = 6 * 60;

export const JOB_REASON = { key: "arbeit", text: "Arbeit", value: 5 };
export const NO_JOB_REASON = { key: "keinearbeit", text: "keine Arbeit", value: -10 };

export interface SavedLocal {
  name: string;
  home: [number, number] | null;
  job: string | null;
  state: LocalState;
  badDays: number;
  moveIn: number;
}

export interface SavedLocals {
  seed: number;
  last: number;
  list: SavedLocal[];
}

const isWohn = (h: House) => h.kind === "wohnhaus";

export class Locals {
  readonly list: Local[] = [];
  private nextId = 1;
  private nextMoveIn = 1;
  private rng = { seed: 7 };
  last = 0;
  version = 0;
  private seen = "";
  private jobCache: { key: string; jobs: Job[] } = { key: "", jobs: [] };
  /** Gäste auf der Insel (für die Laune) */
  guestsOnIsland: () => number = () => 0;
  /** Lage für die Laune (Preise, Umwelt); Gäste und Einheimische setzt die Klasse selbst */
  context: () => Omit<LocalContext, "guests" | "locals"> = () => ({
    fahrpreis: 40,
    hafen: 1,
    env: 100,
    char: 100,
  });
  /** weitere Menschen auf der Insel (Gäste) für die Obergrenze */
  othersOnIsland: () => number = () => 0;
  /** Ereignisse für die Inselzeitung */
  onNews: ((e: NewsEvent) => void) | null = null;

  constructor(
    private world: World,
    private fleet: Fleet,
  ) {}

  reset(minute: number, seed = 7) {
    this.list.length = 0;
    this.nextId = 1;
    this.nextMoveIn = 1;
    this.rng.seed = seed;
    this.last = Math.floor(minute);
    this.version++;
  }

  private random(): number {
    return nextRandom(this.rng);
  }

  private newName(): string {
    const first = FIRST[Math.floor(this.random() * FIRST.length)]!;
    const last = LAST[Math.floor(this.random() * LAST.length)]!;
    return `${first} ${last}`;
  }

  /** Neues Spiel (oder alter Spielstand): jedes freie Zimmer bekommt eine Person, dann Arbeit */
  populate() {
    for (const h of this.world.houses.values()) {
      if (!isWohn(h)) continue;
      while (this.residents(h).length < h.rooms - h.rented) this.add(h, "zuhause");
    }
    this.assignJobs();
    this.version++;
  }

  private add(h: House, state: LocalState): Local {
    const l: Local = {
      id: this.nextId++,
      name: this.newName(),
      home: h.id,
      job: null,
      state,
      walk: null,
      at: null,
      badDays: 0,
      moveIn: this.nextMoveIn++,
      walked: -1,
    };
    this.list.push(l);
    return l;
  }

  /** Bewohner eines Hauses (auch wer gerade zuzieht) */
  residents(h: House): Local[] {
    return this.list.filter((l) => l.home === h.id);
  }

  /** Einheimische auf der Insel (ohne Zuziehende in Norddeich und ohne Wegziehende) */
  /** Stufe 0.19: Zuziehende, die in Norddeich auf die Fähre warten */
  waitingInNorddeich(): number {
    let n = 0;
    for (const l of this.list) if (l.state === "norddeich") n++;
    return n;
  }

  get count(): number {
    let n = 0;
    for (const l of this.list) if (l.state !== "norddeich" && l.home !== null) n++;
    return n;
  }

  /** Alle Arbeitsplätze mit Stellen */
  jobs(): Job[] {
    const key = `${this.world.version}|${this.fleet.ships.map((s) => s.uid).join(",")}`;
    if (key === this.jobCache.key) return this.jobCache.jobs;
    const out: Job[] = [];
    const piers = [...this.world.piers.values()].sort((a, b) => a.id - b.id);
    for (const p of piers) {
      out.push({
        key: `p:${p.x},${p.y}`,
        name: "Hafen (Anleger)",
        x: p.x,
        y: p.y,
        slots: JOB_SLOTS.anleger[p.size],
        onlyHouse: null,
      });
    }
    const harbor = piers[0];
    const air = this.world.airfield();
    for (const s of this.fleet.ships) {
      const plane = this.fleet.isPlane(s);
      const at = plane ? air : harbor;
      if (!at) continue;
      out.push({
        key: `s:${s.uid}`,
        name: `${plane ? "Flugzeug" : "Schiff"} ${shipType(s.type).name}`,
        x: at.x,
        y: at.y,
        slots: shipSlots(s.type),
        onlyHouse: null,
      });
    }
    for (const h of this.world.houses.values()) {
      if (h.kind !== "wohnhaus") {
        out.push({
          key: `h:${h.x},${h.y}`,
          name: HOUSE_NAME[h.kind],
          x: h.x,
          y: h.y,
          slots: JOB_SLOTS[h.kind],
          onlyHouse: null,
        });
      } else if (h.rented > 0) {
        out.push({
          key: `v:${h.x},${h.y}`,
          name: "Zimmer vermieten (zu Hause)",
          x: h.x,
          y: h.y,
          slots: JOB_SLOTS.vermieten,
          onlyHouse: h.id,
        });
      }
    }
    for (const sec of this.world.sections.values()) {
      if (sec.rental) {
        const t = sec.rental;
        out.push({
          key: `r:${t.x},${t.y}`,
          name: "Strandkorbverleih",
          x: t.x,
          y: t.y,
          slots: JOB_SLOTS.korbverleih,
          onlyHouse: null,
        });
      }
      if (sec.guard) {
        const t = sec.guard;
        out.push({
          key: `g:${t.x},${t.y}`,
          name: "Badeaufsicht",
          x: t.x,
          y: t.y,
          slots: JOB_SLOTS.badeaufsicht,
          onlyHouse: null,
        });
      }
    }
    this.jobCache = { key, jobs: out };
    return out;
  }

  job(key: string | null): Job | undefined {
    return key ? this.jobs().find((j) => j.key === key) : undefined;
  }

  totalSlots(): number {
    return this.jobs().reduce((a, j) => a + j.slots, 0);
  }

  /** Stellen weg → ohne Arbeit; dann freie Stellen an Leute ohne Arbeit (nächste zuerst) */
  assignJobs() {
    const jobs = this.jobs();
    const byKey = new Map(jobs.map((j) => [j.key, j]));
    const used = new Map<string, number>();
    for (const l of this.list) {
      if (!l.job) continue;
      const j = byKey.get(l.job);
      const n = used.get(l.job) ?? 0;
      if (!j || n >= j.slots || (j.onlyHouse !== null && j.onlyHouse !== l.home)) {
        this.loseJob(l);
        continue;
      }
      used.set(l.job, n + 1);
    }
    for (const l of this.list) {
      if (l.job || l.home === null || l.state === "norddeich") continue;
      const h = this.world.houses.get(l.home);
      if (!h) continue;
      let best: Job | null = null;
      let bestD = Infinity;
      for (const j of jobs) {
        if ((used.get(j.key) ?? 0) >= j.slots) continue;
        if (j.onlyHouse !== null && j.onlyHouse !== h.id) continue;
        const d = Math.abs(j.x - h.x) + Math.abs(j.y - h.y);
        if (d < bestD) {
          bestD = d;
          best = j;
        }
      }
      if (best) {
        l.job = best.key;
        used.set(best.key, (used.get(best.key) ?? 0) + 1);
        this.version++;
      }
    }
  }

  /** nur Stellen wegnehmen, die es nicht mehr gibt (neue Stellen gibt es morgens) */
  private dropLostJobs() {
    const byKey = new Map(this.jobs().map((j) => [j.key, j]));
    const used = new Map<string, number>();
    for (const l of this.list) {
      if (!l.job) continue;
      const j = byKey.get(l.job);
      const n = used.get(l.job) ?? 0;
      if (!j || n >= j.slots || (j.onlyHouse !== null && j.onlyHouse !== l.home)) this.loseJob(l);
      else used.set(l.job, n + 1);
    }
  }

  private loseJob(l: Local) {
    l.job = null;
    if (l.state === "arbeit") {
      // bei der Arbeit: nach Hause
      l.state = "zuhause";
    }
    this.version++;
  }

  private houseTile(l: Local): Tile | null {
    const h = l.home !== null ? this.world.houses.get(l.home) : undefined;
    return h ? { x: h.x, y: h.y } : null;
  }

  private harbor(): Tile | null {
    let best: { id: number; x: number; y: number } | null = null;
    for (const p of this.world.piers.values()) if (!best || p.id < best.id) best = p;
    return best ? { x: best.x, y: best.y } : null;
  }

  private walkTo(from: Tile, to: Tile, m: number): Walk {
    return timeWalk(this.world, findRoute(this.world, from, to) ?? straight(from, to), m);
  }

  /** Laune einer Person mit Gründen */
  mood(l: Local, ctx?: LocalContext): { mood: number; reasons: Reason[] } {
    const h = l.home !== null ? this.world.houses.get(l.home) : undefined;
    const c = ctx ?? this.fullContext();
    const reasons = h ? localReasons(this.world, h, c) : [];
    reasons.push(l.job ? { ...JOB_REASON } : { ...NO_JOB_REASON });
    return { mood: moodOf(reasons), reasons };
  }

  fullContext(): LocalContext {
    return { ...this.context(), guests: this.guestsOnIsland(), locals: this.count };
  }

  advance(now: number) {
    const end = Math.floor(now);
    if (end < this.last) {
      this.last = end;
      return;
    }
    const key = `${this.world.version}|${this.fleet.ships.length}`;
    if (key !== this.seen) {
      this.seen = key;
      this.rehouse(end);
      this.dropLostJobs();
    }
    for (let m = this.last + 1; m <= end; m++) this.step(m);
    this.last = end;
  }

  private step(m: number) {
    const day = Math.floor(m / MINUTES_PER_DAY);
    const tod = m - day * MINUTES_PER_DAY;
    if (tod === 0) this.midnight(day, m);
    if (tod === JOB_MINUTE) this.assignJobs();
    this.ships(m);
    for (const l of this.list) {
      if (!l.walk) continue;
      const w = l.walk;
      if (m < w.t0 + w.times[w.times.length - 1]!) continue;
      l.walk = null;
      if (l.state === "geht") {
        l.state = "wartet";
        l.at = this.harbor();
      } else if (l.state === "zurarbeit") l.state = "arbeit";
      else l.state = "zuhause";
      this.version++;
    }
    for (const l of this.list) {
      if (l.home === null) continue;
      if (l.state === "zuhause" && l.job && tod === WORK_FROM + (dayHash(l.id, day) % SPAN)) {
        const j = this.job(l.job);
        const home = this.houseTile(l);
        if (!j || !home) continue;
        if (j.onlyHouse !== null) {
          l.state = "arbeit";
        } else {
          l.state = "zurarbeit";
          l.walk = this.walkTo(home, j, m);
        }
        this.version++;
      } else if (l.state === "arbeit" && tod === WORK_TO + (dayHash(l.id + 7, day) % SPAN)) {
        const j = this.job(l.job);
        const home = this.houseTile(l);
        if (!j || j.onlyHouse !== null || !home) l.state = "zuhause";
        else {
          l.state = "heim";
          l.walk = this.walkTo(j, home, m);
        }
        this.version++;
      } else if (
        l.state === "zuhause" &&
        !l.job &&
        l.walked !== day &&
        tod === STROLL_FROM + (dayHash(l.id + 13, day) % STROLL_SPAN)
      ) {
        l.walked = day;
        const home = this.houseTile(l);
        const tiles = home ? strollTiles(this.world, home, () => this.random()) : null;
        if (tiles) {
          l.state = "spaziert";
          l.walk = timeWalk(this.world, tiles, m);
          this.version++;
        }
      }
    }
  }

  /** um 0 Uhr: schlechte Laune zählen, Wegzug, Zuzug */
  private midnight(day: number, m: number) {
    void day;
    const ctx = this.fullContext();
    for (const l of [...this.list]) {
      if (l.home === null || l.state === "norddeich") continue;
      l.badDays = this.mood(l, ctx).mood < BAD_MOOD ? l.badDays + 1 : 0;
      if (l.badDays >= BAD_DAYS) this.leave(l, m);
    }
    this.moveIn();
  }

  /** zieht weg: zum Anleger, dann mit der nächsten Fähre */
  leave(l: Local, m: number) {
    if (l.home !== null && l.state !== "norddeich") this.onNews?.({ k: "out", name: l.name });
    const from = this.posAt(l, m) ?? this.houseTile(l);
    l.home = null;
    l.job = null;
    l.badDays = 0;
    const target = this.harbor();
    if (l.state === "norddeich" || !target) {
      this.list.splice(this.list.indexOf(l), 1);
    } else if (from) {
      l.state = "geht";
      l.walk = this.walkTo(roundTile(from), target, m);
    } else {
      l.state = "wartet";
      l.walk = null;
      l.at = target;
    }
    this.version++;
  }

  /** freie Zimmer in Wohnhäusern (abzüglich Bewohner und Zuziehender) */
  private freeRooms(): House[] {
    const out: House[] = [];
    const count = new Map<number, number>();
    for (const l of this.list) if (l.home !== null) count.set(l.home, (count.get(l.home) ?? 0) + 1);
    for (const h of this.world.houses.values()) {
      if (!isWohn(h)) continue;
      const n = h.rooms - h.rented - (count.get(h.id) ?? 0);
      for (let k = 0; k < n; k++) out.push(h);
    }
    return out;
  }

  private moveIn() {
    let employed = 0;
    for (const l of this.list) if (l.job || l.state === "norddeich") employed++;
    // wer da ist und keine Arbeit hat, nimmt zuerst eine freie Stelle
    let jobless = 0;
    for (const l of this.list) if (!l.job && l.home !== null && l.state !== "norddeich") jobless++;
    const freeJobs = this.totalSlots() - employed - jobless;
    const rooms = this.freeRooms();
    const room = MAX_PEOPLE - this.othersOnIsland() - this.list.length;
    const n = Math.max(0, Math.min(freeJobs, rooms.length, MAX_MOVE_IN, room));
    for (let k = 0; k < n; k++) {
      const l = this.add(rooms[k]!, "norddeich");
      this.onNews?.({ k: "in", name: l.name });
    }
    if (n) this.version++;
  }

  /** Fähren: Zuziehende kommen mit einer Fähre aus Norddeich, Wegziehende fahren ab */
  private ships(m: number) {
    this.fleet.ships.forEach((s) => {
      const dur = tripMinutes(shipType(s.type));
      for (const t of s.trips) {
        if (t.from === "juist" && t.dep === m) {
          const before = this.list.length;
          for (let i = this.list.length - 1; i >= 0; i--) {
            if (this.list[i]!.state === "wartet") this.list.splice(i, 1);
          }
          if (before !== this.list.length) this.version++;
        }
        if (t.from === "norddeich" && t.dep + dur === m) {
          const arrive = arrivalTile(this.world, this.fleet, s.uid);
          for (const l of this.list) {
            if (l.state !== "norddeich") continue;
            const home = this.houseTile(l);
            if (!home) continue;
            const start = arrive ?? home;
            l.state = "kommt";
            l.walk = this.walkTo(start, home, m);
            this.version++;
          }
        }
      }
    });
  }

  /**
   * Zu viele Bewohner (mehr vermietet, Haus abgerissen): die zuletzt Eingezogenen ziehen in ein
   * Wohnhaus mit freiem Zimmer, sonst weg.
   */
  rehouse(m: number) {
    const over: Local[] = [];
    for (const l of this.list) {
      if (l.home === null) continue;
      if (!this.world.houses.has(l.home)) over.push(l);
    }
    for (const h of this.world.houses.values()) {
      if (!isWohn(h)) continue;
      const r = this.residents(h).sort((a, b) => b.moveIn - a.moveIn);
      const extra = r.length - (h.rooms - h.rented);
      if (extra > 0) over.push(...r.slice(0, extra));
    }
    if (!over.length) return;
    for (const l of over) {
      l.home = null;
      const rooms = this.freeRooms();
      if (rooms.length) {
        l.home = rooms[0]!.id;
        l.moveIn = this.nextMoveIn++;
        if (l.job?.startsWith("v:")) l.job = null;
      } else this.leave(l, m);
    }
    this.version++;
  }

  posAt(l: Local, minute: number): Tile | null {
    if (l.walk) {
      const w = l.walk;
      const t = minute - w.t0;
      const ts = w.times;
      if (t <= 0) return { ...w.tiles[0]! };
      if (t >= ts[ts.length - 1]!) return { ...w.tiles[w.tiles.length - 1]! };
      let k = 1;
      while (ts[k]! < t) k++;
      const a = w.tiles[k - 1]!;
      const b = w.tiles[k]!;
      const f = (t - ts[k - 1]!) / (ts[k]! - ts[k - 1]! || 1);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    }
    if (l.state === "wartet" && l.at) {
      const k = (l.id + 3) % 7;
      return { x: l.at.x + ((k % 3) - 1) * 0.22, y: l.at.y + (Math.floor(k / 3) - 1) * 0.22 };
    }
    return null;
  }

  visible(minute: number): { l: Local; x: number; y: number }[] {
    const out: { l: Local; x: number; y: number }[] = [];
    for (const l of this.list) {
      const p = this.posAt(l, minute);
      if (!p) continue;
      const o = l.walk ? ((l.id % 5) - 2) * 0.11 : 0;
      out.push({ l, x: p.x - o, y: p.y + o });
    }
    return out;
  }

  get(id: number): Local | undefined {
    return this.list.find((l) => l.id === id);
  }

  describe(l: Local): { name: string; home: string; job: string; doing: string } {
    const h = l.home !== null ? this.world.houses.get(l.home) : undefined;
    return {
      name: l.name,
      home: h ? `Wohnhaus (${h.x}, ${h.y})` : "–",
      job: this.job(l.job)?.name ?? "keine Arbeit",
      doing: LOCAL_STATE_TEXT[l.state],
    };
  }

  save(): SavedLocals {
    const ships = this.fleet.ships;
    return {
      seed: this.rng.seed,
      last: this.last,
      list: this.list.map((l) => {
        const h = l.home !== null ? this.world.houses.get(l.home) : undefined;
        let job = l.job;
        if (job?.startsWith("s:")) {
          const k = ships.findIndex((s) => `s:${s.uid}` === job);
          job = k >= 0 ? `s#${k}` : null;
        }
        return {
          name: l.name,
          home: h ? [h.x, h.y] : null,
          job,
          state: l.state,
          badDays: l.badDays,
          moveIn: l.moveIn,
        };
      }),
    };
  }

  /** Gespeicherte Einheimische übernehmen; wer gerade ging, ist am Ziel */
  load(s: SavedLocals) {
    this.reset(s.last, s.seed);
    const ships = this.fleet.ships;
    for (const o of s.list) {
      const h = o.home ? this.world.houseAt(o.home[0], o.home[1]) : undefined;
      let state = o.state;
      if (state === "kommt" || state === "heim" || state === "spaziert") state = "zuhause";
      if (state === "zurarbeit") state = "arbeit";
      if (state === "geht") state = "wartet";
      if (!h && state !== "wartet") continue;
      let job = o.job;
      if (job?.startsWith("s#")) {
        const ship = ships[Number(job.slice(2))];
        job = ship ? `s:${ship.uid}` : null;
      }
      this.list.push({
        id: this.nextId++,
        name: o.name,
        home: h ? h.id : null,
        job,
        state,
        walk: null,
        at: state === "wartet" ? this.harbor() : null,
        badDays: o.badDays,
        moveIn: o.moveIn,
        walked: -1,
      });
      this.nextMoveIn = Math.max(this.nextMoveIn, o.moveIn + 1);
    }
    // neue Stellen gibt es erst morgens; hier nur prüfen, ob die Stellen noch da sind
    this.dropLostJobs();
    this.version++;
  }
}

const roundTile = (t: Tile): Tile => ({ x: Math.round(t.x), y: Math.round(t.y) });

const STATES = Object.keys(LOCAL_STATE_TEXT);

/** Prüft gespeicherte Einheimische (fremde Daten) */
export function validLocals(x: unknown): x is SavedLocals {
  if (!x || typeof x !== "object") return false;
  const s = x as Record<string, unknown>;
  const int = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);
  if (!int(s.seed) || !int(s.last) || !Array.isArray(s.list) || s.list.length > 10_000)
    return false;
  return s.list.every((v: unknown) => {
    const o = (v ?? {}) as Record<string, unknown>;
    if (typeof o.name !== "string" || o.name.length > 40) return false;
    if (!STATES.includes(o.state as string)) return false;
    if (!int(o.badDays) || o.badDays < 0 || !int(o.moveIn)) return false;
    if (o.job !== null && (typeof o.job !== "string" || o.job.length > 40)) return false;
    return o.home === null || (Array.isArray(o.home) && o.home.length === 2 && o.home.every(int));
  });
}
