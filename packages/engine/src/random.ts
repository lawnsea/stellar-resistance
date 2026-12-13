// A seeded pseudo-random number generator, so generated content can be
// reproduced from its seed; Math.random can't be seeded. sfc32, seeded by
// hashing the seed string with cyrb128.

export interface Random {
  // A number in [0, 1).
  next(): number;
  // A number in [min, max).
  float(min: number, max: number): number;
  // An integer in [min, max].
  int(min: number, max: number): number;
  // True with probability p.
  chance(p: number): boolean;
  // One of the items, which must not be empty.
  pick<T>(items: readonly T[]): T;
}

export function cyrb128(seed: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < seed.length; i++) {
    const k = seed.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

export function createRandom(seed: string): Random {
  let [a, b, c, d] = cyrb128(seed);
  const next = (): number => {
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
  return {
    next,
    float: (min, max) => {
      if (!(Number.isFinite(min) && Number.isFinite(max) && min <= max)) {
        throw new Error(
          `Random float range must be finite with min ≤ max, got [${min}, ${max}]`,
        );
      }
      const u = next();
      const width = max - min;
      // Bounds far enough apart overflow their width, so blend them instead.
      return Number.isFinite(width) ? min + u * width : min * (1 - u) + max * u;
    },
    int: (min, max) => {
      if (!(Number.isInteger(min) && Number.isInteger(max) && min <= max)) {
        throw new Error(
          `Random int range must be whole numbers with min ≤ max, got [${min}, ${max}]`,
        );
      }
      return min + Math.floor(next() * (max - min + 1));
    },
    chance: (p) => {
      if (!(p >= 0 && p <= 1)) {
        throw new Error(`Random chance must be from 0 to 1, got ${p}`);
      }
      return next() < p;
    },
    pick: <T>(items: readonly T[]): T => {
      if (items.length === 0) {
        throw new Error("Can't pick from no items");
      }
      return items[Math.floor(next() * items.length)] as T;
    },
  };
}
