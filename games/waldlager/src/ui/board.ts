/**
 * Flugtafel Düsseldorf am Computer des Hügel-Wichtels (Spec „Der Computer des Wichtels“,
 * WL-AK-97): Fallblatt-Anzeige mit Ankünften und Abflügen. Daten kommen vom Dampf-Worker.
 */

export type BoardStatus = "im Anflug" | "gelandet" | "rollt zur Bahn" | "gestartet";
export interface BoardRow {
  time: number;
  code: string;
  airline: string;
  flight: string;
  city: string;
  type: string;
  typeName: string;
  status: BoardStatus;
}
export interface BoardReply {
  live: boolean;
  at: number;
  arrivals: BoardRow[];
  departures: BoardRow[];
  source: string;
}

/** Abzeichen: eigene Farben je Kürzel (keine echten Logos) */
const BADGE: Record<string, [string, string]> = {
  LH: ["#0a1d3d", "#f9b000"],
  EW: ["#8a1c5c", "#ffffff"],
  EN: ["#0a1d3d", "#ffffff"],
  DE: ["#f2b300", "#1a1a1a"],
  X3: ["#d40e14", "#ffffff"],
  XQ: ["#f6a500", "#1a1a1a"],
  PC: ["#f2c500", "#4b1e6e"],
  TK: ["#c8102e", "#ffffff"],
  KL: ["#00a1de", "#ffffff"],
  AF: ["#002157", "#ffffff"],
  BA: ["#075aaa", "#ffffff"],
  U2: ["#ff6600", "#ffffff"],
  EC: ["#ff6600", "#ffffff"],
  FR: ["#073590", "#f1c933"],
  W6: ["#c6007e", "#ffffff"],
  VY: ["#ffcc00", "#333333"],
  LX: ["#e2001a", "#ffffff"],
  OS: ["#e2001a", "#ffffff"],
  SK: ["#000f6e", "#ffffff"],
  AY: ["#0b1560", "#ffffff"],
  LO: ["#0d3c84", "#ffffff"],
  TP: ["#00a94f", "#e4002b"],
  SN: ["#00235f", "#e40046"],
  HV: ["#00d66c", "#ffffff"],
  EK: ["#d71921", "#ffffff"],
  QR: ["#5c0632", "#ffffff"],
  EY: ["#bd8b13", "#ffffff"],
  DL: ["#003366", "#e01933"],
  UA: ["#005daa", "#ffffff"],
};
export function badgeColors(code: string): [string, string] {
  const hit = BADGE[code];
  if (hit) return hit;
  let h = 0;
  for (const c of code) h = (h * 31 + c.charCodeAt(0)) % 360;
  return [`hsl(${h} 55% 35%)`, "#ffffff"];
}

/** Uhrzeit in deutscher Zeit, HH:MM */
export const clockText = (t: number) =>
  new Date(t).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Berlin",
  });

const FLAP = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** Text in Fallblättchen schreiben; bei Änderung klappern die Blättchen kurz durch */
export function flap(el: HTMLElement, text: string, width = text.length) {
  const t = text.toUpperCase().padEnd(width).slice(0, Math.max(width, 1));
  if (el.dataset.t === t) return;
  const old = el.dataset.t ?? "";
  el.dataset.t = t;
  el.setAttribute("aria-label", text);
  el.textContent = "";
  [...t].forEach((ch, k) => {
    const s = document.createElement("span");
    s.className = "fl";
    s.setAttribute("aria-hidden", "true");
    s.textContent = ch === " " ? " " : ch;
    el.append(s);
    if (old[k] === ch || ch === " ") return;
    s.classList.add("flip");
    let n = 2 + (k % 4);
    const tick = () => {
      if (n-- <= 0) {
        s.textContent = ch;
        s.classList.remove("flip");
        return;
      }
      s.textContent = FLAP[Math.floor(Math.random() * FLAP.length)]!;
      setTimeout(tick, 45);
    };
    setTimeout(tick, k * 12);
  });
}

