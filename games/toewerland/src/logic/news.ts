/**
 * Inselzeitung „Juister Klatschblatt“ (Spec Töwerland, „Inselzeitung (Version 0.16)“): sammelt die
 * Ereignisse einer Spielwoche und schreibt daraus am Monatsende eine Ausgabe. Alles kommt aus dem
 * eigenen Spiel; gleicher Spielstand → gleiche Zeitung.
 */
import type { World } from "./build.ts";
import { calendar, MINUTES_PER_DAY } from "./calendar.ts";
import { euro } from "./balance.ts";
import { dayHash } from "./guests.ts";
import { BAR_IDS, BAR_NAME, type BarId, type Reason } from "./mood.ts";
import { PLANE_TYPES, shipType } from "./ships.ts";
import type { Fleet } from "./fleet.ts";

/** so viele Ausgaben bleiben im Archiv */
export const KEEP_ISSUES = 8;
/** ab so viel Absturz seit der letzten Ausgabe wird ein Balken zur Schlagzeile */
export const BAR_DROP = 10;
/** ab so langer Wartezeit (Minuten) gibt es eine Meldung */
export const LONG_WAIT = 60;

/** Ereignisse, die Gäste und Einheimische melden */
export type NewsEvent =
  | { k: "arrived" }
  | { k: "cancelled"; n: number }
  | { k: "left"; waited: number }
  | { k: "beachFull" }
  | { k: "day"; onIsland: number; full: boolean }
  | { k: "in"; name: string }
  | { k: "out"; name: string }
  | { k: "empty" }
  | { k: "freight"; t: number; first: boolean };

export interface WeekLog {
  arrived: number;
  cancelled: number;
  maxWait: number;
  beachFull: number;
  full: boolean;
  peak: number;
  movedIn: string[];
  movedOut: string[];
  /** Stufe 0.19: Tage mit leeren Regalen, gelieferte Waren (t), erste Frachtfahrt */
  empty: number;
  freight: number;
  firstFreight: boolean;
}

/** Stand bei der letzten Ausgabe (zum Vergleichen) */
export interface NewsBase {
  counts: Record<string, number>;
  ships: string[];
  bars: Partial<Record<BarId, number | null>>;
  record: number;
}

export interface Voice {
  name: string;
  who: string;
  text: string;
}

export interface Issue {
  nr: number;
  day: number;
  date: string;
  title: string;
  sub: string;
  items: string[];
  voices: Voice[];
  bars: { id: BarId; name: string; value: number | null; trend: string }[];
  tides: string[];
  money: string | null;
}

export interface SavedNews {
  week: WeekLog;
  base: NewsBase;
  issues: Issue[];
}

/** Was die Zeitung beim Schreiben über die Insel wissen muss */
export interface NewsInput {
  day: number;
  bars: { id: BarId; value: number | null }[];
  guests: { id: number; name: string; reasons: Reason[] }[];
  locals: { id: number; name: string; reasons: Reason[] }[];
  tides: string[];
  /** Ergebnis des Monats, nur im Modus Wirtschaft */
  result: number | null;
}

const emptyWeek = (): WeekLog => ({
  arrived: 0,
  cancelled: 0,
  maxWait: 0,
  beachFull: 0,
  full: false,
  peak: 0,
  movedIn: [],
  movedOut: [],
  empty: 0,
  freight: 0,
  firstFreight: false,
});

