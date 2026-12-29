import { mountGameShell } from "@dampf/game-kit/shell";
import manifest from "../game.json";
import "./style.css";
import { Buehne, type Laune } from "./buehne.ts";
import { KATALOG, THEMA_NAME } from "./data/katalog.ts";
import {
  BETRAEGE,
  SICHERHEIT,
  aktuell,
  aufloesen,
  aussteigen,
  dochNicht,
  einloggen,
  euro,
  jokerFuenfzig,
  jokerPublikum,
  neuesSpiel,
  rng,
  waehle,
  waehlen,
  weiter,
  type Modus,
  type Rng,
  type Spiel,
} from "./logic/quiz.ts";

const params = new URLSearchParams(location.search);
const debug = params.has("e2e");
const seedParam = params.get("seed");
/** Spannungspause vor dem Auflösen (Spec: etwa 1 Sekunde) */
const SPANNUNG_MS = 1100;

const root = mountGameShell({
  title: manifest.title,
  slug: manifest.slug,
  version: manifest.version,
});
root.classList.add("qm-root");
const buehne = new Buehne(root);
const ui = document.createElement("div");
ui.className = "qm";
root.append(ui);

// --- Speicher: zuletzt gestellte Fragen (QM-AK-06) -----------------------------------------
const KEY = "quiz-million:gesehen";
function ladeGesehen(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}
function speichereGesehen(s: Set<string>) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...s]));
  } catch {
    /* gesperrt */
  }
}

// --- Zustand ---------------------------------------------------------------------------------
type Screen = "start" | "spiel" | "ende";
let screen: Screen = "start";
let modus: Modus = "mischung";
let spiel: Spiel | null = null;
let r: Rng = rng(Date.now());
let fragtAussteigen = false;
let leiterOffen = false;
let timer = 0;

function starten() {
  const seed = seedParam ? Number(seedParam) : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  r = rng(seed);
  const w = waehle(KATALOG, modus, ladeGesehen(), r);
  speichereGesehen(w.gesehen);
  spiel = neuesSpiel(w.fragen, r);
  screen = "spiel";
  fragtAussteigen = false;
  leiterOffen = false;
  buehne.stoppeFeier();
  render();
}

function aktion(act: string, i?: number) {
  if (screen === "start") {
    if (act === "modus" && i !== undefined)
      modus = (["mischung", "allgemein", "mario"] as const)[i]!;
    if (act === "los") return starten();
    return render();
  }
  if (screen === "ende") {
    if (act === "nochmal") {
      screen = "start";
      buehne.stoppeFeier();
      render();
    }
    return;
  }
  const sp = spiel!;
  if (fragtAussteigen) {
    if (act === "aus-ja") {
      fragtAussteigen = false;
      aussteigen(sp);
    } else if (act === "aus-nein" || act === "doch") fragtAussteigen = false;
    return render();
  }
  switch (act) {
    case "a":
      if (i !== undefined) waehlen(sp, i);
      break;
    case "einloggen":
      if (einloggen(sp)) {
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          aufloesen(sp);
          render();
        }, SPANNUNG_MS);
      }
      break;
    case "doch":
      dochNicht(sp);
      break;
    case "weiter":
      weiter(sp);
      if (sp.phase === "ende") {
        screen = "ende";
        if (sp.ende!.betrag >= 16000) buehne.feiern(sp.ende!.betrag >= 1000000 ? 400 : 160);
      }
      break;
    case "j50":
      jokerFuenfzig(sp, r);
      break;
    case "jpub":
      jokerPublikum(sp, r);
      break;
    case "aussteigen":
      if (sp.phase === "frage" || sp.phase === "auswahl") fragtAussteigen = true;
      break;
    case "leiter":
      leiterOffen = !leiterOffen;
      break;
  }
  render();
}

// --- Darstellung -----------------------------------------------------------------------------
const esc = (s: string) =>
  s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);
const BUCHST = ["A", "B", "C", "D"];

function laune(): Laune {
  if (screen === "start") return "neutral";
  if (screen === "ende") {
    const b = spiel?.ende?.betrag ?? 0;
    return b >= 16000 ? "jubel" : b > 0 ? "freude" : "traurig";
  }
  const sp = spiel!;
  if (sp.phase === "spannung") return "spannung";
  if (sp.phase === "aufgeloest")
    return sp.ausgestiegen ? "neutral" : sp.korrekt ? "freude" : "traurig";
  return "neutral";
}

