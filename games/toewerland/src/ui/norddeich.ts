import type { BoardRow } from "../logic/norddeich.ts";

export interface NorddeichInfo {
  departures: BoardRow[];
  arrivals: BoardRow[];
  /** Ende des nächsten Tide-Fensters (Uhrzeit) oder null */
  tideEnd: string | null;
  tourists: { guests: number; locals: number; seats: number; cancelled: number; short: number };
  goods: {
    hall: boolean;
    stock: number;
    days: number;
    demand: number;
    waiting: number;
    empty: boolean;
    next: { time: string; name: string; cargo: number }[];
  };
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = "") => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const t = (n: number) => `${String(Math.round(n * 10) / 10).replace(".", ",")} t`;

/**
 * Ansicht „Norddeich“ (Spec Töwerland, Version 0.19): Umschaltknopf und die Kästen Abfahrtstafel,
 * Touristen und Güter. Die Tafel zeigt erst 3 Zeilen; Antippen zeigt alle 6.
 */
export function createNorddeich(o: { layer: HTMLElement; onToggle: () => void }) {
  const toggle = el("button", "tw-btn tw-nd-toggle", "⚓ Norddeich");
  toggle.type = "button";
  toggle.dataset.testid = "norddeich-knopf";
  toggle.setAttribute("aria-label", "Karte wechseln (Taste N)");
  toggle.addEventListener("click", () => o.onToggle());

  const panel = el("div", "tw-nd");
  panel.dataset.testid = "norddeich";
  panel.hidden = true;
  const boardBox = el("div", "tw-nd-box tw-nd-board");
  boardBox.dataset.testid = "nd-tafel";
  boardBox.setAttribute("role", "button");
  boardBox.tabIndex = 0;
  let more = false;
  boardBox.addEventListener("click", () => {
    more = !more;
    last = "";
  });
  const touristBox = el("div", "tw-nd-box");
  touristBox.dataset.testid = "nd-touristen";
  const goodsBox = el("div", "tw-nd-box");
  goodsBox.dataset.testid = "nd-gueter";
  // Kästen einklappen, damit Hafen und Fahrwasser frei sind (auf dem Handy erst eingeklappt)
  const fold = el("button", "tw-btn tw-nd-fold");
  fold.type = "button";
  fold.dataset.testid = "nd-einklappen";
  let folded = typeof window !== "undefined" && window.innerWidth < 700;
  const showFold = () => {
    fold.textContent = folded ? "📋 Tafel zeigen" : "📋 Tafel ausblenden";
    fold.setAttribute("aria-expanded", String(!folded));
    for (const b of [boardBox, touristBox, goodsBox]) b.hidden = folded;
  };
  fold.addEventListener("click", () => {
    folded = !folded;
    showFold();
  });
  panel.append(fold, boardBox, touristBox, goodsBox);
  showFold();
  o.layer.append(toggle, panel);

  let last = "";
  const rows = (title: string, list: BoardRow[], empty: string) => {
    const wrap = el("div", "tw-nd-list");
    wrap.append(el("div", "tw-nd-head", title));
    const shown = list.slice(0, more ? 6 : 3);
    if (!shown.length) wrap.append(el("div", "tw-nd-row tw-nd-muted", empty));
    for (const r of shown) {
      const row = el("div", "tw-nd-row");
      row.append(
        el("span", "tw-nd-time", r.time),
        el("span", "tw-nd-name", `${r.air ? "✈" : "⛴"} ${r.name}`),
        el("span", "tw-nd-seats", r.seats ? `${r.seats} Pl.` : "Fracht"),
        el("span", "tw-nd-status", r.status),
      );
      wrap.append(row);
    }
    return wrap;
  };

  return {
    /** Breite (px), die die offenen Kästen rechts belegen; eingeklappt 0 */
    reserved(): number {
      return folded ? 0 : Math.min(300, window.innerWidth - 12) + 12;
    },
    setActive(on: boolean) {
      panel.hidden = !on;
      toggle.textContent = on ? "🏝 Juist" : "⚓ Norddeich";
      last = "";
    },
    update(i: NorddeichInfo) {
      if (panel.hidden) return;
      const key = JSON.stringify(i) + more;
      if (key === last) return;
      last = key;
      boardBox.replaceChildren(
        el("div", "tw-nd-title", "Abfahrten Norddeich"),
        rows("Ab Norddeich", i.departures, "Heute keine Fahrten mehr geplant."),
        rows("An aus Juist", i.arrivals, "Keine Ankunft geplant."),
        el(
          "div",
          "tw-nd-small",
          i.tideEnd ? `Tide-Fenster offen bis ${i.tideEnd}` : "Gerade kein Tide-Fenster",
        ),
      );
      const tt = i.tourists;
      touristBox.replaceChildren(
        el("div", "tw-nd-title", "Touristen"),
        el("div", "tw-nd-row", `Wartende Gäste: ${tt.guests}`),
        el("div", "tw-nd-row", `Wartende Einheimische: ${tt.locals}`),
        el("div", "tw-nd-row", `Plätze heute noch: ${tt.seats}`),
        el("div", "tw-nd-row", `Heute abgesagt: ${tt.cancelled}`),
      );
      if (tt.short > 0) {
        const warn = el(
          "div",
          "tw-nd-warn",
          `${tt.short} ${tt.short === 1 ? "Gast findet" : "Gäste finden"} heute keinen Platz – plane mehr Fahrten`,
        );
        warn.dataset.testid = "nd-hinweis";
        touristBox.append(warn);
      }
      const g = i.goods;
      const kids: HTMLElement[] = [el("div", "tw-nd-title", "Güter")];
      if (!g.hall) {
        kids.push(
          el(
            "div",
            "tw-nd-row tw-nd-muted",
            "Noch keine Güterhalle auf Juist – die Waren kommen irgendwie an.",
          ),
        );
      } else {
        const days = Number.isFinite(g.days) ? `${g.days} Tage` : "lange";
        kids.push(
          el("div", "tw-nd-row", `Lager Juist: ${t(g.stock)} (reicht ${days})`),
          el("div", "tw-nd-row", `Verbrauch: ${t(g.demand)} am Tag`),
          el("div", "tw-nd-row", `Bereit in Norddeich: ${t(g.waiting)}`),
        );
        if (g.empty) kids.push(el("div", "tw-nd-warn", "Leere Regale auf Juist!"));
        kids.push(el("div", "tw-nd-head", "Nächste Frachtfahrten"));
        if (!g.next.length)
          kids.push(
            el(
              "div",
              "tw-nd-row tw-nd-muted",
              "Keine geplant – Frachtschiff im Fahrplan einplanen.",
            ),
          );
        for (const n of g.next)
          kids.push(el("div", "tw-nd-row", `${n.time} ${n.name} (bis ${n.cargo} t)`));
      }
      goodsBox.replaceChildren(...kids);
    },
  };
}
