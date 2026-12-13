import { defaultConfig, type EngineConfig } from "./config";
import type { GenerationConfig, Range } from "./generation-config";
import { createPlanet, type PlanetState } from "./planet";
import { createPop, type PopState } from "./pop";
import { createRandom, type Random } from "./random";
import { createRegion, type RegionState, type RegionType } from "./region";

export interface GenerationOptions {
  readonly seed: string;
  readonly count: number;
}

const ONSETS = [
  "Vey",
  "Cad",
  "Im",
  "Tor",
  "Sel",
  "Mar",
  "Ou",
  "Ka",
  "Ree",
  "Vor",
  "Thal",
  "Ny",
  "Os",
  "Bel",
  "Zan",
  "Hesh",
  "Ir",
  "Lo",
  "Dra",
  "Quel",
];
const MIDDLES = ["ra", "do", "bre", "li", "na", "ve", "ta", "ri", "o", "an"];
const CODAS = ["l", "s", "n", "th", "x", "r", "a", "is", "on", "us"];
const SUFFIXES = ["Prime", "Major", "Minor"];
const SUFFIX_CHANCE = 0.15;
const NAME_ATTEMPTS = 1000;
// Below 1, a person can't produce what they eat; and population is the cap
// divided by the rate, so a tiny rate would make regions impossibly large.
// Above 10, regions are left with only a handful of people.
const MIN_PRODUCTION_RATE = 1;
const MAX_PRODUCTION_RATE = 10;

function planetName(random: Random): string {
  const middle = random.chance(0.5) ? random.pick(MIDDLES) : "";
  const name = random.pick(ONSETS) + middle + random.pick(CODAS);
  return random.chance(SUFFIX_CHANCE)
    ? `${name} ${random.pick(SUFFIXES)}`
    : name;
}

function slug(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "-");
}

// Splits a population into pops no larger than the maximum pop size.
function generatePops(
  regionId: string,
  population: number,
  random: Random,
  config: EngineConfig,
): PopState[] {
  const { maxSize } = config.Pop;
  const { expectedStandardOfLiving } = config.Generation;
  const pops: PopState[] = [];
  let remaining = population;
  while (remaining > 0) {
    const size =
      remaining <= maxSize
        ? remaining
        : random.int(Math.ceil(maxSize / 2), maxSize);
    pops.push(
      createPop(
        {
          id: `${regionId}-${pops.length + 1}`,
          size,
          expectedStandardOfLiving: random.float(
            expectedStandardOfLiving.min,
            expectedStandardOfLiving.max,
          ),
        },
        config,
      ),
    );
    remaining -= size;
  }
  return pops;
}

function generateRegion(
  id: string,
  random: Random,
  config: EngineConfig,
): RegionState {
  const { urbanShare, productionCap, populationShare } = config.Generation;
  const type: RegionType = random.chance(urbanShare) ? "urban" : "rural";
  const cap = random.int(productionCap[type].min, productionCap[type].max);
  // How many people the region's cap employs.
  const employable = cap / config.Region.productionRate;
  const population = Math.max(
    1,
    Math.round(
      employable * random.float(populationShare.min, populationShare.max),
    ),
  );
  return createRegion(
    {
      id,
      type,
      productionCap: cap,
      pops: generatePops(id, population, random, config),
    },
    config,
  );
}

// A region's population is its cap ÷ the production rate × its population
// share, so these bound how large a generated region can be.
const MAX_PRODUCTION_CAP = 1000000;
const MAX_POPULATION_SHARE = 2;
// Bounds the work generation does per planet, however small pops are.
const MAX_REGIONS_PER_PLANET = 100;
const MAX_POPS_PER_REGION = 1000;

function checkWholeRange(
  name: string,
  range: Range,
  max = Number.POSITIVE_INFINITY,
): void {
  if (
    !(
      Number.isInteger(range.min) &&
      Number.isInteger(range.max) &&
      range.min >= 1 &&
      range.min <= range.max &&
      range.max <= max
    )
  ) {
    const to = Number.isFinite(max) ? ` to ${max}` : "";
    throw new Error(
      `Generation.${name} must be whole numbers from 1${to} with min ≤ max, got [${range.min}, ${range.max}]`,
    );
  }
}

