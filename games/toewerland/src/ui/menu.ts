import { calendar } from "../logic/calendar.ts";
import {
  DEFAULT_NAME,
  type Entry,
  type GameInfo,
  type GameState,
  type Mode,
  type SlotNo,
  type Store,
} from "../logic/save.ts";

export interface MenuOptions {
  layer: HTMLElement;
  store: () => Store;
  /** neues Spiel anlegen */
  onNew: (info: GameInfo) => void;
  /** Spielstand laden */
  onLoad: (state: GameState) => void;
  /** im Spiel speichern; true = geklappt */
  onSave: () => boolean;
  /** Menü geschlossen, Spiel läuft weiter */
  onResume: () => void;
}

const SLOTS: SlotNo[] = [1, 2, 3];

function describe(e: Entry): string {
  if (e === null) return "leer";
  if (e === "kaputt") return "Spielstand beschädigt";
  const c = calendar(e.minute);
  const mode = e.mode === "kreativ" ? "Kreativ" : "Wirtschaft";
  return `${e.name || DEFAULT_NAME} · Tag ${c.dayOfSeason} · ${c.season} · Jahr ${c.year} · ${mode}`;
}

/**
 * Startbildschirm und Menü (Spec Töwerland, „Zweite Stufe: Spielstart und Speichern“).
 * Ein Overlay mit mehreren Ansichten; solange es offen ist, steht die Zeit still.
 */
export function createMenu(o: MenuOptions) {
  const overlay = document.createElement("div");
  overlay.className = "tw-menu";
  overlay.dataset.testid = "menu";
  const box = document.createElement("div");
  box.className = "tw-menu-box";
  overlay.append(box);
  o.layer.append(overlay);

  let inGame = false;
  let mode: Mode = "kreativ";
  let slot: SlotNo = 1;
  let name = "";

  const h = (tag: string, cls: string, text = "") => {
    const e = document.createElement(tag);
    e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const btn = (text: string, testid: string, onClick: () => void, cls = "") => {
    const b = h("button", `tw-btn tw-menu-btn ${cls}`, text) as HTMLButtonElement;
    b.type = "button";
    b.dataset.testid = testid;
    b.addEventListener("click", onClick);
    return b;
  };
  /** Link zum Handbuch (öffnet in einem neuen Tab) */
  const manual = () => {
    const a = h("a", "tw-btn tw-menu-btn", "📖 Handbuch") as HTMLAnchorElement;
    a.href = `${import.meta.env.BASE_URL}handbuch/`;
    a.target = "_blank";
    a.rel = "noopener";
    a.dataset.testid = "menu-handbuch";
    return a;
  };
  const show = (title: string, ...children: HTMLElement[]) => {
    box.replaceChildren(h("h2", "tw-menu-title", title), ...children);
    overlay.hidden = false;
  };

  function startScreen() {
    const st = o.store();
    const items: HTMLElement[] = [h("p", "tw-menu-sub", "Bürgermeister von Juist")];
    if (st.auto && st.auto !== "kaputt") {
      const auto = st.auto;
      const b = btn("Weiterspielen", "start-weiterspielen", () => load(auto), "tw-primary");
      items.push(b, h("p", "tw-menu-small", describe(auto)));
    }
    items.push(btn("Neues Spiel", "start-neu", newScreen), btn("Laden", "start-laden", loadScreen));
    show("Töwerland", ...items);
  }

  function newScreen() {
    const st = o.store();
    const modes = h("div", "tw-menu-row");
    const modeBtns = (["kreativ", "wirtschaft"] as Mode[]).map((m) => {
      const b = btn(m === "kreativ" ? "Kreativ" : "Wirtschaft", `neu-${m}`, () => {
        mode = m;
        sync();
      });
      modes.append(b);
      return [m, b] as const;
    });
    const modeHint = h("p", "tw-menu-small");
    const label = h("label", "tw-menu-label", "Name") as HTMLLabelElement;
    const input = h("input", "tw-menu-input") as HTMLInputElement;
    input.type = "text";
    input.maxLength = 30;
    input.placeholder = DEFAULT_NAME;
    input.value = name;
    input.dataset.testid = "neu-name";
    input.addEventListener("input", () => (name = input.value));
    label.append(input);
    const slots = h("div", "tw-menu-slots");
    const slotBtns = SLOTS.map((n) => {
      const b = btn(`Platz ${n}: ${describe(st.slots[n - 1]!)}`, `neu-platz-${n}`, () => {
        slot = n;
        sync();
      });
      slots.append(b);
      return [n, b] as const;
    });
    function sync() {
      for (const [m, b] of modeBtns) b.setAttribute("aria-pressed", String(m === mode));
      for (const [n, b] of slotBtns) b.setAttribute("aria-pressed", String(n === slot));
      modeHint.textContent =
        mode === "kreativ"
          ? "Kreativ: Geld spielt keine Rolle."
          : "Wirtschaft: Geld ist knapp (kommt mit der Geld-Stufe).";
    }
    sync();
    const go = btn(
      "Los geht's",
      "neu-los",
      () => {
        const used = o.store().slots[slot - 1];
        if (used && used !== "kaputt") confirmOverwrite();
        else start();
      },
      "tw-primary",
    );
    show(
      "Neues Spiel",
      h("p", "tw-menu-label", "Spielart"),
      modes,
      modeHint,
      label,
      h("p", "tw-menu-label", "Speicherplatz"),
      slots,
      go,
      btn("Zurück", "menu-zurueck", back),
    );
  }

  function confirmOverwrite() {
    show(
      `Platz ${slot} überschreiben?`,
      h("p", "tw-menu-small", describe(o.store().slots[slot - 1]!)),
      btn("Ja, überschreiben", "ueberschreiben-ja", start, "tw-primary"),
      btn("Nein", "ueberschreiben-nein", newScreen),
    );
  }

  function start() {
    close();
    o.onNew({ name: name.trim(), mode, slot });
  }

  function load(s: GameState) {
    close();
    o.onLoad(s);
  }

  function loadScreen() {
    const st = o.store();
    const items = SLOTS.map((n) => {
      const e = st.slots[n - 1]!;
      const b = btn(`Platz ${n}: ${describe(e)}`, `platz-${n}`, () => {
        if (e && e !== "kaputt") load(e);
      });
      b.disabled = !e || e === "kaputt";
      return b;
    });
    show("Laden", ...items, btn("Zurück", "menu-zurueck", back));
  }

  function gameMenu(message = "") {
    const msg = h("p", "tw-menu-small", message);
    msg.dataset.testid = "menu-meldung";
    show(
      "Menü",
      btn("Weiter", "menu-weiter", resume, "tw-primary"),
      btn("Speichern", "menu-speichern", () => {
        gameMenu(o.onSave() ? "Gespeichert." : "Speichern ging nicht (Speicher voll?).");
      }),
      btn("Laden", "menu-laden", loadScreen),
      btn("Neues Spiel", "menu-neu", newScreen),
      manual(),
      msg,
    );
  }

  function back() {
    if (inGame) gameMenu();
    else startScreen();
  }

  function resume() {
    close();
    o.onResume();
  }

  function close() {
    overlay.hidden = true;
    inGame = true;
  }

  startScreen();

  return {
    get open() {
      return !overlay.hidden;
    },
    /** Menü im Spiel öffnen */
    openMenu() {
      gameMenu();
    },
    /** Esc im Menü: zurück bzw. weiter */
    escape() {
      if (overlay.hidden || !inGame) return;
      resume();
    },
  };
}