function sprechblase(sp: Spiel): string {
  if (fragtAussteigen) return "Bist du sicher? Überleg es dir gut!";
  switch (sp.phase) {
    case "frage":
      return sp.nr === 0
        ? "Willkommen! Hier kommt deine erste Frage."
        : SICHERHEIT.includes(sp.nr as 5 | 10)
          ? `Super! ${euro(BETRAEGE[sp.nr - 1]!)} sind dir sicher.`
          : "Lies die Frage in Ruhe – du hast so viel Zeit, wie du willst.";
    case "auswahl":
      return "Ist das dein letztes Wort?";
    case "spannung":
      return "Hmm … mal sehen …";
    case "aufgeloest":
      if (sp.ausgestiegen) return "Klug ausgestiegen! Das wäre die richtige Antwort gewesen:";
      return sp.korrekt ? "Richtig! Toll gemacht!" : "Oh nein, das war leider falsch.";
    default:
      return "";
  }
}

function leiterHtml(sp: Spiel): string {
  let li = "";
  for (let n = 15; n >= 1; n--) {
    const cls = [
      n === sp.nr + 1 && sp.phase !== "ende" ? "aktuell" : "",
      n <= sp.richtig ? "erreicht" : "",
      SICHERHEIT.includes(n as 5 | 10) || n === 15 ? "sicher" : "",
    ].join(" ");
    li += `<li class="${cls}" data-stufe="${n}"><span>${n}</span><b>${euro(BETRAEGE[n - 1]!)}</b>${SICHERHEIT.includes(n as 5 | 10) ? " 🔒" : ""}</li>`;
  }
  return `<ol class="qm-leiter" data-testid="leiter">${li}</ol><p class="qm-spielgeld">Alles nur Spielgeld 🪙</p>`;
}

function render() {
  buehne.laune = laune();
  if (screen === "start") ui.innerHTML = startHtml();
  else if (screen === "ende") ui.innerHTML = endeHtml();
  else ui.innerHTML = spielHtml(spiel!);
  ui.dataset.screen = screen;
  buehne.uhu = ui.querySelector<HTMLElement>(".qm-uhu");
  // Knöpfe unter der Frage sichtbar halten (Handy)
  const akt = ui.querySelector<HTMLElement>(".qm-aktionen");
  if (akt && akt.children.length && screen === "spiel")
    requestAnimationFrame(() => akt.scrollIntoView({ block: "nearest" }));
  if (screen !== "spiel") ui.scrollTop = 0;
}

function startHtml(): string {
  const modi: [Modus, string, string][] = [
    ["mischung", "🎲 Mischung", "alle Themen, etwa jede vierte Frage zu Mario"],
    ["allgemein", "📚 Nur Allgemeinwissen", "Tiere, Weltall, Minecraft, Flugzeuge …"],
    ["mario", "🍄 Nur Mario-Filme", "Fragen zu den beiden Mario-Kinofilmen"],
  ];
  return `<div class="qm-start">
    <div class="qm-uhu qm-uhu-gross"></div>
    <h1>Quiz-Million</h1>
    <p class="qm-intro">Professor Uhu stellt dir <b>15 Fragen</b>. Jede richtige Antwort bringt dich auf der
    Leiter weiter – bis zur <b>Million</b> (natürlich nur Spielgeld). Bei <b>500 €</b> und
    <b>16.000 €</b> gibt es Sicherheitsstufen.</p>
    <div class="qm-modi" role="radiogroup" aria-label="Themen">
      ${modi
        .map(
          ([m, t, d], i) =>
            `<button type="button" role="radio" aria-checked="${m === modus}" class="qm-modus${m === modus ? " an" : ""}" data-act="modus" data-i="${i}" data-testid="modus-${m}"><b>${t}</b><small>${d}</small></button>`,
        )
        .join("")}
    </div>
    <button type="button" class="qm-los" data-act="los" data-testid="los">Los geht's!</button>
  </div>`;
}