function checkShareRange(
  name: string,
  range: Range,
  max = Number.POSITIVE_INFINITY,
): void {
  if (
    !(
      Number.isFinite(range.min) &&
      Number.isFinite(range.max) &&
      range.min >= 0 &&
      range.min <= range.max &&
      range.max <= max
    )
  ) {
    const to = Number.isFinite(max) ? ` to ${max}` : "";
    throw new Error(
      `Generation.${name} must be finite numbers from 0${to} with min ≤ max, got [${range.min}, ${range.max}]`,
    );
  }
}

function checkGenerationConfig(config: GenerationConfig): void {
  checkWholeRange(
    "regionsPerPlanet",
    config.regionsPerPlanet,
    MAX_REGIONS_PER_PLANET,
  );
  if (!(config.urbanShare >= 0 && config.urbanShare <= 1)) {
    throw new Error(
      `Generation.urbanShare must be from 0 to 1, got ${config.urbanShare}`,
    );
  }
  checkWholeRange(
    "productionCap.urban",
    config.productionCap.urban,
    MAX_PRODUCTION_CAP,
  );
  checkWholeRange(
    "productionCap.rural",
    config.productionCap.rural,
    MAX_PRODUCTION_CAP,
  );
  checkShareRange(
    "populationShare",
    config.populationShare,
    MAX_POPULATION_SHARE,
  );
  checkShareRange("expectedStandardOfLiving", config.expectedStandardOfLiving);
}

// Generates planets with regions and pops; the same seed and config always
// give the same planets.
export function generatePlanets(
  options: GenerationOptions,
  config: EngineConfig = defaultConfig,
): PlanetState[] {
  const { seed, count } = options;
  if (!Number.isInteger(count) || count < 0) {
    throw new Error(`Planet count must be a whole number, got ${count}`);
  }
  checkGenerationConfig(config.Generation);
  const { maxSize } = config.Pop;
  if (!(Number.isInteger(maxSize) && maxSize >= 1)) {
    throw new Error(
      `Pop.maxSize must be a whole number from 1 to generate planets, got ${maxSize}`,
    );
  }
  const { productionRate } = config.Region;
  if (
    !(
      productionRate >= MIN_PRODUCTION_RATE &&
      productionRate <= MAX_PRODUCTION_RATE
    )
  ) {
    throw new Error(
      `Region.productionRate must be from ${MIN_PRODUCTION_RATE} to ${MAX_PRODUCTION_RATE} to generate planets, got ${productionRate}`,
    );
  }
  // Every pop but a region's last is at least half the maximum size, and a
  // region's population is rounded, so round its largest up.
  const { productionCap, populationShare } = config.Generation;
  const largestPopulation = Math.ceil(
    (Math.max(productionCap.urban.max, productionCap.rural.max) /
      productionRate) *
      populationShare.max,
  );
  const mostPops = Math.floor(largestPopulation / Math.ceil(maxSize / 2)) + 1;
  if (mostPops > MAX_POPS_PER_REGION) {
    throw new Error(
      `A generated region could need up to ${mostPops} pops, more than ${MAX_POPS_PER_REGION}: raise Pop.maxSize, or lower Generation.productionCap or Generation.populationShare`,
    );
  }
  const random = createRandom(seed);
  const { regionsPerPlanet } = config.Generation;
  const ids = new Set<string>();
  const planets: PlanetState[] = [];
  for (let i = 0; i < count; i++) {
    let name = planetName(random);
    for (let attempt = 1; ids.has(slug(name)); attempt++) {
      if (attempt >= NAME_ATTEMPTS) {
        throw new Error(`Couldn't find a unique name for planet ${i + 1}`);
      }
      name = planetName(random);
    }
    const id = slug(name);
    ids.add(id);
    const regionCount = random.int(regionsPerPlanet.min, regionsPerPlanet.max);
    const regions = Array.from({ length: regionCount }, (_, j) =>
      generateRegion(`${id}-${j + 1}`, random, config),
    );
    planets.push(createPlanet({ id, name, regions }));
  }
  return planets;
}
