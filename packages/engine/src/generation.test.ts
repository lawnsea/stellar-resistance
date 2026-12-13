import { describe, expect, test } from "vitest";
import {
  createConfig,
  defaultConfig,
  generatePlanets,
  Planet,
  type PlanetState,
  regionPops,
} from "./index";

const planets = generatePlanets({ seed: "stellar", count: 20 });
const regions = planets.flatMap((planet) => planet.regions);
const { Generation, Pop, Region } = defaultConfig;

describe("generatePlanets", () => {
  test("generates the requested number of planets", () => {
    expect(planets).toHaveLength(20);
    expect(generatePlanets({ seed: "stellar", count: 0 })).toEqual([]);
  });

  test("the same seed gives the same planets", () => {
    expect(generatePlanets({ seed: "stellar", count: 20 })).toEqual(planets);
  });

  test("different seeds give different planets", () => {
    const other = generatePlanets({ seed: "resistance", count: 20 });
    expect(other.map((planet) => planet.name)).not.toEqual(
      planets.map((planet) => planet.name),
    );
  });

  test("names stay unique when there are enough planets to collide", () => {
    const many = generatePlanets({ seed: "crowded", count: 500 });
    expect(new Set(many.map((planet) => planet.id)).size).toBe(500);
  });

  test("planets have unique names, and ids made from them", () => {
    const names = planets.map((planet) => planet.name);
    expect(new Set(names).size).toBe(names.length);
    for (const planet of planets) {
      expect(planet.id).toBe(planet.name.toLowerCase().replace(/ /g, "-"));
      expect(planet.name).toMatch(/^[A-Z][a-z]+( (Prime|Major|Minor))?$/);
    }
  });

  test("each planet has 5 to 10 regions, numbered after it", () => {
    for (const planet of planets) {
      expect(planet.regions.length).toBeGreaterThanOrEqual(5);
      expect(planet.regions.length).toBeLessThanOrEqual(10);
      planet.regions.forEach((region, i) => {
        expect(region.id).toBe(`${planet.id}-${i + 1}`);
      });
    }
  });

  test("regions are urban about 40% of the time, with caps in range for their type", () => {
    const urban = regions.filter((region) => region.type === "urban");
    expect(urban.length / regions.length).toBeGreaterThan(0.25);
    expect(urban.length / regions.length).toBeLessThan(0.55);
    for (const region of regions) {
      const range = Generation.productionCap[region.type];
      expect(region.productionCap).toBeGreaterThanOrEqual(range.min);
      expect(region.productionCap).toBeLessThanOrEqual(range.max);
    }
  });

  test("a region's population is 60–110% of what its cap employs", () => {
    for (const region of regions) {
      const population = regionPops(region).reduce(
        (sum, pop) => sum + pop.size,
        0,
      );
      const employable = region.productionCap / Region.productionRate;
      expect(population).toBeGreaterThanOrEqual(Math.round(employable * 0.6));
      expect(population).toBeLessThanOrEqual(Math.round(employable * 1.1));
    }
  });

  test("pops are within the size limit, with expectations in range", () => {
    for (const region of regions) {
      for (const pop of regionPops(region)) {
        expect(pop.size).toBeGreaterThanOrEqual(1);
        expect(pop.size).toBeLessThanOrEqual(Pop.maxSize);
        expect(pop.expectedStandardOfLiving).toBeGreaterThanOrEqual(1);
        expect(pop.expectedStandardOfLiving).toBeLessThan(1.3);
        expect(pop.actualStandardOfLiving).toBe(1);
      }
    }
  });

  test("regions hold only the planetary faction's cell, with no infrastructure", () => {
    for (const planet of planets) {
      for (const region of planet.regions) {
        expect(region.cells).toEqual([]);
        expect(region.infrastructure).toEqual([]);
        expect(region.regionalCell.faction).toBe(planet.planetaryFaction.id);
      }
    }
  });

  test("generated planets run", () => {
    const planet = new Planet(planets[0] as PlanetState);
    expect(() => planet.tick(10)).not.toThrow();
  });

  test("follows the Generation config", () => {
    const config = createConfig({
      Pop: { maxSize: 100 },
      Generation: { regionsPerPlanet: { min: 2, max: 2 }, urbanShare: 1 },
    });
    const [planet] = generatePlanets({ seed: "stellar", count: 1 }, config);
    expect(planet?.regions).toHaveLength(2);
    for (const region of planet?.regions ?? []) {
      expect(region.type).toBe("urban");
      for (const pop of regionPops(region)) {
        expect(pop.size).toBeLessThanOrEqual(100);
      }
    }
  });

  test.each([
    [
      { regionsPerPlanet: { min: 5, max: 3 } },
      "Generation.regionsPerPlanet must be whole numbers from 1 to 100 with min ≤ max, got [5, 3]",
    ],
    [
      { regionsPerPlanet: { min: 0, max: 2 } },
      "Generation.regionsPerPlanet must be whole numbers from 1 to 100 with min ≤ max, got [0, 2]",
    ],
    [
      { regionsPerPlanet: { min: 2.5, max: 4 } },
      "Generation.regionsPerPlanet must be whole numbers from 1 to 100 with min ≤ max, got [2.5, 4]",
    ],
    [{ urbanShare: 1.5 }, "Generation.urbanShare must be from 0 to 1, got 1.5"],
    [
      {
        productionCap: {
          urban: { min: 0, max: 100 },
          rural: { min: 500, max: 2000 },
        },
      },
      "Generation.productionCap.urban must be whole numbers from 1 to 1000000 with min ≤ max, got [0, 100]",
    ],
    [
      {
        productionCap: {
          urban: { min: 5000, max: 15000 },
          rural: { min: 2000, max: 500 },
        },
      },
      "Generation.productionCap.rural must be whole numbers from 1 to 1000000 with min ≤ max, got [2000, 500]",
    ],
    [
      { populationShare: { min: -0.1, max: 1 } },
      "Generation.populationShare must be finite numbers from 0 to 2 with min ≤ max, got [-0.1, 1]",
    ],
    [
      { expectedStandardOfLiving: { min: 1.3, max: 1 } },
      "Generation.expectedStandardOfLiving must be finite numbers from 0 with min ≤ max, got [1.3, 1]",
    ],
    [
      {
        productionCap: {
          urban: { min: 5000, max: 1000001 },
          rural: { min: 500, max: 2000 },
        },
      },
      "Generation.productionCap.urban must be whole numbers from 1 to 1000000 with min ≤ max, got [5000, 1000001]",
    ],
    [
      { populationShare: { min: 1e6, max: 1e6 } },
      "Generation.populationShare must be finite numbers from 0 to 2 with min ≤ max, got [1000000, 1000000]",
    ],
    [
      { regionsPerPlanet: { min: 5, max: 101 } },
      "Generation.regionsPerPlanet must be whole numbers from 1 to 100 with min ≤ max, got [5, 101]",
    ],
  ])("rejects Generation settings %o", (Generation, message) => {
    const config = createConfig({ Generation });
    expect(() =>
      generatePlanets({ seed: "stellar", count: 1 }, config),
    ).toThrow(message);
  });

  test.each([1e-9, 0.99, 10.01, 0, -1, Number.POSITIVE_INFINITY])(
    "rejects a Region.productionRate of %s",
    (productionRate) => {
      const config = createConfig({ Region: { productionRate } });
      expect(() =>
        generatePlanets({ seed: "stellar", count: 1 }, config),
      ).toThrow(
        `Region.productionRate must be from 1 to 10 to generate planets, got ${productionRate}`,
      );
    },
  );

  test.each([1, 10])(
    "accepts a Region.productionRate of %s",
    (productionRate) => {
      const config = createConfig({ Region: { productionRate } });
      expect(
        generatePlanets({ seed: "stellar", count: 1 }, config),
      ).toHaveLength(1);
    },
  );

  test.each([0, 2.5, Number.NaN])("rejects a Pop.maxSize of %s", (maxSize) => {
    const config = createConfig({ Pop: { maxSize } });
    expect(() =>
      generatePlanets({ seed: "stellar", count: 1 }, config),
    ).toThrow(
      `Pop.maxSize must be a whole number from 1 to generate planets, got ${maxSize}`,
    );
  });

  test("accepts the limits of production caps and population share", () => {
    const config = createConfig({
      Generation: {
        regionsPerPlanet: { min: 1, max: 1 },
        productionCap: {
          urban: { min: 1000000, max: 1000000 },
          rural: { min: 1000000, max: 1000000 },
        },
        populationShare: { min: 2, max: 2 },
      },
    });
    const [planet] = generatePlanets({ seed: "stellar", count: 1 }, config);
    expect(planet?.regions).toHaveLength(1);
  });

  test("rejects settings that could need more than 1,000 pops in a region", () => {
    // 15,000 ÷ 1.05 × 1.1 ≈ 15,714.3 people, rounded up, in pops of 1, plus one.
    const config = createConfig({ Pop: { maxSize: 1 } });
    expect(() =>
      generatePlanets({ seed: "stellar", count: 1 }, config),
    ).toThrow(
      "A generated region could need up to 15716 pops, more than 1000: raise Pop.maxSize, or lower Generation.productionCap or Generation.populationShare",
    );
  });

  test.each([-1, 1.5, Number.NaN])("rejects a count of %s", (count) => {
    expect(() => generatePlanets({ seed: "stellar", count })).toThrow(
      `Planet count must be a whole number, got ${count}`,
    );
  });
});