/** Sätze der Stimmen je Laune-Grund: [gut, schlecht] */
export const GUEST_SAYS: Record<string, [string, string]> = {
  strand: ["Endlich Meer! Der Strand ist wunderbar.", "Am Strand war es nicht schön."],
  korb: ["Der Strandkorb war herrlich!", "Kein Strandkorb mehr frei – schade."],
  aufsicht: ["Mit der Badeaufsicht fühle ich mich sicher.", "Keine Badeaufsicht? Unheimlich."],
  voll: ["Am Strand war viel Platz.", "Der Strand war so voll, wir fanden keinen Platz."],
  weg: ["Vom Hafen nur ein paar Schritte – toll!", "So ein weiter Weg vom Hafen bis zum Zimmer!"],
  preise: ["So günstig war Urlaub noch nie.", "Ganz schön teuer hier!"],
  natur: ["Die Dünen sind so schön unberührt.", "Überall wird gebaut – wo ist die Natur?"],
  charakter: ["Juist ist noch richtig gemütlich.", "Das sieht ja aus wie in der Stadt!"],
  rad: ["Mit dem Rad bin ich überall schnell.", "Kein Rad mehr frei – also laufen."],
  spielzeug: ["Im Spielzeugladen gab es tolle Drachen!", "Der Spielzeugladen war leer."],
  blumen: ["Ich habe Blumen fürs Zimmer gekauft.", "Keine Blumen mehr da."],
  leuchtturm: ["Vom Leuchtturm sieht man bis zum Festland!", "Der Leuchtturm war zu."],
  restaurant: ["Das Essen im Restaurant war köstlich!", "Das Restaurant war zu voll."],
  regale: ["Die Läden sind gut gefüllt.", "Die Regale im Laden waren leer!"],
  fruehstueck: ["Das Frühstück war super.", "Kein Frühstück im Hotel – es fehlten die Waren!"],
  flug: [
    "Mit dem Inselflieger über das Watt – was für ein Blick!",
    "Der Flug war ganz schön wackelig.",
  ],
  warten: ["Die Fähre kam pünktlich.", "Stundenlang am Anleger – nie wieder!"],
};
export const LOCAL_SAYS: Record<string, [string, string]> = {
  vermietet: ["Ein paar Gäste im Haus sind nett.", "Bei mir im Haus wohnen fast nur noch Gäste."],
  nachbarn: ["Ich habe nette Nachbarn.", "Neben mir nur Ferienhäuser – keine Nachbarn mehr!"],
  gaeste: ["Schön, dass Gäste kommen.", "So viele Gäste – man kommt kaum noch durch."],
  fahrpreis: ["Die Fähre ist bezahlbar.", "Die Fähre ist viel zu teuer geworden."],
  hafen: ["Die Hafengebühr geht in Ordnung.", "Die Hafengebühr ist zu hoch!"],
  natur: ["Unsere Dünen sind gesund.", "Unsere Dünen leiden."],
  charakter: ["Juist bleibt Juist.", "Unsere Insel verliert ihren Charakter."],
  arbeit: ["Ich habe eine schöne Arbeit auf der Insel.", "Die Arbeit macht keinen Spaß."],
  keinearbeit: ["Ich suche noch Arbeit.", "Ich finde einfach keine Arbeit."],
  apotheke: ["Gut, dass wir eine Apotheke haben.", "Die Apotheke fehlt uns."],
  keineapotheke: ["Wir brauchen keine Apotheke.", "Für jedes Pflaster muss ich aufs Festland!"],
  blumen: ["Blumen gibt es gleich um die Ecke.", "Der Blumenladen ist weit weg."],
  fluglaerm: ["Die Flugzeuge stören mich nicht.", "Die Flugzeuge sind so laut!"],
};
const GUEST_DEFAULT = "Einfach schön hier!";
const LOCAL_DEFAULT = "Moin! Alles gut auf Juist.";

/** Füllmeldungen je Jahreszeit (wenn es sonst wenig zu berichten gibt) */
const SEASON_NEWS: Record<string, string> = {
  Frühling: "Die Möwen sind zurück: Auf Juist beginnt der Frühling.",
  Sommer: "Hochsaison: Am Strand ist es warm, das Wasser hat bis zu 19 Grad.",
  Herbst: "Herbststürme ziehen über die Insel – Drachensteigen am Strand!",
  Winter: "Ruhige Zeit: Die Strandkörbe sind eingelagert, die Insulaner trinken Tee.",
};

