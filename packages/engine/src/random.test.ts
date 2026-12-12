import { describe, expect, test } from "vitest";
import { createRandom } from "./index";

// The first values for the seed "veyra". If this changes, every seed
// generates different content.
const GOLDEN = [0.04217947297729552, 0.7038173882756382, 0.913560802815482];

function sequence(seed: string, n = 5): number[] {
  const random = createRandom(seed);
  return Array.from({ length: n }, () => random.next());
}

describe("createRandom", () => {
  test("the same seed gives the same sequence", () => {
    expect(sequence("veyra")).toEqual(sequence("veyra"));
  });

  test("different seeds give different sequences", () => {
    expect(sequence("veyra")).not.toEqual(sequence("imbrel"));
  });

  test("its sequence for a seed doesn't change, so seeds stay reproducible", () => {
    expect(sequence("veyra", 3)).toEqual(GOLDEN);
  });

  test("next is in [0, 1)", () => {
    const random = createRandom("bounds");
    for (let i = 0; i < 10000; i++) {
      const value = random.next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  test("int covers [min, max] inclusive", () => {
    const random = createRandom("ints");
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      seen.add(random.int(3, 6));
    }
    expect([...seen].sort()).toEqual([3, 4, 5, 6]);
  });

  test("float is in [min, max)", () => {
    const random = createRandom("floats");
    for (let i = 0; i < 1000; i++) {
      const value = random.float(1, 1.3);
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThan(1.3);
    }
  });

  test("chance is true about p of the time", () => {
    const random = createRandom("chance");
    let hits = 0;
    for (let i = 0; i < 10000; i++) {
      if (random.chance(0.4)) hits++;
    }
    expect(hits / 10000).toBeCloseTo(0.4, 1);
  });

  test("pick returns one of the items, and throws on none", () => {
    const random = createRandom("pick");
    expect(["a", "b", "c"]).toContain(random.pick(["a", "b", "c"]));
    expect(() => random.pick([])).toThrow("Can't pick from no items");
  });
});
