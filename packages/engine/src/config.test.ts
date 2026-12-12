import { describe, expect, test } from "vitest";
import {
  createConfig,
  defaultCellConfig,
  defaultConfig,
  defaultGenerationConfig,
  defaultInfrastructureConfig,
  defaultPopConfig,
  defaultRegionConfig,
} from "./index";

describe("defaultConfig", () => {
  test("composes each module's defaults under its namespace", () => {
    expect(defaultConfig).toEqual({
      Pop: defaultPopConfig,
      Region: defaultRegionConfig,
      Cell: defaultCellConfig,
      Infrastructure: defaultInfrastructureConfig,
      Generation: defaultGenerationConfig,
    });
  });
});

describe("createConfig", () => {
  test("with no overrides, matches the defaults", () => {
    expect(createConfig()).toEqual(defaultConfig);
  });

  test("overrides settings one by one, keeping the rest of each namespace", () => {
    const config = createConfig({
      Pop: { baseBirthRate: 0 },
      Infrastructure: { neglectEfficiency: 0.5 },
    });
    expect(config.Pop).toEqual({ ...defaultPopConfig, baseBirthRate: 0 });
    expect(config.Infrastructure).toEqual({
      ...defaultInfrastructureConfig,
      neglectEfficiency: 0.5,
    });
    expect(config.Region).toEqual(defaultRegionConfig);
  });

  test("an undefined override keeps the default", () => {
    const config = createConfig({
      Pop: { maxSize: undefined, baseBirthRate: 0 },
      Region: { productionRate: undefined },
    });
    expect(config.Pop).toEqual({ ...defaultPopConfig, baseBirthRate: 0 });
    expect(config.Region).toEqual(defaultRegionConfig);
  });

  test("replaces a record setting whole", () => {
    const upkeep = { production: 1, extraction: 2 };
    expect(
      createConfig({ Infrastructure: { upkeep } }).Infrastructure.upkeep,
    ).toBe(upkeep);
  });

  test("merges onto a given base", () => {
    const base = createConfig({ Region: { productionRate: 2 } });
    const config = createConfig({ Pop: { maxSize: 10 } }, base);
    expect(config.Region.productionRate).toBe(2);
    expect(config.Pop.maxSize).toBe(10);
  });

  test("doesn't change the defaults", () => {
    createConfig({ Cell: { savingsRate: 0.5 } });
    expect(defaultConfig.Cell.savingsRate).toBe(0);
  });
});
