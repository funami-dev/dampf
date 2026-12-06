import { describe, expect, it } from "vitest";
import {
  COAT_COLD,
  DEFAULT_LOOK,
  FINDABLE,
  LOOK_FIELDS,
  WARDROBE_KEY,
  loadWardrobe,
  randomLook,
  sanitizeLook,
  saveWardrobe,
  type LookField,
} from "./look.ts";
import { KEY, load, save, type Store } from "./save.ts";
import { applySnap, parseGuest, toSnap } from "./protocol.ts";
import {
  act,
  actionFor,
  addPlayer,
  chestNear,
  createState,
  giveWish,
  setSeason,
  stepWorld,
  talkEbenezer,
  type Player,
  type State,
} from "./sim.ts";
import { generateWorld, type World } from "./world.ts";
import { rng } from "./rng.ts";

const memory = (): Store => {
  const data = new Map<string, string>();
  return { get: (k) => data.get(k) ?? null, set: (k, v) => void data.set(k, v) };
};

describe("WL-AK-106: Aussehen", () => {
  it("Standardfigur wie bisher", () => {
    expect(DEFAULT_LOOK).toMatchObject({
      skin: "s2",
      hair: "kurz",
      hairColor: "braun",
      top: "jacke",
      legs: "hose",
      legsColor: "jeans",
    });
    const w = generateWorld(3, 96);
    expect(addPlayer(w, createState(w), "me", "Lea", "#3498db").look).toEqual(DEFAULT_LOOK);
  });

  it("Prüfen ersetzt ungültige Werte einzeln; Gesperrtes nur, wenn gefunden", () => {
    const l = sanitizeLook({ hair: "afro", hairColor: "lila", skin: "x", top: 7, scarf: "ja" }, []);
    expect(l).toEqual({ ...DEFAULT_LOOK, hair: "afro", hairColor: "lila" });
    expect(sanitizeLook({ glasses: "sonnenbrille" }, []).glasses).toBe("keine");
    expect(sanitizeLook({ glasses: "sonnenbrille" }, ["sonnenbrille"]).glasses).toBe(
      "sonnenbrille",
    );
    // ohne Liste (Mitspieler): alles Bekannte
    expect(sanitizeLook({ hat: "zylinder" }).hat).toBe("zylinder");
    for (const bad of [null, 42, "x", []]) expect(sanitizeLook(bad)).toEqual(DEFAULT_LOOK);
  });

  it("Zufall nutzt nur Freigeschaltetes", () => {
    const r = rng(9);
    const locked = new Set(FINDABLE.map((o) => o.id));
    for (let k = 0; k < 200; k++) {
      const l = randomLook(r, []);
      for (const f of Object.keys(LOOK_FIELDS) as LookField[]) expect(locked.has(l[f])).toBe(false);
    }
    const seen = new Set<string>();
    for (let k = 0; k < 400; k++) seen.add(randomLook(r, ["zylinder"]).hat);
    expect(seen.has("zylinder")).toBe(true);
  });

  it("Kleiderschrank speichern/laden, kaputte Daten → leer", () => {
    const st = memory();
    saveWardrobe(st.set, ["zylinder", "quatsch", "zylinder", "dino"]);
    expect(loadWardrobe(st.get)).toEqual(["zylinder", "dino"]);
    st.set(WARDROBE_KEY, "{kaputt");
    expect(loadWardrobe(st.get)).toEqual([]);
  });

  it("Spielstand speichern/laden; alter Stand ohne Aussehen → Standardfigur", () => {
    const w = generateWorld(77);
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Lea", "#3498db");
    p.look = { ...DEFAULT_LOOK, hair: "zoepfe", hat: "zylinder" };
    p.found = ["zylinder"];
    const store = memory();
    save(store, 77, s, "me");
    const q = load(store)!.state.players.me!;
    expect(q.look).toEqual(p.look);
    expect(q.found).toEqual(["zylinder"]);
    const old = JSON.parse(store.get(KEY)!);
    delete old.state.players.me.look;
    delete old.state.players.me.found;
    store.set(KEY, JSON.stringify(old));
    const o = load(store)!.state.players.me!;
    expect([o.look, o.found]).toEqual([DEFAULT_LOOK, []]);
  });

  it("Schnappschuss, „hello“ und „look“ tragen das Aussehen; ältere ohne → Standard", () => {
    const w = generateWorld(5, 96);
    const s = createState(w);
    const p = addPlayer(w, s, "host", "Ana", "#3498db");
    p.look = { ...DEFAULT_LOOK, hair: "afro", hairColor: "blau" };
    const g = addPlayer(w, s, "gast", "Ben", "#e74c3c");
    const snap = JSON.parse(JSON.stringify(toSnap(w, s, [g])));
    const gs = createState(w);
    applySnap(gs, snap, "gast", true, w);
    expect(gs.players.host!.look).toEqual(p.look);
    for (const q of snap.players) delete q.look;
    const gs2 = createState(w);
    applySnap(gs2, snap, "gast", true, w);
    expect(gs2.players.host!.look).toEqual(DEFAULT_LOOK);
    const hello = parseGuest({
      v: 1,
      k: "hello",
      name: "Ben",
      color: "#e74c3c",
      look: { hair: "iro", eyes: "lasergruen" },
    });
    expect(hello).toMatchObject({ k: "hello", look: { hair: "iro", eyes: "braun" } });
    expect(parseGuest({ v: 1, k: "hello", name: "Ben", color: "#e74c3c" })).not.toHaveProperty(
      "look",
    );
    expect(parseGuest({ v: 1, k: "look", look: { top: "hoodie" } })).toMatchObject({
      k: "look",
      look: { top: "hoodie" },
    });
    expect(parseGuest({ v: 1, k: "look", look: "x" })).toBeNull();
  });
});

