import { SLIDERS, SLIDER_IDS, euro, euroCents, type SliderId } from "../logic/balance.ts";
import {
  EXPENSES,
  EXPENSE_TEXT,
  INCOMES,
  INCOME_TEXT,
  resultOf,
  sum,
  type Economy,
  type Ledger,
  type Report,
} from "../logic/economy.ts";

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

const fmtPrice = (id: SliderId, v: number) =>
  SLIDERS[id].step < 1 ? euroCents(v) : `${Math.round(v)} €`;

/** Tabelle mit Einnahmen und Ausgaben eines Monats */
function ledgerRows(l: Ledger, prefix: string): HTMLElement {
  const t = el("div", "tw-money-table");
  const row = (label: string, value: number, cls = "", testid = "") => {
    const r = el("div", `tw-info-row ${cls}`);
    const v = el("span", "tw-info-val", euro(value));
    if (testid) v.dataset.testid = testid;
    r.append(el("span", "tw-info-label", label), v);
    t.append(r);
  };
  t.append(el("div", "tw-money-head", "Einnahmen"));
  for (const k of INCOMES) row(INCOME_TEXT[k], l.in[k]);
  t.append(el("div", "tw-money-head", "Ausgaben"));
  for (const k of EXPENSES) row(EXPENSE_TEXT[k], -l.out[k]);
  row("Ergebnis", resultOf(l), "tw-money-sum", `${prefix}-ergebnis`);
  return t;
}

/**
 * Geld-Fenster (Spec Töwerland, „Fünfte Stufe: Geld“): Kasse, Regler für Kurtaxe, Fahrpreis und
 * Hafengebühr, der laufende Monat und der letzte Monatsbericht. Dazu das Berichtsfenster, das am
 * Monatsende erscheint.
 */
export function createMoney(o: { layer: HTMLElement; economy: Economy }) {
  const e = o.economy;
  const panel = el("div", "tw-plan tw-money");
  panel.dataset.testid = "geld";
  panel.hidden = true;

  const head = el("div", "tw-plan-head");
  head.append(el("strong", "", "Geld"), btn("✕", "Schließen", "geld-zu", close));
  const cash = el("p", "tw-money-cash");
  cash.dataset.testid = "geld-kasse";

  const sliders = el("div", "tw-money-sliders");
  const values = new Map<SliderId, HTMLSpanElement>();
  const inputs = new Map<SliderId, HTMLInputElement>();
  for (const id of SLIDER_IDS) {
    const s = SLIDERS[id];
    const label = el("label", "tw-money-slider");
    const top = el("span", "tw-info-row");
    const v = el("span", "tw-info-val");
    v.dataset.testid = `wert-${id}`;
    top.append(el("span", "tw-info-label", `${s.name} (${s.unit})`), v);
    const input = el("input", "");
    input.type = "range";
    input.min = String(s.min);
    input.max = String(s.max);
    input.step = String(s.step);
    input.dataset.testid = `regler-${id}`;
    input.setAttribute("aria-label", s.name);
    input.addEventListener("input", () => {
      e.setPrice(id, Number(input.value));
      update(true);
    });
    label.append(top, input);
    sliders.append(label);
    values.set(id, v);
    inputs.set(id, input);
  }
  const factor = el("p", "tw-plan-small");
  factor.dataset.testid = "preisfaktor";
  const beach = el("p", "tw-plan-small");
  beach.dataset.testid = "strandfaktor";

  const monthBox = el("div", "");
  const upkeep = el("p", "tw-plan-small");
  upkeep.dataset.testid = "geld-unterhalt";
  const showReport = btn(
    "Letzter Monatsbericht",
    "Letzten Monatsbericht zeigen",
    "bericht-zeigen",
    () => {
      const r = e.reports[e.reports.length - 1];
      if (r) openReport(r);
    },
  );
  panel.append(
    head,
    cash,
    sliders,
    factor,
    beach,
    el("strong", "", "Dieser Monat bisher"),
    monthBox,
    upkeep,
    showReport,
  );

  // Monatsbericht
  const report = el("div", "tw-plan tw-report");
  report.dataset.testid = "bericht";
  report.hidden = true;
  o.layer.append(panel, report);

  let key = "";
  function update(force = false) {
    if (panel.hidden) return;
    const k = `${e.shown}|${e.mode}`;
    if (!force && k === key) return;
    key = k;
    cash.hidden = !e.hasCash;
    cash.textContent = `In der Kasse: ${euro(e.cash)}`;
    cash.classList.toggle("tw-minus", e.cash < 0);
    for (const id of SLIDER_IDS) {
      values.get(id)!.textContent = fmtPrice(id, e.prices[id]);
      const input = inputs.get(id)!;
      if (document.activeElement !== input) input.value = String(e.prices[id]);
    }
    factor.textContent = `Gäste-Andrang durch die Preise: ${Math.round(e.priceFactor() * 100)} %`;
    beach.textContent = `Gäste-Andrang durch den Strand: ${Math.round(e.beachFactor() * 100)} %`;
    monthBox.replaceChildren(ledgerRows(e.month, "monat"));
    upkeep.textContent = `Unterhalt am Monatsende: ${euro(e.upkeep())}`;
    showReport.disabled = e.reports.length === 0;
  }

  function openReport(r: Report) {
    const h = el("div", "tw-plan-head");
    h.append(
      el("strong", "", `Monatsbericht – Monat ${r.month}`),
      btn("✕", "Schließen", "bericht-zu", () => (report.hidden = true)),
    );
    const parts: HTMLElement[] = [h, ledgerRows(r.ledger, "bericht")];
    if (e.hasCash) {
      const c = el("p", "tw-money-cash", `In der Kasse: ${euro(r.cash)}`);
      c.classList.toggle("tw-minus", r.cash < 0);
      parts.push(c);
    }
    // Verlauf der letzten 8 Monate als Balken
    const last = e.reports.filter((x) => x.month <= r.month).slice(-8);
    const max = Math.max(1, ...last.map((x) => Math.abs(x.result)));
    const chart = el("div", "tw-report-chart");
    chart.dataset.testid = "bericht-verlauf";
    chart.setAttribute("role", "img");
    chart.setAttribute(
      "aria-label",
      `Ergebnis der letzten Monate: ${last.map((x) => `Monat ${x.month} ${euro(x.result)}`).join(", ")}`,
    );
    for (const x of last) {
      const col = el("div", "tw-report-col");
      const bar = el("div", x.result < 0 ? "tw-report-bar tw-minus-bar" : "tw-report-bar");
      bar.style.height = `${Math.max(3, (Math.abs(x.result) / max) * 60)}px`;
      bar.title = `Monat ${x.month}: ${euro(x.result)}`;
      col.append(bar, el("span", "", String(x.month)));
      chart.append(col);
    }
    parts.push(el("p", "tw-plan-small", "Ergebnis der letzten Monate:"), chart);
    report.replaceChildren(...parts);
    report.hidden = false;
  }

  function open() {
    panel.hidden = false;
    update(true);
  }
  function close() {
    panel.hidden = true;
  }

  return {
    open,
    close,
    toggle: () => (panel.hidden ? open() : close()),
    update: () => update(false),
    openReport,
    closeReport: () => (report.hidden = true),
    get isOpen() {
      return !panel.hidden;
    },
    get reportOpen() {
      return !report.hidden;
    },
  };
}

/** Einnahmen gesamt (für Tests und Anzeige) */
export const incomeOf = (l: Ledger) => sum(l.in);