function spielHtml(sp: Spiel): string {
  const g = aktuell(sp);
  const auf = sp.phase === "aufgeloest";
  const antworten = g.antworten
    .map((a, i) => {
      const cls = ["qm-antwort"];
      if (sp.entfernt.includes(i)) cls.push("weg");
      if (sp.gewaehlt === i)
        cls.push(sp.phase === "auswahl" || sp.phase === "spannung" ? "gewaehlt" : "");
      if (auf && i === g.richtigIdx) cls.push("richtig");
      if (auf && sp.gewaehlt === i && i !== g.richtigIdx) cls.push("falsch");
      const aus = sp.entfernt.includes(i) || !(sp.phase === "frage" || sp.phase === "auswahl");
      return `<button type="button" class="${cls.join(" ")}" data-act="a" data-i="${i}" data-testid="antwort-${i}" ${aus ? "disabled" : ""}><span class="qm-bst">${BUCHST[i]}</span><span class="qm-atext">${sp.entfernt.includes(i) ? "" : esc(a)}</span></button>`;
    })
    .join("");
  let aktionen = "";
  if (fragtAussteigen)
    aktionen = `<div class="qm-dialog" role="dialog" aria-label="Aussteigen"><p>Wirklich aussteigen? Du nimmst <b>${euro(sp.richtig ? BETRAEGE[sp.richtig - 1]! : 0)}</b> Spielgeld mit.</p>
      <button type="button" class="qm-btn rot" data-act="aus-ja" data-testid="aus-ja">Ja, aussteigen</button>
      <button type="button" class="qm-btn" data-act="aus-nein" data-testid="aus-nein">Weiterspielen</button></div>`;
  else if (sp.phase === "auswahl")
    aktionen = `<button type="button" class="qm-btn gruen" data-act="einloggen" data-testid="einloggen">Ja, einloggen!</button>
      <button type="button" class="qm-btn" data-act="doch" data-testid="doch-nicht">Doch nicht</button>`;
  else if (auf)
    aktionen = `<div class="qm-info" data-testid="info"><b>Wusstest du?</b> ${esc(g.frage.info)}</div>
      <button type="button" class="qm-btn gruen" data-act="weiter" data-testid="weiter">${
        sp.ausgestiegen || !sp.korrekt || sp.richtig >= 15 ? "Zum Ergebnis" : "Nächste Frage"
      }</button>`;
  else if (sp.phase === "frage")
    aktionen = `<p class="qm-tipp">Tippe auf eine Antwort (oder Taste A–D).</p>`;

  const stimmen =
    sp.stimmen && !auf
      ? `<div class="qm-publikum" data-testid="publikum">${sp.stimmen
          .map(
            (p, i) =>
              `<div class="qm-balken${sp.entfernt.includes(i) ? " weg" : ""}"><div class="qm-saeule" style="--p:${p}"></div><b data-testid="prozent-${i}">${p} %</b><span>${BUCHST[i]}</span></div>`,
          )
          .join("")}<small>Das Publikum hat abgestimmt – es kann sich auch irren!</small></div>`
      : "";

  const offen = sp.phase === "frage" || sp.phase === "auswahl";
  const joker = `<div class="qm-joker">
      <button type="button" class="qm-jk${sp.joker.fuenfzig ? " benutzt" : ""}" data-act="j50" data-testid="joker-5050" ${sp.joker.fuenfzig || !offen || fragtAussteigen ? "disabled" : ""} title="50:50 (Taste 5)">50:50</button>
      <button type="button" class="qm-jk${sp.joker.publikum ? " benutzt" : ""}" data-act="jpub" data-testid="joker-publikum" ${sp.joker.publikum || !offen || fragtAussteigen ? "disabled" : ""} title="Publikum (Taste P)">👥</button>
      <button type="button" class="qm-jk aus" data-act="aussteigen" data-testid="aussteigen" ${!offen || fragtAussteigen ? "disabled" : ""}>Aussteigen</button>
      <button type="button" class="qm-jk leiterknopf" data-act="leiter" data-testid="leiter-knopf" aria-expanded="${leiterOffen}">🪜 ${euro(BETRAEGE[sp.nr]!)}</button>
    </div>`;

  return `<div class="qm-spiel${leiterOffen ? " leiter-offen" : ""}">
    <section class="qm-haupt">
      ${joker}
      <div class="qm-kopf"><div class="qm-uhu"></div><div class="qm-blase" data-testid="blase">${esc(sprechblase(sp))}</div></div>
      <div class="qm-frage" data-testid="frage">
        <div class="qm-meta"><span data-testid="frage-nr">Frage ${sp.nr + 1} von 15 · ${euro(BETRAEGE[sp.nr]!)}</span><span>${THEMA_NAME[g.frage.thema] ?? ""}</span></div>
        <p>${esc(g.frage.text)}</p>
      </div>
      <div class="qm-antworten" data-phase="${sp.phase}">${antworten}</div>
      ${stimmen}
      <div class="qm-aktionen">${aktionen}</div>
    </section>
    <aside class="qm-seite">${leiterHtml(sp)}</aside>
  </div>`;
}