describe("WL-AK-107: Kleidung finden", () => {
  const setup = (seed = 42) => {
    const w = generateWorld(seed);
    const s = createState(w);
    const p = addPlayer(w, s, "me", "Lea", "#3498db");
    p.landing = 0;
    return { w, s, p };
  };
  const stand = (w: World, s: State, p: Player, ok: () => boolean) => {
    for (let y = 1; y < w.size - 1; y++)
      for (let x = 1; x < w.size - 1; x++) {
        Object.assign(p, { x: x + 0.5, y: y + 0.5 });
        if (ok()) return true;
      }
    return false;
  };

  it("Burgtruhe → Dicke Jacke (einmal, Meldung); sie wärmt", () => {
    const { w, s, p } = setup();
    expect(w.castle).toBeTruthy();
    expect(stand(w, s, p, () => chestNear(w, s, p)?.where === "castle")).toBe(true);
    const ev = stepWorld(w, s, 0.1);
    expect(p.found).toContain("dickjacke");
    expect(ev.some((e) => /dicke Jacke/.test(e.text))).toBe(true);
    expect(stepWorld(w, s, 0.1).some((e) => /dicke Jacke/.test(e.text))).toBe(false);
    // Wärme sinkt halb so schnell
    expect(COAT_COLD).toBe(0.5);
    const cold = (top: string) => {
      const t = setup();
      t.s.total = 600 * 3 + 590; // tief in der Nacht
      t.p.look = { ...DEFAULT_LOOK, top };
      t.p.needs.warmth = 100;
      stepWorld(t.w, t.s, 10);
      return 100 - t.p.needs.warmth;
    };
    expect(cold("dickjacke")).toBeCloseTo(cold("jacke") / 2, 1);
  });

  it("erstes „Trümmer ansehen“ → Sonnenbrille", () => {
    const { w, s, p } = setup();
    expect(stand(w, s, p, () => actionFor(w, s, p)?.kind === "inspect")).toBe(true);
    expect(act(w, s, p)).toMatch(/Gefunden: 😎 Sonnenbrille/);
    expect(act(w, s, p)).not.toMatch(/Gefunden/);
  });

  it("erster geöffneter Weihnachtsbaum → Weihnachtspulli", () => {
    const { w, s, p } = setup();
    setSeason(w, s, 2026);
    expect(stand(w, s, p, () => actionFor(w, s, p)?.kind === "presents")).toBe(true);
    expect(act(w, s, p)).toMatch(/Weihnachtspulli/);
    expect(p.found).toContain("xmaspulli");
  });

  it("Leuchtturm-Korb an drei Tagen → drei T-Shirts", () => {
    const { w, s, p } = setup();
    const shirts: string[] = [];
    for (let day = 0; day < 4; day++) {
      p.basketKind = "berries";
      p.basketAt = s.total;
      p.basketDay = day;
      const ev = stepWorld(w, s, 0.1);
      shirts.push(ev.find((e) => /Korb/.test(e.text))?.text.match(/Gefunden: (\S+)/)?.[1] ?? "-");
    }
    expect(shirts).toEqual(["🦖", "🍍", "🚀", "-"]);
    expect(p.found).toEqual(expect.arrayContaining(["dino", "ananas", "rakete"]));
  });

  it("dritter erfüllter Wunsch → Zipfelmütze", () => {
    const { w, s, p } = setup();
    expect(w.burrow).toBeTruthy();
    Object.assign(p, { x: w.burrow!.x + 1.5, y: w.burrow!.y + 0.5 });
    const texts: string[] = [];
    for (let k = 0; k < 3; k++) {
      s.day += 1;
      p.wish = null;
      Object.assign(p, { wood: 30, berries: 20, apples: 20, mushrooms: 20, fish: 20, cans: 20 });
      texts.push(giveWish(w, s, p));
    }
    expect(texts[2]).toMatch(/Zipfelmütze/);
    expect(texts.slice(0, 2).join()).not.toMatch(/Zipfelmütze/);
    expect(p.found).toContain("zipfelmuetze");
  });

  it("Ebenezer, drittes Gespräch → Zylinder (einmal)", () => {
    const { w, s, p } = setup();
    setSeason(w, s, 2026);
    const e = s.xmas!.eb!;
    const talk = () => {
      Object.assign(p, { x: e.x + 0.5, y: e.y + 1.5 });
      Object.assign(p, s.xmas!.eb ? { x: s.xmas!.eb.x + 0.5, y: s.xmas!.eb.y + 1.5 } : {});
      return talkEbenezer(w, s, p).text;
    };
    const t = [talk(), talk(), talk()];
    expect(t[2]).toMatch(/Zylinder/);
    expect(p.found).toContain("zylinder");
  });
});
