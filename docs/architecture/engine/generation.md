# Generation

The engine generates planets from a seed, so the same seed and [config](engine-config.md) always give the same planets. That makes generated content reproducible: a test, a bug report, or a game can be recreated from its seed and settings.

## Seeded randomness

Generation draws its random numbers from a seeded generator, not `Math.random`, which can't be seeded. `createRandom(seed)` hashes a string seed (cyrb128) into the state of an sfc32 generator. Both follow [bryc's reference implementations](https://github.com/bryc/code/blob/master/jshash/PRNGs.md#sfc32), and a test checks the output against the reference sfc32. Changing either algorithm changes what every seed generates, so a test also pins the first values for one seed.

## Planets

`generatePlanets` builds each planet with [`createPlanet`](../../design/entities/planet.md) and [`createRegion`](../../design/entities/region.md), within the ranges in the [`Generation`](engine-config.md#generation) settings:

- **Name:** built from syllables, sometimes with a suffix such as "Prime", and re-rolled until it's unique among the planets generated together. Ids are unique only within one call: planets from another call, or hand-written ones such as `testPlanets`, can share an id with a generated planet. The id is the name in lowercase with hyphens for spaces, so "Caddos Prime" is `caddos-prime`.
- **Regions:** `regionsPerPlanet` of them, with ids `<planet>-<n>`. Each is urban with chance `urbanShare`, otherwise rural, and its production cap is drawn from its type's range.
- **Pops:** a region's population is `populationShare` of the people its cap employs, split into pops of at most [`Pop.maxSize`](engine-config.md#pop), with ids `<region>-<n>`. Each pop's expected standard of living is drawn from `expectedStandardOfLiving`, and its actual standard of living starts at 1.0.

A generated planet holds only regions and their pops, in each region's regional cell. It has no other cells and no infrastructure.

## API

Exported from `@stellar-resistance/engine`.

### `generatePlanets(options: GenerationOptions, config?: EngineConfig): PlanetState[]`

Generates `options.count` planets from `options.seed`, a string. Throws if `count` isn't a whole number, if a [`Generation`](engine-config.md#generation) setting is invalid or [`Region.productionRate`](engine-config.md#region) isn't from 1 to 10 (below 1 a person can't produce what they eat, and since population is the cap ÷ the rate, a tiny rate makes regions impossibly large), if [`Pop.maxSize`](engine-config.md#pop) isn't a whole number from 1, or if it can't find a unique name for a planet. Settings are checked before anything is generated: `regionsPerPlanet` and each production cap range must be whole numbers from 1, with at most 100 regions per planet and production caps at most 1,000,000; `urbanShare` must be from 0 to 1; `populationShare` must be from 0 to 2 and `expectedStandardOfLiving` finite and at least 0; and every range must have min ≤ max. The limits on the production rate, caps and population share bound how many people a region can have. How many pops that makes also depends on `Pop.maxSize`, so the settings are also rejected if the largest possible region could need more than 1,000 pops. Together, these bound the work of generating each planet. `count` isn't checked against a limit, but names run out at roughly 8,000 planets per call: there are about 8,800 possible names, and past that point re-rolling for a unique one fails.

### `createRandom(seed: string): Random`

A seeded random-number generator. `Random` has `next()` (a number in [0, 1)), `float(min, max)` (in [min, max); throws unless both are finite with min ≤ max), `int(min, max)` (an integer in [min, max]; throws unless both are whole numbers with min ≤ max), `chance(p)` (true with probability p; throws unless p is from 0 to 1), and `pick(items)` (one of the items; throws if there are none).