const STATUS_CLASS: Record<BoardStatus, string> = {
  "im Anflug": "soon",
  gelandet: "done",
  "rollt zur Bahn": "soon",
  gestartet: "done",
};

/** Ein Bereich der Tafel (Ankünfte oder Abflüge) neu befüllen */
function fillSide(tbody: HTMLElement, rows: BoardRow[]) {
  while (tbody.children.length > rows.length) tbody.lastElementChild!.remove();
  rows.forEach((r, k) => {
    let tr = tbody.children[k] as HTMLElement | undefined;
    if (!tr) {
      tr = document.createElement("tr");
      tr.innerHTML = `<td class="t"></td><td class="b"><span class="wl-badge"></span></td><td class="f"></td><td class="c"></td><td class="p"></td><td class="s"></td>`;
      tbody.append(tr);
    }
    const q = (c: string) => tr!.querySelector<HTMLElement>(`.${c}`)!;
    flap(q("t"), clockText(r.time), 5);
    const badge = q("b").firstElementChild as HTMLElement;
    const [bg, fg] = badgeColors(r.code);
    badge.textContent = r.code;
    badge.title = r.airline;
    badge.setAttribute("aria-label", r.airline);
    badge.style.background = bg;
    badge.style.color = fg;
    flap(q("f"), r.flight, 8);
    flap(q("c"), r.city, 14);
    q("p").textContent = r.typeName;
    q("s").textContent = r.status;
    q("s").className = `s ${STATUS_CLASS[r.status]}`;
  });
}

export interface BoardView {
  el: HTMLElement;
  /** null = keine Verbindung */
  show(reply: BoardReply | null, now: number): void;
}

/** Tafel bauen (der Aufrufer hängt `el` in die Seite) */
export function createBoard(onClose: () => void): BoardView {
  const el = document.createElement("div");
  el.className = "wl-board";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Flugtafel Düsseldorf");
  const side = (id: string, title: string, where: string) => `
    <section class="wl-board-side" data-side="${id}">
      <h3>${title}</h3>
      <table><thead><tr><th>Zeit</th><th>Linie</th><th>Flug</th><th>${where}</th><th>Flugzeug</th><th>Status</th></tr></thead>
      <tbody></tbody></table>
      <p class="wl-board-empty" hidden></p>
    </section>`;
  el.innerHTML = `
    <header><h2>✈️ Flughafen Düsseldorf</h2><span class="wl-board-clock"></span>
      <button class="wl-btn" type="button" data-a="close">✕ Schließen</button></header>
    <p class="wl-board-off" hidden>📡 Keine Verbindung zum Flughafen</p>
    <div class="wl-board-sides">${side("arr", "🛬 Ankünfte", "Von")}${side("dep", "🛫 Abflüge", "Nach")}</div>
    <footer>Live-Radar · Zeiten geschätzt · Daten: adsb.lol (ODbL), adsbdb</footer>`;
  el.querySelector('[data-a="close"]')!.addEventListener("click", () => onClose());
  const clock = el.querySelector<HTMLElement>(".wl-board-clock")!;
  const off = el.querySelector<HTMLElement>(".wl-board-off")!;
  const sides = el.querySelector<HTMLElement>(".wl-board-sides")!;
  return {
    el,
    show(reply, now) {
      flap(clock, clockText(now), 5);
      off.hidden = !!reply?.live;
      sides.hidden = !reply?.live;
      if (!reply?.live) return;
      for (const [id, rows] of [
        ["arr", reply.arrivals],
        ["dep", reply.departures],
      ] as const) {
        const sec = el.querySelector<HTMLElement>(`[data-side="${id}"]`)!;
        fillSide(sec.querySelector("tbody")!, rows);
        const empty = sec.querySelector<HTMLElement>(".wl-board-empty")!;
        empty.hidden = rows.length > 0;
        empty.textContent = "Gerade ist es ruhig am Flughafen.";
        sec.querySelector("table")!.hidden = rows.length === 0;
      }
    },
  };
}
