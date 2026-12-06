import { describe, expect, it } from "vitest";
import { BEAR, BEARS, SPECIES, speciesById } from "./species.ts";
import { activeAt, createState, hiddenAt } from "./sim.ts";
import { T, generateWorld, idx } from "./world.ts";
import { DAY } from "./daytime.ts";

describe("WL-AK-104: Braunbären", () => {
  it("für mehrere Seeds genau zwei, im Wald", () => {
    for (const seed of [1, 2, 3, 42, 77, 1234]) {
      const w = generateWorld(seed);
      const s = createState(w);
      const bears = s.animals.filter((a) => a.kind === BEAR);
      expect(bears).toHaveLength(BEARS);
      expect(BEARS).toBe(2);
      for (const b of bears)
        expect(w.terrain[idx(w, Math.floor(b.x), Math.floor(b.y))]).toBe(T.FOREST);
      // eigener Zufall: die Bären kommen zuletzt dazu, alle anderen Tiere bleiben wie bisher
      expect(s.animals.slice(-BEARS).every((a) => a.kind === BEAR)).toBe(true);
    }
  });

  it("tagaktiv, im Tierbuch mit 35 Arten", () => {
    const sp = speciesById(BEAR)!;
    expect(sp.name).toBe("Braunbär");
    expect(sp.habitat).toBe("wald");
    expect(sp.time).toBe("tag");
    expect(sp.fact).toBe("Ein großer, friedlicher Brummbär – er sucht Beeren und Honig.");
    expect(SPECIES).toHaveLength(35);
    const noon = DAY / 2;
    expect(hiddenAt(BEAR, noon)).toBe(false);
    expect(activeAt(BEAR, noon)).toBe(true);
  });
});