/** was gebaut ist, gezählt nach Art */
export function countWorld(world: World): Record<string, number> {
  const c: Record<string, number> = {};
  const add = (k: string, n = 1) => (c[k] = (c[k] ?? 0) + n);
  for (const h of world.houses.values()) add(h.kind);
  add("anleger", world.piers.size);
  add("uebergang", world.crossings.size);
  for (const s of world.sections.values()) {
    add("strandabschnitt");
    if (s.rental) add("korbverleih");
    if (s.guard) add("badeaufsicht");
  }
  let paths = 0;
  for (const p of world.paths) if (p) paths++;
  add("wege", paths);
  return c;
}

/** Namen für Meldungen: [Einzahl, Mehrzahl] */
const BUILD_NAME: Record<string, [string, string]> = {
  wohnhaus: ["Wohnhaus", "Wohnhäuser"],
  ferienhaus: ["Ferienhaus", "Ferienhäuser"],
  hotel: ["Hotel", "Hotels"],
  fahrradverleih: ["Fahrradverleih", "Fahrradverleihe"],
  anleger: ["Anleger", "Anleger"],
  uebergang: ["Strandübergang", "Strandübergänge"],
  strandabschnitt: ["Strandabschnitt", "Strandabschnitte"],
  korbverleih: ["Strandkorbverleih", "Strandkorbverleihe"],
  badeaufsicht: ["Badeaufsicht", "Badeaufsichten"],
  wege: ["Wegstück", "Wegstücke"],
  spielzeugladen: ["Spielzeugladen", "Spielzeugläden"],
  blumenladen: ["Blumenladen", "Blumenläden"],
  restaurant: ["Restaurant", "Restaurants"],
  apotheke: ["Apotheke", "Apotheken"],
  leuchtturm: ["Leuchtturm", "Leuchttürme"],
  kurhaus: ["Kurhaus", "Kurhäuser"],
  flugplatz: ["Flugplatz", "Flugplätze"],
  gueterhalle: ["Güterhalle", "Güterhallen"],
};

const plural = (n: number, k: string) => `${n} ${BUILD_NAME[k]![n === 1 ? 0 : 1]}`;
const names = (list: string[]) =>
  list.length <= 3
    ? list.join(list.length === 2 ? " und " : ", ").replace(/, ([^,]*)$/, " und $1")
    : `${list.slice(0, 3).join(", ")} und ${list.length - 3} weitere`;
