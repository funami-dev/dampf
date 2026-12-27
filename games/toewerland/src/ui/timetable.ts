import { MINUTES_PER_DAY, calendar, formatClock, tideTime } from "../logic/calendar.ts";
import { TRIP_TEXT, PLAN_DAYS, type Fleet, type OwnedShip, type Trip } from "../logic/fleet.ts";
import {
  FLIGHT_FROM,
  FLIGHT_TO,
  PLANE_TYPES,
  SHIP_TYPES,
  shipType,
  tripMinutes,
  type ShipType,
} from "../logic/ships.ts";
import { waterLevel, windows, type TideModel } from "../logic/tide.ts";
import type { Clock } from "../logic/clock.ts";
import type { Guests } from "../logic/guests.ts";
import type { Economy } from "../logic/economy.ts";
import { SELL_SHARE, euro, shipEcon } from "../logic/balance.ts";

export interface TimetableOptions {
  layer: HTMLElement;
  fleet: Fleet;
  model: TideModel;
  clock: Clock;
  guests?: Guests;
  economy?: Economy;
}

const SVGNS = "http://www.w3.org/2000/svg";
const W = 1000;
const H = 170;
const LEVEL_TOP = 200;
const LEVEL_BOTTOM = -200;
const BAR_Y = 128;
const BAR_H = 30;

const fmtCm = (cm: number) => `${cm > 0 ? "+" : cm < 0 ? "−" : ""}${Math.abs(Math.round(cm))} cm`;
const fmtM = (cm: number) => `${(cm / 100).toFixed(2).replace(".", ",")} m`;
const clockAt = (m: number) => formatClock(calendar(m));

/** Text für den Zustand eines Schiffs */
export function shipStatus(fleet: Fleet, s: OwnedShip, now: number, aboard = 0): string {
  const st = fleet.state(s, now);
  const air = fleet.isPlane(s);
  if (st.kind === "juist") return air ? "steht in Juist" : "liegt in Juist";
  if (st.kind === "norddeich") return air ? "steht in Norddeich" : "liegt in Norddeich";
  const to = st.trip.from === "juist" ? "Norddeich" : "Juist";
  const left = Math.ceil(st.minutes * (1 - st.progress));
  const pax = aboard ? `, ${aboard} ${aboard === 1 ? "Gast" : "Gäste"} an Bord` : "";
  return `${air ? "fliegt" : "unterwegs"} nach ${to} (noch ${left} min${pax})`;
}

/** Zeichen vor dem Namen im Fahrplan */
const mark = (t: ShipType) => (t.air ? "✈ " : "⛴ ");

/**
 * Fahrplan (Spec Töwerland, „Dritte Stufe: Hafen und Fahrplan“): Zeitleiste eines Tages mit
 * Tidekurve und Tide-Fenstern; Fahrten antippen, ziehen, löschen; Vorschlag und „wie gestern“.
 */
