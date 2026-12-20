import type { Tool } from "../logic/build.ts";
import type { BuildTool } from "../logic/tool.ts";

const TOOLS: [Tool, string, string][] = [
  ["sandweg", "🟫", "Sandweg"],
  ["pflasterweg", "⬜", "Pflasterweg"],
  ["bohlenweg", "🪵", "Bohlenweg"],
  ["wohnhaus", "🏠", "Wohnhaus"],
  ["ferienhaus", "🏡", "Ferienhaus"],
  ["abriss", "🚧", "Abriss"],
];

/** Bauleiste unten (Spec Töwerland, „Erste Baustufe“), dazu „✓“/„✗“ für Touch und ein Hinweis. */
export function createBuildBar(layer: HTMLElement, tool: BuildTool) {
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
  confirmRow.append(ok, no);

  const bar = document.createElement("div");
  bar.className = "tw-bar";
  const buttons = new Map<Tool, HTMLButtonElement>();
  for (const [id, icon, name] of TOOLS) {
    const b = button("", name, `bau-${id}`, () => tool.select(id));
    const i = document.createElement("span");
    i.className = "tw-icon";
    i.textContent = icon;
    const l = document.createElement("span");
    l.className = "tw-label";
    l.textContent = name;
    b.append(i, l);
    buttons.set(id, b);
    bar.append(b);
  }

  wrap.append(hint, confirmRow, bar);
  layer.append(wrap);

  function update() {
    for (const [id, b] of buttons) b.setAttribute("aria-pressed", String(tool.tool === id));
    confirmRow.hidden = !tool.pending;
    hint.textContent = tool.hint;
    hint.hidden = !tool.hint;
  }
  update();
  return { update };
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
