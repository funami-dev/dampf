import type { Tool } from "../logic/build.ts";
import type { BuildTool } from "../logic/tool.ts";

export interface Group {
  id: string;
  icon: string;
  name: string;
  tools: [Tool, string, string][];
}

export const GROUPS: Group[] = [
  {
    id: "wege",
    icon: "🟫",
    name: "Wege",
    tools: [
      ["sandweg", "🟫", "Sandweg"],
      ["pflasterweg", "⬜", "Pflasterweg"],
      ["bohlenweg", "🪵", "Bohlenweg"],
      ["fahrradverleih", "🚲", "Fahrradverleih"],
    ],
  },
  {
    id: "haeuser",
    icon: "🏠",
    name: "Häuser",
    tools: [
      ["wohnhaus", "🏠", "Wohnhaus"],
      ["ferienhaus", "🏡", "Ferienhaus"],
    ],
  },
  {
    id: "ort",
    icon: "🏪",
    name: "Ort",
    tools: [
      ["spielzeugladen", "🧸", "Spielzeugladen"],
      ["blumenladen", "💐", "Blumenladen"],
      ["restaurant", "🍽️", "Restaurant"],
      ["apotheke", "💊", "Apotheke"],
      ["leuchtturm", "🗼", "Leuchtturm"],
      ["kurhaus", "🏛️", "Kurhaus"],
      ["flugplatz", "✈️", "Flugplatz"],
    ],
  },
  {
    id: "hafen",
    icon: "⚓",
    name: "Hafen",
    tools: [
      ["anleger-klein", "⚓", "Anleger klein"],
      ["anleger-mittel", "⚓⚓", "Anleger mittel"],
      ["anleger-gross", "⚓⚓⚓", "Anleger groß"],
      ["gueterhalle", "📦", "Güterhalle"],
    ],
  },
  {
    id: "strand",
    icon: "🏖️",
    name: "Strand",
    tools: [
      ["uebergang", "🪜", "Strandübergang"],
      ["strandabschnitt", "🏖️", "Strandabschnitt"],
      ["korbverleih", "🧺", "Strandkorbverleih"],
      ["badeaufsicht", "🛟", "Badeaufsicht"],
    ],
  },
];

/**
 * Bauleiste unten mit Gruppen (Spec Töwerland, „Dritte Stufe“): Antippen einer Gruppe klappt ihre
 * Werkzeuge auf. Dazu „✓“/„✗“ für Touch, ein Hinweis und der Knopf „Fahrplan“.
 */
export function createBuildBar(
  layer: HTMLElement,
  tool: BuildTool,
  onTimetable: () => void,
  onMoney: () => void,
  onNews: () => void,
) {
  const wrap = document.createElement("div");
  wrap.className = "tw-build";

  const hint = document.createElement("div");
  hint.className = "tw-hint";
  hint.dataset.testid = "bau-hinweis";
  hint.setAttribute("role", "status");

  const confirmRow = document.createElement("div");
  confirmRow.className = "tw-confirm";
  const ok = button("✓", "Bauen bestätigen", "bau-ok", () => tool.confirm());
  const no = button("✗", "Abbrechen", "bau-abbrechen", () => tool.cancel());
  ok.classList.add("tw-ok");
  // Drehen (Flugplatz): Knopf neben ✓/✗, am Computer auch Taste R
  const turn = button("↻", "Drehen (Taste R)", "bau-drehen", () => tool.rotate());
  confirmRow.append(ok, no);

  let open: string | null = null;
  /** Ansicht „Norddeich“: nichts bebaubar, Bauen und Abriss ausgeblendet */
  let readOnly = false;
  const toolRow = document.createElement("div");
  toolRow.className = "tw-bar tw-tools";
  const toolButtons = new Map<Tool, HTMLButtonElement>();
  const groupOf = new Map<Tool, string>();
  for (const g of GROUPS) {
    for (const [id, icon, name] of g.tools) {
      const b = iconButton(icon, name, `bau-${id}`, () => tool.select(id));
      toolButtons.set(id, b);
      groupOf.set(id, g.id);
      toolRow.append(b);
    }
  }

  const bar = document.createElement("div");
  bar.className = "tw-bar";
  const groupButtons = new Map<string, HTMLButtonElement>();
  for (const g of GROUPS) {
    const b = iconButton(g.icon, g.name, `gruppe-${g.id}`, () => {
      open = open === g.id ? null : g.id;
      if (open !== g.id && tool.tool && groupOf.get(tool.tool) === g.id) tool.select(null);
      update();
    });
    groupButtons.set(g.id, b);
    bar.append(b);
  }
  const abriss = iconButton("🚧", "Abriss", "bau-abriss", () => {
    open = null;
    tool.select("abriss");
  });
  toolButtons.set("abriss", abriss);
  const plan = iconButton("🗓️", "Fahrplan", "fahrplan-knopf", () => {
    tool.select(null);
    onTimetable();
  });
  const money = iconButton("💶", "Geld", "geld-knopf", () => {
    tool.select(null);
    onMoney();
  });
  const paper = iconButton("📰", "Zeitung", "zeitung-knopf", () => {
    tool.select(null);
    onNews();
  });
  bar.append(abriss, plan, money, paper);

  const turnRow = document.createElement("div");
  turnRow.className = "tw-confirm";
  turnRow.append(turn);
  wrap.append(hint, turnRow, confirmRow, toolRow, bar);
  layer.append(wrap);

  function update() {
    for (const [id, b] of toolButtons) {
      b.setAttribute("aria-pressed", String(tool.tool === id));
      const g = groupOf.get(id);
      if (g) b.hidden = g !== open;
    }
    for (const [id, b] of groupButtons) {
      b.setAttribute("aria-expanded", String(open === id));
      b.setAttribute("aria-pressed", String(!!tool.tool && groupOf.get(tool.tool) === id));
    }
    toolRow.hidden = open === null || readOnly;
    for (const b of groupButtons.values()) b.hidden = readOnly;
    abriss.hidden = readOnly;
    confirmRow.hidden = !tool.pending;
    turnRow.hidden = !tool.canRotate;
    turn.setAttribute("aria-pressed", String(tool.rot));
    const text = tool.hint || tool.costHint();
    hint.textContent = text;
    hint.hidden = !text;
  }
  update();
  return {
    update,
    setReadOnly(on: boolean) {
      readOnly = on;
      if (on) open = null;
      update();
    },
    /** Gruppe aufklappen (z. B. wenn ein Werkzeug per Taste gewählt wird) */
    openGroupOf(t: Tool) {
      open = groupOf.get(t) ?? null;
      update();
    },
  };
}

function button(text: string, label: string, testid: string, onClick: () => void) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tw-btn";
  b.textContent = text;
  b.setAttribute("aria-label", label);
  b.dataset.testid = testid;
  b.addEventListener("click", onClick);
  return b;
}

function iconButton(icon: string, name: string, testid: string, onClick: () => void) {
  const b = button("", name, testid, onClick);
  const i = document.createElement("span");
  i.className = "tw-icon";
  i.textContent = icon;
  const l = document.createElement("span");
  l.className = "tw-label";
  l.textContent = name;
  b.append(i, l);
  return b;
}
