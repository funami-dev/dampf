import type { House, World } from "../logic/build.ts";
import type { Clock } from "../logic/clock.ts";
import {
  BEDS_PER_ROOM,
  BIKES,
  HOUSE_NAME,
  RENT_TEXT,
  localsIn,
  type Guests,
} from "../logic/guests.ts";
import type { Locals } from "../logic/locals.ts";
import { face, guestReasons, moodOf, reasonText, type Bars, type Reason } from "../logic/mood.ts";

export interface InfoOptions {
  layer: HTMLElement;
  world: World;
  guests: Guests;
  clock: Clock;
  bars: Bars;
  locals?: Locals;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = "") => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/**
 * Infofenster (Spec Töwerland, „Vierte Stufe: Gäste“): ein Haus mit Zimmern, Einheimischen und
 * Gästen (beim Wohnhaus mit „−“/„+“ für vermietete Zimmer) oder ein Gast mit Name, Unterkunft,
 * Nächten und was er gerade tut.
 */
export function createInfo(o: InfoOptions) {
  const panel = el("div", "tw-infobox");
  panel.dataset.testid = "info";
  panel.hidden = true;
  o.layer.append(panel);

  let house: number | null = null;
  let guest: number | null = null;
  let local: number | null = null;
  let hint = "";
  let key = "";

  const row = (label: string, value: string, testid: string) => {
    const r = el("div", "tw-info-row");
    const v = el("span", "tw-info-val", value);
    v.dataset.testid = testid;
    r.append(el("span", "tw-info-label", label), v);
    return r;
  };

  const btn = (text: string, label: string, testid: string, onClick: () => void) => {
    const b = el("button", "tw-btn", text);
    b.type = "button";
    b.setAttribute("aria-label", label);
    b.dataset.testid = testid;
    b.addEventListener("click", onClick);
    return b;
  };

  /** Laune mit Gesicht und Gründen */
  const moodRows = (mood: number, reasons: Reason[]) => {
    const r = row("Laune", `${face(mood)} ${mood}`, "info-laune");
    const ul = el("ul", "tw-people-details");
    ul.dataset.testid = "info-gruende";
    ul.append(
      ...(reasons.length ? reasons.map(reasonText) : ["keine besonderen Gründe"]).map((t) =>
        el("li", "", t),
      ),
    );
    return [r, ul];
  };

  function houseView(h: House): HTMLElement[] {
    const g = o.guests;
    const title = el("strong", "tw-info-title", HOUSE_NAME[h.kind]);
    title.dataset.testid = "info-titel";
    const parts: HTMLElement[] = [title];
    if (h.kind === "fahrradverleih") {
      const day = Math.floor(o.clock.minute / 1440);
      parts.push(row("Räder verliehen", `${g.bikesUsed(h, day)} / ${BIKES}`, "info-raeder"));
      return parts;
    }
    if (!h.rooms) return parts;
    parts.push(row("Zimmer", String(h.rooms), "info-zimmer"));
    if (h.kind === "wohnhaus") {
      const rent = el("div", "tw-info-row");
      const v = el("span", "tw-info-val", String(h.rented));
      v.dataset.testid = "info-vermietet";
      const set = (n: number) => {
        const r = g.setRented(h, n);
        hint = RENT_TEXT[r];
        render(true);
      };
      rent.append(
        el("span", "tw-info-label", "an Gäste vermietet"),
        btn("−", "Ein Zimmer weniger vermieten", "info-minus", () => set(h.rented - 1)),
        v,
        btn("+", "Ein Zimmer mehr vermieten", "info-plus", () => set(h.rented + 1)),
      );
      parts.push(rent);
      const res = o.locals?.residents(h);
      parts.push(row("Einheimische", String(res ? res.length : localsIn(h)), "info-einheimische"));
      if (res?.length) {
        const names = row("Bewohner", res.map((l) => l.name).join(", "), "info-bewohner");
        parts.push(names);
      }
      const m = o.bars.houseMood(h);
      if (m) parts.push(...moodRows(m.mood, m.reasons));
    }
    parts.push(
      row("Gäste jetzt / Betten", `${g.guestsIn(h)} / ${h.rented * BEDS_PER_ROOM}`, "info-gaeste"),
    );
    return parts;
  }

  function guestView(id: number): HTMLElement[] {
    const g = o.guests.get(id);
    if (!g) return [el("p", "tw-plan-small", "Dieser Gast ist abgereist.")];
    const d = o.guests.describe(g, o.clock.minute);
    const title = el("strong", "tw-info-title", d.name);
    title.dataset.testid = "info-titel";
    return [
      title,
      row("Art", "Gast", "info-art"),
      row("Unterkunft", d.lodging, "info-unterkunft"),
      row("Aufenthalt", d.nights, "info-naechte"),
      row("Gerade", d.doing, "info-tut"),
      ...(o.guests.hasBike(g, o.clock.minute) ? [row("Fahrrad", "ja", "info-fahrrad")] : []),
      ...moodRows(moodOf(guestReasons(g)), guestReasons(g)),
    ];
  }

  function localView(id: number): HTMLElement[] {
    const l = o.locals?.get(id);
    if (!l || !o.locals) return [el("p", "tw-plan-small", "Diese Person ist weggezogen.")];
    const d = o.locals.describe(l);
    const m = o.locals.mood(l, o.bars.localContext());
    const title = el("strong", "tw-info-title", d.name);
    title.dataset.testid = "info-titel";
    return [
      title,
      row("Art", "Einheimisch", "info-art"),
      row("Wohnung", d.home, "info-wohnung"),
      row("Arbeit", d.job, "info-arbeit"),
      row("Gerade", d.doing, "info-tut"),
      ...moodRows(m.mood, m.reasons),
    ];
  }

  function render(force: boolean) {
    if (panel.hidden) return;
    const h = house !== null ? o.world.houses.get(house) : undefined;
    if (house !== null && !h) {
      close();
      return;
    }
    const g = guest !== null ? o.guests.get(guest) : undefined;
    const lo = local !== null ? o.locals?.get(local) : undefined;
    const k = h
      ? `h${h.id}:${h.rented}:${o.guests.version}:${o.locals?.version}:${hint}`
      : local !== null
        ? `l${local}:${lo?.state}:${lo?.job}:${lo?.home}:${Math.floor(o.clock.minute / 60)}`
        : g
          ? `g${g.id}:${g.state}:${g.house}:${Math.floor(o.clock.minute / 60)}:${JSON.stringify(g.notes)}`
          : `x${guest}`;
    if (!force && k === key) return;
    key = k;
    const head = el("div", "tw-info-head");
    const body = h ? houseView(h) : local !== null ? localView(local) : guestView(guest!);
    head.append(body[0]!, btn("✕", "Schließen", "info-zu", close));
    const msg = el("p", "tw-plan-hint", hint);
    msg.dataset.testid = "info-hinweis";
    panel.replaceChildren(head, ...body.slice(1), msg);
  }

  function showHouse(h: House) {
    house = h.id;
    guest = null;
    local = null;
    hint = "";
    panel.hidden = false;
    render(true);
  }

  function showGuest(id: number) {
    guest = id;
    local = null;
    house = null;
    hint = "";
    panel.hidden = false;
    render(true);
  }

  function showLocal(id: number) {
    local = id;
    guest = null;
    house = null;
    hint = "";
    panel.hidden = false;
    render(true);
  }

  function close() {
    panel.hidden = true;
    house = null;
    guest = null;
    local = null;
  }

  return {
    showHouse,
    showGuest,
    showLocal,
    close,
    update: () => render(false),
    get isOpen() {
      return !panel.hidden;
    },
    /** gewählter Gast (für die Markierung auf der Karte) */
    get guest() {
      return guest;
    },
    /** gewählte einheimische Person */
    get local() {
      return local;
    },
  };
}