const dateOf = (day: number) => {
  const c = calendar(day * MINUTES_PER_DAY);
  return `Tag ${c.dayOfSeason} · ${c.season} · Jahr ${c.year}`;
};
const hours = (m: number) => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} Std. ${r} Min.` : `${h} Std.`;
};

/** Stimme: Figur je Ausgabe fest gewählt, Satz zum stärksten Laune-Grund */
function voice(
  list: { id: number; name: string; reasons: Reason[] }[],
  nr: number,
  says: Record<string, [string, string]>,
  fallback: string,
  who: string,
): Voice | null {
  if (!list.length) return null;
  const sorted = [...list].sort((a, b) => a.id - b.id);
  const p = sorted[dayHash(nr, sorted.length + 17) % sorted.length]!;
  const top = [...p.reasons].sort(
    (a, b) => Math.abs(b.value) - Math.abs(a.value) || a.key.localeCompare(b.key),
  )[0];
  const s = top && says[top.key];
  return { name: p.name, who, text: s ? s[top.value >= 0 ? 0 : 1] : fallback };
}

export class News {
  week = emptyWeek();
  base: NewsBase = { counts: {}, ships: [], bars: {}, record: 0 };
  issues: Issue[] = [];
  /** zählt bei jeder neuen Ausgabe hoch */
  version = 0;

  constructor(
    private world: World,
    private fleet: Fleet,
  ) {}

  /** neues Spiel: Ausgangslage ist der Startort */
  reset() {
    this.week = emptyWeek();
    this.issues = [];
    this.base = { counts: countWorld(this.world), ships: this.shipNames(), bars: {}, record: 0 };
    this.version++;
  }

  private shipNames() {
    return this.fleet.ships.map((s) => shipType(s.type).name);
  }

  note(e: NewsEvent) {
    const w = this.week;
    switch (e.k) {
      case "arrived":
        w.arrived++;
        break;
      case "cancelled":
        w.cancelled += e.n;
        break;
      case "left":
        w.maxWait = Math.max(w.maxWait, e.waited);
        break;
      case "beachFull":
        w.beachFull++;
        break;
      case "day":
        w.peak = Math.max(w.peak, e.onIsland);
        if (e.full) w.full = true;
        break;
      case "in":
        w.movedIn.push(e.name);
        break;
      case "out":
        w.movedOut.push(e.name);
        break;
      case "empty":
        w.empty++;
        break;
      case "freight":
        w.freight = Math.round((w.freight + e.t) * 10) / 10;
        if (e.first) w.firstFreight = true;
        break;
    }
  }

  get latest(): Issue | null {
    return this.issues[this.issues.length - 1] ?? null;
  }

  /** am Monatsende: neue Ausgabe schreiben, Woche neu beginnen */
  publish(input: NewsInput): Issue {
    const issue = writeIssue((this.latest?.nr ?? 0) + 1, input, this.week, this.base, {
      counts: countWorld(this.world),
      ships: this.shipNames(),
    });
    this.issues.push(issue);
    if (this.issues.length > KEEP_ISSUES) this.issues.shift();
    this.base = {
      counts: countWorld(this.world),
      ships: this.shipNames(),
      bars: Object.fromEntries(input.bars.map((b) => [b.id, b.value])),
      record: Math.max(this.base.record, this.week.peak),
    };
    this.week = emptyWeek();
    this.version++;
    return issue;
  }

  save(): SavedNews {
    return { week: this.week, base: this.base, issues: this.issues };
  }

  load(s: SavedNews | undefined) {
    if (!s) return this.reset();
    this.week = { ...emptyWeek(), ...s.week };
    this.base = s.base;
    this.issues = s.issues.slice(-KEEP_ISSUES);
    this.version++;
  }
}

/** Eine Ausgabe schreiben (reine Funktion, für die Tests) */
export function writeIssue(
  nr: number,
  input: NewsInput,
  week: WeekLog,
  base: NewsBase,
  now: { counts: Record<string, number>; ships: string[] },
): Issue {
  const built: [string, number][] = [];
  const gone: [string, number][] = [];
  for (const k of Object.keys(BUILD_NAME)) {
    const d = (now.counts[k] ?? 0) - (base.counts[k] ?? 0);
    if (d > 0) built.push([k, d]);
    if (d < 0) gone.push([k, -d]);
  }
  const newShips = now.ships.filter(
    (n, i) =>
      now.ships.slice(0, i + 1).filter((x) => x === n).length >
      base.ships.filter((x) => x === n).length,
  );
  const drops = input.bars
    .map((b) => ({ b, before: base.bars[b.id] }))
    .filter(
      (x): x is { b: { id: BarId; value: number }; before: number } =>
        x.b.value !== null && typeof x.before === "number" && x.before - x.b.value >= BAR_DROP,
    )
    .sort((a, b) => b.before - b.b.value - (a.before - a.b.value));

  // Schlagzeile nach Rangfolge
  let title = "Ruhige Woche auf Juist";
  let sub = "Nichts Aufregendes passiert – genau so mögen es die Insulaner.";
  let topic = "ruhig";
  const count = (k: string) => built.find((b) => b[0] === k)?.[1] ?? 0;
  const houses = count("wohnhaus") + count("ferienhaus");
  if (week.full) {
    [title, sub, topic] = [
      "Juist ist voll!",
      "Kein Platz mehr: Diese Woche konnte niemand mehr buchen.",
      "voll",
    ];
  } else if (week.movedOut.length) {
    const n = week.movedOut.length;
    title = n === 1 ? `${week.movedOut[0]} zieht weg` : `${n} Einheimische ziehen weg`;
    sub = `Tschüss, ${names(week.movedOut)}! Wer lange unzufrieden ist, verlässt die Insel.`;
    topic = "weg";
  } else if (week.empty) {
    title = "Leere Regale auf Juist!";
    sub = `An ${week.empty === 1 ? "einem Tag" : `${week.empty} Tagen`} fehlten Waren in Läden und Hotels – mehr Frachtfahrten planen!`;
    topic = "waren";
  } else if (drops.length) {
    const d = drops[0]!;
    title = `${BAR_NAME[d.b.id]} im Sinkflug`;
    sub = `Der Balken fiel seit der letzten Ausgabe von ${d.before} auf ${d.b.value}.`;
    topic = "balken";
  } else if (week.movedIn.length) {
    const n = week.movedIn.length;
    title = n === 1 ? "Neu auf der Insel" : `${n} neue Insulaner`;
    sub = `Herzlich willkommen, ${names(week.movedIn)}!`;
    topic = "zuzug";
  } else if (count("kurhaus")) {
    [title, sub, topic] = [
      "Das Kurhaus ist eröffnet!",
      "Das große weiße Haus am Strand begrüßt seine ersten Gäste.",
      "bau",
    ];
  } else if (count("flugplatz")) {
    [title, sub, topic] = [
      "Juist hebt ab: Der Flugplatz ist eröffnet!",
      "Jetzt kommen Gäste auch mit dem Inselflieger auf die Insel.",
      "bau",
    ];
  } else if (week.firstFreight) {
    [title, sub, topic] = [
      "Die erste Frachtfahrt ist da!",
      "Kisten voller Waren für Läden, Hotels und Restaurants sind in der Güterhalle angekommen.",
      "fracht",
    ];
  } else if (count("leuchtturm")) {
    [title, sub, topic] = [
      "Neuer Leuchtturm für Juist",
      "Rot und weiß leuchtet er jetzt über der Insel.",
      "bau",
    ];
  } else if (newShips.length) {
    const plane = PLANE_TYPES.some((p) => p.name === newShips[0]);
    title = `${plane ? "Neues Flugzeug" : "Neues Schiff"}: ${newShips[0]}`;
    sub = "Die Gemeinde hat ihre Flotte vergrößert. Mehr Plätze für Gäste!";
    topic = "schiff";
  } else if (count("anleger")) {
    [title, sub, topic] = [
      "Neuer Anleger im Hafen",
      "Jetzt können mehr Schiffe gleichzeitig anlegen.",
      "bau",
    ];
  } else if (count("strandabschnitt")) {
    [title, sub, topic] = [
      "Mehr Strand für alle",
      "Ein neuer Strandabschnitt ist eröffnet.",
      "bau",
    ];
  } else if (count("fahrradverleih")) {
    [title, sub, topic] = ["Räder für alle!", "Ein neuer Fahrradverleih hat aufgemacht.", "bau"];
  } else if (houses >= 2) {
    [title, sub, topic] = [`${houses} neue Häuser`, "Auf Juist wird fleißig gebaut.", "bau"];
  } else if (week.peak > base.record && week.peak > 0) {
    title = "Gäste-Rekord!";
    sub = `So viele Gäste waren noch nie gleichzeitig auf der Insel: ${week.peak}.`;
    topic = "rekord";
  }

  // Meldungen
  const items: string[] = [];
  if (built.length && topic !== "bau")
    items.push(`Neu gebaut: ${built.map(([k, n]) => plural(n, k)).join(", ")}.`);
  else if (built.length > 1)
    items.push(`Außerdem neu: ${built.map(([k, n]) => plural(n, k)).join(", ")}.`);
  if (gone.length) items.push(`Abgerissen: ${gone.map(([k, n]) => plural(n, k)).join(", ")}.`);
  if (week.movedIn.length && topic !== "zuzug")
    items.push(`Zugezogen: ${names(week.movedIn)}. Herzlich willkommen!`);
  if (week.movedOut.length && topic !== "weg") items.push(`Weggezogen: ${names(week.movedOut)}.`);
  if (newShips.length && topic !== "schiff")
    items.push(`Neu in der Flotte: ${newShips.join(", ")}.`);
  if (week.freight > 0)
    items.push(`${String(week.freight).replace(".", ",")} t Waren kamen mit dem Frachtschiff.`);
  items.push(
    week.arrived
      ? `${week.arrived} Gäste sind diese Woche angereist.`
      : "Diese Woche ist kein Gast angereist – fährt die Fähre?",
  );
  if (week.cancelled)
    items.push(`${week.cancelled} Gäste haben abgesagt: Auf der Fähre war kein Platz.`);
  if (week.maxWait >= LONG_WAIT)
    items.push(`Rekord-Wartezeit: Ein Gast wartete ${hours(week.maxWait)} am Anleger.`);
  if (week.beachFull)
    items.push(
      `Strand voll! ${week.beachFull === 1 ? "Ein Gast fand" : `${week.beachFull}-mal fanden Gäste`} keinen Platz am Strand.`,
    );
  if (topic !== "rekord" && week.peak > base.record && base.record > 0)
    items.push(`Gäste-Rekord: ${week.peak} Gäste waren gleichzeitig auf der Insel.`);
  if (items.length < 3) items.push(SEASON_NEWS[calendar(input.day * MINUTES_PER_DAY).season]!);
  if (items.length < 3)
    items.push("Die Insulaner wünschen allen Gästen eine schöne Zeit auf Juist.");

  const voices = [
    voice(input.guests, nr, GUEST_SAYS, GUEST_DEFAULT, "Gast"),
    voice(input.locals, nr + 101, LOCAL_SAYS, LOCAL_DEFAULT, "wohnt auf Juist"),
  ].filter((v): v is Voice => v !== null);

  const bars = BAR_IDS.flatMap((id) => {
    const b = input.bars.find((x) => x.id === id);
    if (!b) return [];
    const before = base.bars[id];
    let trend = "→";
    if (b.value !== null && typeof before === "number") {
      if (b.value > before) trend = "↑";
      else if (b.value < before) trend = "↓";
    }
    return [{ id, name: BAR_NAME[id], value: b.value, trend }];
  });

  const money =
    input.result === null
      ? null
      : input.result >= 0
        ? `Kasse: Die Gemeinde macht ${euro(input.result)} Gewinn.`
        : `Kasse: Die Gemeinde macht ${euro(-input.result)} Verlust.`;

  return {
    nr,
    day: input.day,
    date: dateOf(input.day),
    title,
    sub,
    items: items.slice(0, 5),
    voices,
    bars,
    tides: input.tides,
    money,
  };
}

const str = (x: unknown) => typeof x === "string" && x.length < 400;
const int = (x: unknown) => Number.isInteger(x) && (x as number) >= 0;

export function validNews(x: unknown): x is SavedNews {
  if (!x || typeof x !== "object") return false;
  const s = x as SavedNews;
  const w = s.week;
  if (!w || ![w.arrived, w.cancelled, w.maxWait, w.beachFull, w.peak].every(int)) return false;
  if (typeof w.full !== "boolean") return false;
  if (![w.movedIn, w.movedOut].every((l) => Array.isArray(l) && l.length < 6000 && l.every(str)))
    return false;
  const b = s.base;
  if (!b || typeof b.counts !== "object" || !Array.isArray(b.ships) || !int(b.record)) return false;
  if (!Object.values(b.counts).every(int) || !b.ships.every(str)) return false;
  if (typeof b.bars !== "object" || b.bars === null) return false;
  if (!Array.isArray(s.issues) || s.issues.length > 50) return false;
  return s.issues.every(
    (i) =>
      i &&
      int(i.nr) &&
      int(i.day) &&
      [i.date, i.title, i.sub].every(str) &&
      Array.isArray(i.items) &&
      i.items.every(str) &&
      Array.isArray(i.voices) &&
      i.voices.every((v) => v && [v.name, v.who, v.text].every(str)) &&
      Array.isArray(i.bars) &&
      Array.isArray(i.tides) &&
      i.tides.every(str) &&
      (i.money === null || str(i.money)),
  );
}