function endeHtml(): string {
  const sp = spiel!;
  const e = sp.ende!;
  const titel =
    e.art === "million"
      ? "🎉 Du bist Quiz-Millionär! 🎉"
      : e.art === "aus"
        ? "Gut gespielt!"
        : e.betrag > 0
          ? "Die Sicherheitsstufe rettet dich!"
          : "Schade – nächstes Mal klappt's!";
  return `<div class="qm-ende" data-testid="ergebnis">
    <div class="qm-uhu qm-uhu-gross"></div>
    <h2>${titel}</h2>
    <p class="qm-betrag" data-testid="betrag">${euro(e.betrag)}</p>
    <p class="qm-spielgeld">Spielgeld</p>
    <p>${sp.richtig} von 15 Fragen richtig beantwortet.</p>
    <button type="button" class="qm-los" data-act="nochmal" data-testid="nochmal">Nochmal spielen</button>
  </div>`;
}

// --- Eingabe ---------------------------------------------------------------------------------
ui.addEventListener("click", (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLElement>("[data-act]");
  if (!b || (b as HTMLButtonElement).disabled) return;
  const i = b.dataset.i !== undefined ? Number(b.dataset.i) : undefined;
  aktion(b.dataset.act!, i);
});
window.addEventListener("keydown", (ev) => {
  const t = ev.target as HTMLElement;
  if (t.closest("input, textarea, [contenteditable], dialog")) return;
  if (ev.repeat) return;
  const k = ev.key.toLowerCase();
  if (screen === "start") {
    if (k === "enter") {
      ev.preventDefault();
      aktion("los");
    }
    return;
  }
  if (screen === "ende") {
    if (k === "enter" || k === " ") {
      ev.preventDefault();
      aktion("nochmal");
    }
    return;
  }
  const sp = spiel!;
  const idx = ["a", "b", "c", "d"].indexOf(k);
  if (idx >= 0 && !fragtAussteigen) aktion("a", idx);
  else if (k === "enter" || k === " ") {
    ev.preventDefault();
    if (fragtAussteigen) return;
    if (sp.phase === "auswahl" && k === "enter") aktion("einloggen");
    else if (sp.phase === "aufgeloest") aktion("weiter");
  } else if (k === "escape") aktion(fragtAussteigen ? "aus-nein" : "doch");
  else if (k === "5") aktion("j50");
  else if (k === "p") aktion("jpub");
});

render();

// --- Test-Schnittstelle (nur mit ?e2e) -------------------------------------------------------
if (debug) {
  (window as unknown as { __dampf: unknown }).__dampf = {
    state: () => ({
      screen,
      modus,
      nr: spiel ? spiel.nr + 1 : 0,
      phase: spiel?.phase ?? null,
      richtig: spiel?.richtig ?? 0,
      richtigIdx: spiel && screen === "spiel" ? aktuell(spiel).richtigIdx : null,
      entfernt: spiel?.entfernt ?? [],
      stimmen: spiel?.stimmen ?? null,
      joker: spiel?.joker ?? null,
      ende: spiel?.ende ?? null,
      fragen:
        spiel?.gestellt.map((g) => ({
          id: g.frage.id,
          mario: g.frage.mario,
          stufe: g.frage.stufe,
        })) ?? [],
    }),
  };
}
