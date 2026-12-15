import { describe, expect, it } from "vitest";
import {
  DAY,
  KNOCK,
  RING_NOBODY,
  giveGift,
  knockDoor,
  load,
  newKnocks,
  newWichtel,
  ringDoor,
  save,
  words,
  type Store,
  type World,
} from "./wichtel.ts";

const fresh = (girl = false): World => {
  const w = newWichtel({ name: "Pips", pet: "katze", girl }, () => 0.3);
  w.t = DAY * 0.3;
  w.needs = { hunger: 90, energy: 90, fun: 90, clean: 90 };
  w.activity = { kind: "lesen", room: "wohnzimmer", left: 12 };
  return w;
};
const mem = (): Store => {
  const m = new Map<string, string>();
  return { get: (k) => m.get(k) ?? null, set: (k, v) => void m.set(k, v) };
};

describe("WH-AK-41: Wichtel-Mädchen oder Wichtel-Junge", () => {
  it("speichert die Wahl, alte Spielstände sind Jungen", () => {
    const s = mem();
    save(s, fresh(true));
    expect(load(s)!.girl).toBe(true);
    const old = JSON.parse(JSON.stringify(fresh())) as Partial<World>;
    delete old.girl;
    const s2 = mem();
    save(s2, old as World);
    expect(load(s2)!.girl).toBe(false);
    expect(newWichtel({}).girl).toBe(false);
  });
  it("Texte passen zu sie bzw. er", () => {
    expect(words({ girl: true })).toMatchObject({ er: "sie", wichtel: "Wichtelin" });
    expect(words({ girl: false })).toMatchObject({ er: "er", wichtel: "Wichtel" });
    const g = fresh(true);
    giveGift(g, "kakao");
    expect(giveGift(g, "kakao")).toContain("hat sie heute");
    const b = fresh();
    giveGift(b, "kakao");
    expect(giveGift(b, "kakao")).toContain("hat er heute");
  });
});

describe("WH-AK-42: Klingeln an der Wichteltür", () => {
  it("einmal klingeln holt ihn an die Tür", () => {
    const w = fresh();
    const k = newKnocks();
    expect(ringDoor(w, k, 10)).toBe("kommt");
    expect(w.activity).toMatchObject({ kind: "tuer", bell: true });
    expect(w.activity.prev?.kind).toBe("lesen");
    expect(RING_NOBODY).toContain("keiner da");
  });
  it("schläft er, murmelt er nur", () => {
    const w = fresh();
    w.activity = { kind: "schlafen", room: "schlafzimmer", left: 100 };
    expect(ringDoor(w, newKnocks(), 10)).toBe("murmelt");
    expect(w.activity.kind).toBe("schlafen");
  });
  it("danach 1 Minute Pause, auch fürs Klopfen", () => {
    const w = fresh();
    const k = newKnocks();
    ringDoor(w, k, 10);
    w.activity = { kind: "lesen", room: "wohnzimmer", left: 12 };
    expect(ringDoor(w, k, 20)).toBe("ding");
    for (const t of [21, 22, 23]) expect(knockDoor(w, k, t)).toBe("klopf");
    expect(w.activity.kind).toBe("lesen");
    expect(ringDoor(w, k, 10 + KNOCK.pause + 1)).toBe("kommt");
  });
  it("nach dreimal Klopfen bringt Klingeln in der Pause nichts", () => {
    const w = fresh();
    const k = newKnocks();
    for (const t of [1, 2, 3]) knockDoor(w, k, t);
    w.activity = { kind: "lesen", room: "wohnzimmer", left: 12 };
    expect(ringDoor(w, k, 30)).toBe("ding");
  });
});