export function createTimetable(o: TimetableOptions) {
  const { fleet, model, clock } = o;
  const panel = document.createElement("div");
  panel.className = "tw-plan";
  panel.dataset.testid = "fahrplan";
  panel.hidden = true;
  o.layer.append(panel);

  let dayOffset = 0;
  let uid = 0;
  let selected: Trip | null = null;
  let hint = "";
  let showFleet = false;
  let drawnKey = "";
  /** während eine Fahrt gezogen wird, nicht neu zeichnen */
  let dragging = false;

  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = "") => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const btn = (text: string, testid: string, onClick: () => void, cls = "") => {
    const b = el("button", `tw-btn ${cls}`, text);
    b.type = "button";
    b.dataset.testid = testid;
    b.addEventListener("click", onClick);
    return b;
  };
  const svgEl = (tag: string, attrs: Record<string, string | number>) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
    return e;
  };

  const today = () => Math.floor(clock.minute / MINUTES_PER_DAY);
  const day = () => today() + dayOffset;
  const ship = () => fleet.get(uid) ?? fleet.ships[0];
  const say = (text: string) => {
    hint = text;
    render(true);
  };

  function render(force = false) {
    if (panel.hidden || (dragging && !force)) return;
    const s = ship();
    if (s) uid = s.uid;
    // Neu zeichnen bei Änderungen oder alle 5 Spielminuten (Jetzt-Linie, Zustand)
    const key = `${fleet.version}|${day()}|${uid}|${Math.floor(clock.minute / 5)}|${showFleet}|${dayOffset}|${o.guests?.version ?? 0}`;
    if (!force && key === drawnKey) return;
    drawnKey = key;

    const head = el("div", "tw-plan-head");
    const c = calendar(day() * MINUTES_PER_DAY + 1);
    const label = ["Heute", "Morgen", "Übermorgen"][dayOffset]!;
    const dayLabel = el("span", "tw-plan-day", `${label} · Tag ${c.dayOfSeason} · ${c.season}`);
    dayLabel.dataset.testid = "fahrplan-tag";
    const prev = btn("◀", "fahrplan-tag-zurueck", () => {
      dayOffset = Math.max(0, dayOffset - 1);
      selected = null;
      say("");
    });
    prev.disabled = dayOffset === 0;
    const next = btn("▶", "fahrplan-tag-vor", () => {
      dayOffset = Math.min(PLAN_DAYS - 1, dayOffset + 1);
      selected = null;
      say("");
    });
    next.disabled = dayOffset === PLAN_DAYS - 1;
    head.append(el("strong", "", "Fahrplan"), prev, dayLabel, next, btn("✕", "fahrplan-zu", close));

    const tabs = el("div", "tw-plan-tabs");
    for (const sh of fleet.ships) {
      const sty = shipType(sh.type);
      const b = btn(mark(sty) + sty.name, `fahrplan-schiff-${sh.uid}`, () => {
        uid = sh.uid;
        selected = null;
        say("");
      });
      b.setAttribute("aria-pressed", String(sh.uid === uid));
      const st = el(
        "span",
        "tw-plan-status",
        shipStatus(fleet, sh, clock.minute, o.guests?.aboard(sh.uid) ?? 0),
      );
      st.dataset.testid = `schiff-status-${sh.uid}`;
      b.append(st);
      tabs.append(b);
    }
    tabs.append(
      btn(fleet.world.airfield() ? "+ Schiff / Flugzeug" : "+ Schiff", "flotte-dazu", () => {
        showFleet = !showFleet;
        render(true);
      }),
    );

    const parts: HTMLElement[] = [head, tabs];
    if (showFleet) parts.push(fleetList());
    if (s) parts.push(...shipView(s));
    const h = el("p", "tw-plan-hint", hint);
    h.dataset.testid = "fahrplan-hinweis";
    parts.push(h);
    panel.replaceChildren(...parts);
  }

  function fleetList(): HTMLElement {
    const box = el("div", "tw-plan-fleet");
    const free = fleet.canAddShip();
    const econ = o.economy;
    box.append(
      el(
        "p",
        "tw-plan-small",
        !free
          ? "Kein freier Liegeplatz – baue einen weiteren oder größeren Anleger."
          : econ?.hasCash
            ? `Schiff kaufen (in der Kasse: ${euro(econ.cash)}):`
            : "Schiff dazuholen (im Kreativ-Modus kostenlos):",
      ),
    );
    for (const t of SHIP_TYPES) {
      const b = btn(
        `${t.name} · ${t.pax} Plätze · Tiefgang ${fmtM(t.draft)} · ${t.knots} kn${t.estimated ? " (geschätzt)" : ""}${econ?.hasCash ? ` · ${euro(shipEcon(t.id).price)}` : ""}`,
        `flotte-${t.id}`,
        () => {
          const price = shipEcon(t.id).price;
          if (econ && !econ.canPay(price)) {
            say("Zu wenig Geld in der Kasse.");
            return;
          }
          const added = fleet.addShip(t.id);
          if (added) {
            econ?.spend("schiffe", econ.hasCash ? price : 0);
            uid = added.uid;
            showFleet = false;
            say(`${t.name} gehört jetzt zur Flotte.`);
          }
        },
        "tw-plan-shipbtn",
      );
      b.disabled = !free || (!!econ && !econ.canPay(shipEcon(t.id).price));
      box.append(b);
    }
    // Inselflieger (Stufe 0.18): nur mit Flugplatz
    if (fleet.world.airfield()) {
      const freeAir = fleet.canAddPlane();
      box.append(
        el(
          "p",
          "tw-plan-small",
          freeAir
            ? "Flugzeug dazuholen (fliegt zwischen 8 und 20 Uhr, egal wie die Tide steht):"
            : "Kein Abstellplatz mehr – am Flugplatz stehen höchstens 3 Flugzeuge.",
        ),
      );
      for (const t of PLANE_TYPES) {
        const price = shipEcon(t.id).price;
        const b = btn(
          `✈ ${t.name} · ${t.pax} Plätze · Flug ${tripMinutes(t)} min${econ?.hasCash ? ` · ${euro(price)}` : ""}`,
          `flotte-${t.id}`,
          () => {
            if (econ && !econ.canPay(price)) {
              say("Zu wenig Geld in der Kasse.");
              return;
            }
            const added = fleet.addShip(t.id);
            if (added) {
              econ?.spend("schiffe", econ.hasCash ? price : 0);
              uid = added.uid;
              showFleet = false;
              say(`${t.name} gehört jetzt zur Flotte.`);
            }
          },
          "tw-plan-shipbtn",
        );
        b.disabled = !freeAir || (!!econ && !econ.canPay(price));
        box.append(b);
      }
    }
    return box;
  }

  function shipView(s: OwnedShip): HTMLElement[] {
    const t = shipType(s.type);
    const dur = tripMinutes(t);
    const min = fleet.minLevel(t);
    const info = el(
      "p",
      "tw-plan-small",
      t.air
        ? `${t.pax} Plätze · Flug ${dur} min · fliegt zwischen 8 und 20 Uhr (die Tide spielt keine Rolle)`
        : `${t.pax} Plätze · Tiefgang ${fmtM(t.draft)} · ${t.knots} kn · Fahrt ${dur} min · fährt ab Pegel ${fmtCm(min)}`,
    );
    const d0 = day() * MINUTES_PER_DAY;
    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`,
      class: "tw-plan-svg",
      role: "img",
      "aria-label": "Tidekurve und Fahrten",
    }) as SVGSVGElement;
    svg.dataset.testid = "fahrplan-leiste";
    const xOf = (m: number) => ((m - d0) / MINUTES_PER_DAY) * W;
    const yOf = (cm: number) => ((LEVEL_TOP - cm) / (LEVEL_TOP - LEVEL_BOTTOM)) * (BAR_Y - 6);

    svg.append(svgEl("rect", { x: 0, y: 0, width: W, height: H, class: "tw-plan-bg" }));
    const greens = t.air
      ? [{ a: FLIGHT_FROM, b: FLIGHT_TO }]
      : windows(model, tideTime(d0), tideTime(d0 + MINUTES_PER_DAY), min).map((w) => ({
          a: (w.start - tideTime(d0)) / 60000,
          b: (w.end - tideTime(d0)) / 60000,
        }));
    for (const { a, b } of greens) {
      svg.append(
        svgEl("rect", {
          x: (a / 1440) * W,
          y: 0,
          width: ((b - a) / 1440) * W,
          height: H,
          class: "tw-plan-window",
        }),
      );
    }
    for (let hh = 0; hh <= 24; hh += 3) {
      const x = (hh / 24) * W;
      svg.append(svgEl("line", { x1: x, x2: x, y1: 0, y2: H, class: "tw-plan-grid" }));
      const tx = svgEl("text", { x: Math.min(x + 4, W - 30), y: H - 4, class: "tw-plan-tick" });
      tx.textContent = `${hh}`;
      svg.append(tx);
    }
    let pts = "";
    for (let m = 0; m <= MINUTES_PER_DAY; m += 10) {
      pts += `${(m / 1440) * W},${yOf(waterLevel(model, tideTime(d0 + m)))} `;
    }
    svg.append(svgEl("polyline", { points: pts, class: "tw-plan-curve" }));
    if (!t.air)
      svg.append(svgEl("line", { x1: 0, x2: W, y1: yOf(min), y2: yOf(min), class: "tw-plan-min" }));
    if (dayOffset === 0) {
      const x = xOf(clock.minute);
      svg.append(svgEl("line", { x1: x, x2: x, y1: 0, y2: H, class: "tw-plan-now" }));
    }

    const trips = fleet.tripsOn(s.uid, day());
    // Fahrten vom Vortag, die in diesen Tag hineinreichen
    const before = fleet.tripsOn(s.uid, day() - 1).filter((x) => x.dep + dur > d0);
    for (const tr of [...before, ...trips]) svg.append(tripBar(s, tr, xOf, dur));

    attachPointer(svg, s, d0);

    const list = el("ol", "tw-plan-list");
    trips.forEach((tr, i) => {
      const to = tr.from === "juist" ? "Norddeich" : "Juist";
      const from = tr.from === "juist" ? "Juist" : "Norddeich";
      const load = o.guests?.loads.get(`${s.uid}:${tr.dep}`);
      const pax = load === undefined ? "" : ` · ${load} ${load === 1 ? "Gast" : "Gäste"}`;
      const li = el(
        "li",
        "",
        `ab ${from} ${clockAt(tr.dep)} → an ${to} ${clockAt(tr.dep + dur)}${pax}`,
      );
      li.dataset.testid = `fahrt-${i}`;
      if (tr === selected) li.className = "tw-plan-sel";
      list.append(li);
    });
    if (!trips.length)
      list.append(
        el(
          "li",
          "tw-plan-small",
          `Noch keine ${t.air ? "Flüge" : "Fahrten"} – tippe in ein grünes Fenster.`,
        ),
      );

    const actions = el("div", "tw-plan-actions");
    actions.append(
      btn("Vorschlag", "fahrplan-vorschlag", () => {
        const n = fleet.suggest(s.uid, day(), clock.minute);
        say(n ? `${n} Fahrten eingeplant.` : "Keine weitere Fahrt passt an diesem Tag.");
      }),
      btn("Wie gestern", "fahrplan-wie-gestern", () => {
        const n = fleet.copyYesterday(s.uid, day(), clock.minute);
        say(n ? `${n} Fahrten von gestern übernommen.` : "Von gestern passt keine Fahrt.");
      }),
    );
    if (selected && trips.includes(selected)) {
      const sel = selected;
      actions.append(
        btn(
          "Fahrt löschen",
          "fahrplan-loeschen",
          () => {
            const n = fleet.removeTrip(s.uid, sel, clock.minute);
            selected = null;
            say(
              n > 1
                ? `Fahrt und ${n - 1} spätere gelöscht.`
                : n
                  ? "Fahrt gelöscht."
                  : "Die Fahrt hat schon begonnen.",
            );
          },
          "tw-danger",
        ),
      );
    }
    const canGive = t.air || fleet.boats().length > 1;
    if (!s.trips.some((tr) => tr.dep + dur > clock.minute) && canGive) {
      actions.append(
        btn(t.air ? "Flugzeug abgeben" : "Schiff abgeben", "flotte-abgeben", () => {
          if (fleet.removeShip(s.uid, clock.minute)) {
            uid = fleet.ships[0]?.uid ?? 0;
            const back = o.economy?.hasCash ? shipEcon(s.type).price * SELL_SHARE : 0;
            if (back) o.economy!.refund("schiffe", back);
            say(`${t.name} wurde abgegeben.${back ? ` ${euro(back)} zurück in die Kasse.` : ""}`);
          }
        }),
      );
    }
    return [info, svg as unknown as HTMLElement, list, actions];
  }

  function tripBar(s: OwnedShip, tr: Trip, xOf: (m: number) => number, dur: number): SVGElement {
    const g = svgEl("g", { class: `tw-plan-trip ${tr.from}${tr === selected ? " sel" : ""}` });
    const x = xOf(tr.dep);
    g.append(svgEl("rect", { x, y: BAR_Y, width: (dur / 1440) * W, height: BAR_H, rx: 6 }));
    const label = svgEl("text", { x: x + 4, y: BAR_Y + 20 });
    // die Uhrzeit nur bei der gewählten Fahrt, sonst überlappen die Beschriftungen
    const arrow = tr.from === "juist" ? "→N" : "→J";
    label.textContent = tr === selected ? `${arrow} ${clockAt(tr.dep)}` : arrow;
    g.append(label);
    (g as SVGElement & { _trip?: Trip })._trip = tr;
    g.dataset.uid = String(s.uid);
    return g;
  }

  function attachPointer(svg: SVGSVGElement, s: OwnedShip, d0: number) {
    let drag: { trip: Trip | null; x0: number; g: SVGGElement | null; moved: boolean } | null =
      null;
    const minuteAt = (clientX: number) => {
      const r = svg.getBoundingClientRect();
      const m = ((clientX - r.left) / r.width) * MINUTES_PER_DAY;
      return d0 + Math.round(m / 5) * 5;
    };
    svg.addEventListener("pointerdown", (e) => {
      const g = (e.target as Element).closest("g.tw-plan-trip") as
        (SVGGElement & { _trip?: Trip }) | null;
      drag = { trip: g?._trip ?? null, x0: e.clientX, g, moved: false };
      dragging = true;
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", (e) => {
      if (!drag?.trip || !drag.g) return;
      const r = svg.getBoundingClientRect();
      const dx = ((e.clientX - drag.x0) / r.width) * W;
      if (Math.abs(e.clientX - drag.x0) > 6) drag.moved = true;
      if (drag.moved) drag.g.setAttribute("transform", `translate(${dx},0)`);
    });
    svg.addEventListener("pointerup", (e) => {
      const d = drag;
      drag = null;
      dragging = false;
      if (!d) return;
      if (d.trip) {
        if (!d.moved) {
          selected = d.trip === selected ? null : d.trip;
          say("");
          return;
        }
        const r = svg.getBoundingClientRect();
        const shift = Math.round((((e.clientX - d.x0) / r.width) * MINUTES_PER_DAY) / 5) * 5;
        const res = fleet.moveTrip(s.uid, d.trip, d.trip.dep + shift, clock.minute);
        say(res === "ok" ? `Fahrt auf ${clockAt(d.trip.dep)} verschoben.` : TRIP_TEXT[res]);
        return;
      }
      if (Math.abs(e.clientX - d.x0) > 6) return;
      const m = minuteAt(e.clientX);
      const res = fleet.addTrip(s.uid, m, clock.minute);
      say(res === "ok" ? `Fahrt um ${clockAt(m)} eingeplant.` : TRIP_TEXT[res]);
    });
  }

  function open() {
    panel.hidden = false;
    dayOffset = 0;
    selected = null;
    hint = "";
    render(true);
  }

  function close() {
    panel.hidden = true;
    showFleet = false;
  }

  return {
    open,
    close,
    toggle() {
      if (panel.hidden) open();
      else close();
    },
    get isOpen() {
      return !panel.hidden;
    },
    update: () => render(false),
  };
}
