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

  test.each([-1, 1.5, Number.NaN])("rejects a count of %s", (count) => {
    expect(() => generatePlanets({ seed: "stellar", count })).toThrow(
      `Planet count must be a whole number, got ${count}`,
    );
  });
});
