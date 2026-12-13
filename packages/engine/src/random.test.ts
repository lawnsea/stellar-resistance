import { describe, expect, test } from "vitest";
import { createRandom } from "./index";
import { cyrb128 } from "./random";

// The reference sfc32, from https://github.com/bryc/code/blob/master/jshash/PRNGs.md#sfc32
function referenceSfc32(a: number, b: number, c: number, d: number) {
  return () => {
    a |= 0;
    b |= 0;
    c |= 0;
    d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

// The first values for the seed "veyra". If this changes, every seed
// generates different content.
const GOLDEN = [0.042179472744464874, 0.7038173880428076, 0.9135608004871756];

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

  test("matches the reference sfc32 seeded with cyrb128", () => {
    for (const seed of ["veyra", "", "a much longer seed string"]) {
      const reference = referenceSfc32(...cyrb128(seed));
      const expected = Array.from({ length: 100 }, () => reference());
      expect(sequence(seed, 100)).toEqual(expected);
    }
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

describe("createRandom ranges", () => {
  const random = createRandom("ranges");

  test.each([
    [5, 3],
    [0.5, 2],
    [1, 2.5],
    [Number.NaN, 2],
    [0, Number.POSITIVE_INFINITY],
  ])("int rejects [%s, %s]", (min, max) => {
    expect(() => random.int(min, max)).toThrow(
      `Random int range must be whole numbers with min ≤ max, got [${min}, ${max}]`,
    );
  });

  test.each([
    [1.3, 1],
    [Number.NaN, 1],
    [0, Number.POSITIVE_INFINITY],
  ])("float rejects [%s, %s]", (min, max) => {
    expect(() => random.float(min, max)).toThrow(
      `Random float range must be finite with min ≤ max, got [${min}, ${max}]`,
    );
  });

  test("float stays finite for bounds whose width overflows", () => {
    for (let i = 0; i < 100; i++) {
      const value = random.float(-Number.MAX_VALUE, Number.MAX_VALUE);
      expect(Number.isFinite(value)).toBe(true);
    }
  });

  test.each([-0.1, 1.1, Number.NaN])("chance rejects %s", (p) => {
    expect(() => random.chance(p)).toThrow(
      `Random chance must be from 0 to 1, got ${p}`,
    );
  });

  test("pick can return an undefined item from a list that has one", () => {
    for (let i = 0; i < 20; i++) {
      expect(random.pick([undefined])).toBeUndefined();
    }
  });

  test("an empty-width range gives its bound", () => {
    expect(random.int(4, 4)).toBe(4);
    expect(random.float(2, 2)).toBe(2);
  });
});
