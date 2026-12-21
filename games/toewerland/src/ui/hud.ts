import "./style.css";
import { calendar, formatClock, tideTime, type Speed } from "../logic/calendar.ts";
import { extrema, type TideModel } from "../logic/tide.ts";
import type { Clock } from "../logic/clock.ts";

export interface HudOptions {
  stage: HTMLElement;
  clock: Clock;
  model: TideModel;
  attribution: string;
  /** Wasserstand in cm über NHN, offset Spielminuten ab jetzt */
  levelAt: (offset: number) => number;
  zoom: (step: number) => void;
  /** Menü öffnen */
  onMenu: () => void;
  /** Name und Spielart für die Anzeige */
  player: () => string;
  /** Menschen auf der Insel: kurze Zeile und Einzelheiten (leer = ausblenden) */
  people: () => { line: string; details: string[] };
  /** Kasse (nur Wirtschaft), sonst null */
  cash: () => { text: string; minus: boolean } | null;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = "") => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** Obere Leiste (Datum, Uhr, Pegel, Tempo), Zoom-Knöpfe und Quellenangabe als DOM-Ebene. */
export function createHud(o: HudOptions) {
  const layer = el("div", "tw-layer");
  const top = el("div", "tw-top");
  const info = el("div", "tw-panel tw-info");
  const date = el("span", "tw-date");
  date.dataset.testid = "datum";
  const time = el("span", "tw-time");
  time.dataset.testid = "uhr";
  const player = el("span", "tw-player");
  player.dataset.testid = "spieler";
  const people = el("button", "tw-people");
  people.type = "button";
  people.dataset.testid = "leute";
  people.setAttribute("aria-label", "Menschen auf der Insel");
  const details = el("ul", "tw-people-details");
  details.dataset.testid = "leute-details";
  details.hidden = true;
  people.addEventListener("click", () => {
    details.hidden = !details.hidden;
    update();
  });
  const cash = el("span", "tw-cash");
  cash.dataset.testid = "kasse";
  info.append(date, time, player, cash, people, details);
  const tide = el("div", "tw-panel tw-tide");
  const level = el("span", "tw-level");
  level.dataset.testid = "pegel";
  const next = el("span", "tw-next");
  next.dataset.testid = "tide-naechste";
  tide.append(level, next);

  const speeds = el("div", "tw-speeds");
  const buttons = new Map<Speed, HTMLButtonElement>();
  for (const [s, label, name] of [
    [0, "⏸", "Pause"],
    [1, "1×", "Tempo 1"],
    [2, "2×", "Tempo 2"],
    [4, "4×", "Tempo 4"],
  ] as const) {
    const b = el("button", "tw-btn", label);
    b.type = "button";
    b.setAttribute("aria-label", name);
    b.dataset.testid = `tempo-${s}`;
    b.addEventListener("click", () => {
      o.clock.setSpeed(s);
      update();
    });
    buttons.set(s, b);
    speeds.append(b);
  }
  const menuBtn = el("button", "tw-btn", "☰");
  menuBtn.type = "button";
  menuBtn.setAttribute("aria-label", "Menü");
  menuBtn.dataset.testid = "menu-knopf";
  menuBtn.addEventListener("click", () => o.onMenu());
  speeds.append(menuBtn);
  top.append(info, tide, speeds);

  const zoom = el("div", "tw-zoom");
  for (const [label, step, name] of [
    ["+", 1, "Hineinzoomen"],
    ["−", -1, "Herauszoomen"],
  ] as const) {
    const b = el("button", "tw-btn", label);
    b.type = "button";
    b.setAttribute("aria-label", name);
    b.dataset.testid = step > 0 ? "zoom-plus" : "zoom-minus";
    b.addEventListener("click", () => o.zoom(step));
    zoom.append(b);
  }

  const attr = el("div", "tw-attr", o.attribution);
  attr.dataset.testid = "quelle";
  layer.append(top, zoom, attr);
  o.stage.append(layer);
  // Berührungen der Knöpfe nicht an die Karte durchreichen: Phaser sieht sonst den Anfang, aber
  // nicht das Ende und hält den Finger für weiter aufgesetzt (dann wird jeder Tipp zum Zoomen).
  for (const t of ["touchstart", "touchmove", "touchend", "touchcancel"]) {
    layer.addEventListener(t, (e) => e.stopPropagation());
  }

  let cachedDay = -1;
  let nextEx: ReturnType<typeof extrema> = [];

  function update() {
    const c = calendar(o.clock.minute);
    date.textContent = `Tag ${c.dayOfSeason} · ${c.season} · Jahr ${c.year}`;
    time.textContent = formatClock(c);
    player.textContent = o.player();
    const money = o.cash();
    cash.hidden = !money;
    if (money) {
      cash.textContent = money.text;
      cash.classList.toggle("tw-minus", money.minus);
    }
    const p = o.people();
    people.textContent = p.line;
    people.hidden = !p.line;
    if (!details.hidden) {
      const text = p.details.join("\n");
      if (details.dataset.text !== text) {
        details.dataset.text = text;
        details.replaceChildren(...p.details.map((d) => el("li", "", d)));
      }
    }
    const lvl = Math.round(o.levelAt(0));
    const rising = o.levelAt(10) > o.levelAt(0);
    level.textContent = `Pegel ${lvl > 0 ? "+" : ""}${lvl} cm ${rising ? "↑" : "↓"}`;
    // nächstes Hoch- und Niedrigwasser (einmal je Spielstunde neu berechnet)
    const hourKey = Math.floor(o.clock.minute / 60);
    if (hourKey !== cachedDay) {
      cachedDay = hourKey;
      const now = tideTime(o.clock.minute);
      nextEx = extrema(o.model, now, now + 26 * 3600000);
    }
    const now = tideTime(o.clock.minute);
    const fmt = (ms: number) => formatClock(calendar(o.clock.minute + (ms - now) / 60000));
    const coming = nextEx.filter((e) => e.ms > now).slice(0, 2);
    next.textContent = coming.length
      ? coming
          .map((e) => `${e.kind === "hoch" ? "Hochwasser" : "Niedrigwasser"} ${fmt(e.ms)}`)
          .join(" · ")
      : "–";
    for (const [s, b] of buttons) {
      const on = s === 0 ? o.clock.paused : !o.clock.paused && o.clock.speed === s;
      b.setAttribute("aria-pressed", String(on));
    }
  }

  return { update, layer };
}
