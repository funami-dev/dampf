import { describe, expect, it } from "vitest";
import {
  ATTIC_AT,
  DAY,
  KNOCK,
  NOBODY,
  ask,
  computerLine,
  knockDoor,
  newKnocks,
  newWichtel,
  step,
  type World,
} from "./wichtel.ts";

const fresh = (): World => {
  const w = newWichtel({ name: "Pips", pet: "katze" }, () => 0.3);
  w.t = DAY * 0.3; // Tag
  w.needs = { hunger: 90, energy: 90, fun: 90, clean: 90 };
  w.activity = { kind: "lesen", room: "wohnzimmer", left: 12 };
  return w;
};

describe("WH-AK-36: dreimal an die Wichteltür klopfen", () => {
  it("ein- oder zweimal klopfen bewirkt nichts", () => {
    const w = fresh();
    const k = newKnocks();
    expect(knockDoor(w, k, 10)).toBe("klopf");
    expect(knockDoor(w, k, 11)).toBe("klopf");
    expect(w.activity.kind).toBe("lesen");
  });

  it("drei Klopfer über mehr als 5 s verteilt bewirken nichts", () => {
    const w = fresh();
    const k = newKnocks();
    knockDoor(w, k, 10);
    knockDoor(w, k, 13);
    expect(knockDoor(w, k, 15.5)).toBe("klopf");
    expect(w.activity.kind).toBe("lesen");
  });

  it("dreimal in 5 s: er kommt an die Tür, schaut raus und macht dann weiter", () => {
    const w = fresh();
    const friends = w.friendship;
    const k = newKnocks();
    knockDoor(w, k, 10);
    knockDoor(w, k, 11);
    expect(knockDoor(w, k, 12)).toBe("kommt");
    expect(w.activity.kind).toBe("tuer");
    expect(w.activity.room).toBe("dachboden");
    let said: string | null = null;
    for (let i = 0; i < 200 && w.activity.kind === "tuer"; i++) said = step(w, 0.1) ?? said;
    expect(said).toBe(NOBODY);
    expect(w.activity.kind).toBe("lesen");
    expect(w.activity.left).toBeGreaterThan(10);
    expect(w.friendship).toBe(friends);
  });

  it("danach 1 Minute Pause", () => {
    const w = fresh();
    const k = newKnocks();
    for (const t of [10, 11, 12]) knockDoor(w, k, t);
    w.activity = { kind: "lesen", room: "wohnzimmer", left: 12 };
    for (const t of [20, 21, 22]) expect(knockDoor(w, k, t)).toBe("klopf");
    expect(w.activity.kind).toBe("lesen");
    for (const t of [12 + KNOCK.pause, 13 + KNOCK.pause]) knockDoor(w, k, t);
    expect(knockDoor(w, k, 14 + KNOCK.pause)).toBe("kommt");
  });

  it("schlafend murmelt er nur und schläft weiter", () => {
    const w = fresh();
    w.activity = { kind: "schlafen", room: "schlafzimmer", left: 40 };
    const k = newKnocks();
    knockDoor(w, k, 10);
    knockDoor(w, k, 11);
    expect(knockDoor(w, k, 12)).toBe("murmelt");
    expect(w.activity.kind).toBe("schlafen");
  });
});

describe("WH-AK-37: Benutz den Computer!", () => {
  it("ohne Dachboden am Laptop im Wohnzimmer, mit Dachboden oben am Computer", () => {
    const w = fresh();
    w.friendship = 0;
    expect(ask(w, "computer").ok).toBe(true);
    expect(w.activity).toMatchObject({ kind: "computer", room: "wohnzimmer" });
    w.friendship = ATTIC_AT;
    expect(ask(w, "computer").ok).toBe(true);
    expect(w.activity).toMatchObject({ kind: "computer", room: "dachboden" });
  });

  it("sehr müde sagt er Nein", () => {
    const w = fresh();
    w.needs.energy = 10;
    const r = ask(w, "computer");
    expect(r.ok).toBe(false);
    expect(r.text).toContain("müde");
    expect(w.activity.kind).toBe("lesen");
  });

  it("macht etwas Spaß", () => {
    const w = fresh();
    ask(w, "computer");
    w.needs.fun = 50;
    const before = w.needs.fun;
    for (let i = 0; i < 400 && w.activity.kind === "computer"; i++) step(w, 0.05);
    expect(w.needs.fun).toBeGreaterThan(before);
  });

  it("sagt etwas zur nächsten Ankunft, ohne Verbindung etwas anderes", () => {
    expect(
      computerLine({
        arrivals: [
          { time: 300, city: "Antalya", status: "im Anflug" },
          { time: 100, city: "Berlin", status: "gelandet" },
          { time: 200, city: "Palma", status: "im Anflug" },
        ],
      }),
    ).toBe("Gleich landet ein Flug aus Palma!");
    expect(computerLine({ arrivals: [{ time: 1, city: "Wien", status: "gelandet" }] })).toContain(
      "Wien",
    );
    expect(computerLine({ arrivals: [] })).toContain("niemand");
    expect(computerLine(null)).toContain("Internet schläft");
  });
});
