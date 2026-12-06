/**
 * Editor „👕 Figur gestalten“ (Feedback fb_w5y6329x, WL-AK-108): große Vorschau, die sich dreht,
 * drei Reiter (Kopf, Kleidung, Extras), Zufall und Fertig. Gesperrte Teile zeigen 🔒.
 */
import {
  LOOK_FIELDS,
  allowed,
  randomLook,
  type Look,
  type LookField,
  type Option,
} from "../logic/look.ts";
import { figureCanvas } from "../render/figure.ts";

export interface EditorOpts {
  color: string;
  look: Look;
  /** gefundene Teile (Kleiderschrank) */
  found: readonly string[];
  /** seit dem letzten Öffnen neu gefunden */
  fresh: readonly string[];
  /** Lieblingsfarbe ändern (Farbreihe wie im Startbildschirm), null = nicht anbieten */
  colors: readonly string[] | null;
  onDone(look: Look, color: string): void;
}

const TABS: { id: string; name: string; fields: (LookField | "scarf" | "color")[] }[] = [
  { id: "kopf", name: "Kopf", fields: ["skin", "eyes", "hair", "hairColor", "beard"] },
  {
    id: "kleidung",
    name: "Kleidung",
    fields: ["top", "color", "legs", "legsColor", "shoes", "shoesColor"],
  },
  { id: "extras", name: "Extras", fields: ["glasses", "hat", "scarf"] },
];
const LABEL: Record<LookField | "scarf" | "color", string> = {
  skin: "Hautfarbe",
  eyes: "Augenfarbe",
  hair: "Frisur",
  hairColor: "Haarfarbe",
  beard: "Bart",
  top: "Oberteil",
  color: "Lieblingsfarbe",
  legs: "Hose",
  legsColor: "Hosenfarbe",
  shoes: "Schuhe",
  shoesColor: "Schuhfarbe",
  glasses: "Brille",
  hat: "Kopf",
  scarf: "Halstuch",
};
const DIRS = ["vorne", "rechts", "hinten", "links"] as const;

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/** Füllt `el` (ein leeres Fenster) mit dem Editor */
export function mountEditor(el: HTMLElement, o: EditorOpts) {
  let look: Look = { ...o.look };
  let color = o.color;
  let dir = 1;
  let tab = TABS[0]!.id;
  el.classList.add("wl-editor");
  el.innerHTML = `<h2>👕 Figur gestalten</h2>
    <div class="wl-ed-top">
      <div class="wl-ed-preview" data-e="preview" role="img" aria-label="Vorschau der Figur"></div>
      <div class="wl-ed-side">
        <button class="wl-btn" type="button" data-e="turn" aria-label="Figur drehen">↻</button>
        <button class="wl-btn" type="button" data-e="random">🎲 Zufall</button>
      </div>
    </div>
    <div class="wl-ed-tabs" role="tablist">${TABS.map(
      (t) =>
        `<button class="wl-btn" type="button" role="tab" data-tab="${t.id}">${t.name}</button>`,
    ).join("")}</div>
    <div class="wl-ed-body" data-e="body" role="tabpanel"></div>
    <button class="wl-btn primary" type="button" data-e="done">Fertig</button>`;
  const preview = el.querySelector<HTMLElement>('[data-e="preview"]')!;
  const body = el.querySelector<HTMLElement>('[data-e="body"]')!;

  const drawPreview = () => {
    const c = figureCanvas(color, look, 6, DIRS[dir]);
    c.className = "wl-ed-figure";
    preview.replaceChildren(c);
    preview.dataset.look = JSON.stringify(look);
    preview.dataset.dir = DIRS[dir];
  };
  const optButton = (f: LookField, opt: Option) => {
    const ok = allowed(opt, o.found);
    const on = look[f] === opt.id;
    const isNew = o.fresh.includes(opt.id);
    const swatch = opt.hex ? `<i style="background:${opt.hex}"></i>` : "";
    const name = `${opt.icon ? `${opt.icon} ` : ""}${opt.name}`;
    return `<button class="wl-ed-opt${opt.hex ? " sw" : ""}" type="button" data-f="${f}" data-o="${opt.id}" aria-pressed="${on}" ${ok ? "" : "disabled"} aria-label="${esc(LABEL[f])}: ${esc(opt.name)}${ok ? "" : " (noch nicht gefunden)"}" title="${esc(opt.name)}">${swatch}${opt.hex ? "" : esc(name)}${ok ? "" : " 🔒"}${isNew ? ' <b class="wl-new">Neu!</b>' : ""}</button>`;
  };
  const drawBody = () => {
    const t = TABS.find((x) => x.id === tab)!;
    el.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((b) => {
      b.setAttribute("aria-selected", String(b.dataset.tab === tab));
      b.classList.toggle("primary", b.dataset.tab === tab);
    });
    body.innerHTML = t.fields
      .map((f) => {
        if (f === "scarf")
          return `<fieldset><legend>${LABEL.scarf}</legend><button class="wl-ed-opt" type="button" data-scarf="0" aria-pressed="${!look.scarf}" aria-label="Halstuch: ohne">ohne</button><button class="wl-ed-opt" type="button" data-scarf="1" aria-pressed="${look.scarf}" aria-label="Halstuch: mit">🧣 mit</button></fieldset>`;
        if (f === "color")
          return o.colors
            ? `<fieldset><legend>${LABEL.color}</legend>${o.colors
                .map(
                  (c) =>
                    `<button class="wl-ed-opt sw" type="button" data-col="${c}" aria-pressed="${c === color}" aria-label="Lieblingsfarbe ${c}"><i style="background:${c}"></i></button>`,
                )
                .join("")}</fieldset>`
            : "";
        return `<fieldset><legend>${LABEL[f]}</legend>${LOOK_FIELDS[f].map((x) => optButton(f, x)).join("")}</fieldset>`;
      })
      .join("");
  };
  const refresh = () => {
    drawPreview();
    drawBody();
  };

  el.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
    if (!b || b.disabled) return;
    if (b.dataset.tab) {
      tab = b.dataset.tab;
      return drawBody();
    }
    if (b.dataset.f) {
      look = { ...look, [b.dataset.f]: b.dataset.o! };
      return refresh();
    }
    if (b.dataset.scarf) {
      look = { ...look, scarf: b.dataset.scarf === "1" };
      return refresh();
    }
    if (b.dataset.col) {
      color = b.dataset.col;
      return refresh();
    }
    switch (b.dataset.e) {
      case "turn":
        dir = (dir + 1) % DIRS.length;
        return drawPreview();
      case "random":
        look = randomLook(Math.random, o.found);
        return refresh();
      case "done":
        return o.onDone(look, color);
    }
  });
  refresh();
}
