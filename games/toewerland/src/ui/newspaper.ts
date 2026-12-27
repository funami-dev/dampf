/**
 * Fenster „Juister Klatschblatt“ (Spec Töwerland, „Inselzeitung (Version 0.16)“): zeigt eine Ausgabe im
 * Zeitungslook; mit ◀ ▶ blättert man im Archiv der letzten Ausgaben.
 */
import type { Issue, News } from "../logic/news.ts";

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = "") => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const btn = (text: string, label: string, testid: string, onClick: () => void) => {
  const b = el("button", "tw-btn", text);
  b.type = "button";
  b.setAttribute("aria-label", label);
  b.dataset.testid = testid;
  b.addEventListener("click", onClick);
  return b;
};

export function createNewspaper(o: { layer: HTMLElement; news: News }) {
  const panel = el("div", "tw-plan tw-paper");
  panel.dataset.testid = "zeitung";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Juister Klatschblatt");
  o.layer.append(panel);

  /** Index im Archiv; -1 = neueste */
  let index = -1;
  let onClose: (() => void) | null = null;

  function render() {
    const list = o.news.issues;
    const close = btn("✕", "Schließen", "zeitung-zu", hide);
    if (!list.length) {
      const head = el("div", "tw-plan-head");
      head.append(el("strong", "", "Juister Klatschblatt"), close);
      const p = el("p", "tw-paper-empty", "Die erste Ausgabe erscheint am Ende des Monats.");
      p.dataset.testid = "zeitung-leer";
      panel.replaceChildren(head, p);
      return;
    }
    const i = index < 0 ? list.length - 1 : Math.min(index, list.length - 1);
    const issue = list[i]!;
    const prev = btn("◀", "Ältere Ausgabe", "zeitung-zurueck", () => go(i - 1));
    const next = btn("▶", "Neuere Ausgabe", "zeitung-vor", () => go(i + 1));
    prev.disabled = i === 0;
    next.disabled = i === list.length - 1;
    const nav = el("div", "tw-paper-nav");
    nav.append(prev, next, close);
    panel.replaceChildren(nav, page(issue));
  }

  function go(i: number) {
    index = i >= o.news.issues.length - 1 ? -1 : Math.max(0, i);
    render();
  }

  function page(issue: Issue): HTMLElement {
    const art = el("article", "tw-paper-page");
    const mast = el("header", "tw-paper-mast");
    const name = el("h2", "tw-paper-name", "Juister Klatschblatt");
    const line = el(
      "p",
      "tw-paper-line",
      `Nr. ${issue.nr} · ${issue.date} · Inselzeitung für Juist`,
    );
    line.dataset.testid = "zeitung-ausgabe";
    mast.append(name, line);
    const title = el("h3", "tw-paper-title", issue.title);
    title.dataset.testid = "zeitung-schlagzeile";
    const sub = el("p", "tw-paper-sub", issue.sub);

    const items = el("ul", "tw-paper-items");
    items.dataset.testid = "zeitung-meldungen";
    for (const t of issue.items) items.append(el("li", "", t));
    if (issue.money) {
      const m = el("li", "tw-paper-money", issue.money);
      m.dataset.testid = "zeitung-kasse";
      items.append(m);
    }

    const voices = el("div", "tw-paper-box");
    voices.dataset.testid = "zeitung-stimmen";
    voices.append(el("h4", "", "Stimmen von der Insel"));
    for (const v of issue.voices) {
      const q = el("blockquote", "", `„${v.text}“`);
      const who = el("cite", "", `– ${v.name}, ${v.who}`);
      q.append(who);
      voices.append(q);
    }

    const bars = el("div", "tw-paper-box");
    bars.dataset.testid = "zeitung-balken";
    bars.append(el("h4", "", "So geht es der Insel"));
    const bl = el("ul", "tw-paper-bars");
    for (const b of issue.bars)
      bl.append(el("li", "", `${b.name}: ${b.value === null ? "–" : b.value} ${b.trend}`));
    bars.append(bl);

    const tides = el("div", "tw-paper-box");
    tides.dataset.testid = "zeitung-gezeiten";
    tides.append(el("h4", "", "Gezeiten"));
    const tl = el("ul", "tw-paper-bars");
    for (const t of issue.tides) tl.append(el("li", "", t));
    tides.append(tl);

    const cols = el("div", "tw-paper-cols");
    const side = el("div", "tw-paper-side");
    side.append(voices, bars, tides);
    cols.append(items, side);
    art.append(mast, title, sub, cols);
    return art;
  }

  function show(then: (() => void) | null = null) {
    index = -1;
    onClose = then;
    render();
    panel.hidden = false;
  }

  function hide() {
    panel.hidden = true;
    const f = onClose;
    onClose = null;
    f?.();
  }

  return {
    /** neueste Ausgabe zeigen; `then` läuft nach dem Schließen (z. B. Monatsbericht) */
    show,
    close: hide,
    toggle: () => (panel.hidden ? show() : hide()),
    get isOpen() {
      return !panel.hidden;
    },
  };
}
