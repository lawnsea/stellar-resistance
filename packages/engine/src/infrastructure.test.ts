import { describe, expect, test } from "vitest";
import { createConfig, createInfrastructure, Infrastructure } from "./index";

const config = createConfig({
  Infrastructure: {
    upkeep: { production: 100, extraction: 50 },
    neglectEfficiency: 0.2,
    repairEfficiency: 0.2,
    destructionThreshold: 0.05,
  },
});

const plant = createInfrastructure(
  { id: "i1", type: "production", controller: "gov" },
  config,
);

describe("createInfrastructure", () => {
  test("starts intact with a budget equal to its type's requirement", () => {
    expect(plant).toEqual({
      id: "i1",
      type: "production",
      controller: "gov",
      condition: 1,
      upkeepBudget: 100,
      built: true,
    });
  });

  test("keeps a given condition and budget", () => {
    const worn = createInfrastructure(
      { ...plant, condition: 0.5, upkeepBudget: 150 },
      config,
    );
    expect([worn.condition, worn.upkeepBudget]).toEqual([0.5, 150]);
  });

  test.each([0, -0.1, 1.1, Number.NaN])(
    "rejects condition %s when built",
    (condition) => {
      expect(() =>
        createInfrastructure({ ...plant, condition }, config),
      ).toThrow("Infrastructure i1 condition must be in (0, 1] when built");
    },
  );

  test.each([1, -0.1, Number.NaN])(
    "rejects condition %s when unbuilt",
    (condition) => {
      expect(() =>
        createInfrastructure({ ...plant, built: false, condition }, config),
      ).toThrow("Infrastructure i1 condition must be in [0, 1) when unbuilt");
    },
  );

  test.each([-1, Number.NaN])("rejects upkeep budget %s", (upkeepBudget) => {
    expect(() =>
      createInfrastructure({ ...plant, upkeepBudget }, config),
    ).toThrow("Infrastructure i1 upkeep budget must be at least 0");
  });
});

describe("Infrastructure", () => {
  function tickWith(upkeep: number, condition = 0.5): Infrastructure {
    const item = new Infrastructure({ ...plant, condition }, config);
    item.receive(upkeep);
    item.tick();
    return item;
  }

  test("exposes its fields and its type's upkeep", () => {
    const item = new Infrastructure(plant, config);
    expect(item.id).toBe("i1");
    expect(item.type).toBe("production");
    expect(item.controllerId).toBe("gov");
    expect(item.condition).toBe(1);
    expect(item.upkeepBudget).toBe(100);
    expect(item.fullUpkeep).toBe(100);
    expect(item.upkeepRequirement).toBe(100);
  });

  test("its upkeep requirement scales with its condition", () => {
    const item = new Infrastructure({ ...plant, condition: 0.3 }, config);
    expect(item.upkeepRequirement).toBeCloseTo(30, 6);
  });

  test("upkeep matching its condition leaves its condition unchanged", () => {
    expect(tickWith(50).condition).toBe(0.5);
  });

  test("upkeep below its condition damages it by a share of the gap", () => {
    // 30% of the requirement against a condition of 0.5.
    expect(tickWith(30).condition).toBeCloseTo(0.5 - 0.2 * (0.5 - 0.3), 6);
  });

  test("upkeep above its condition repairs it by a share of the gap", () => {
    // 200 of 100 against a condition of 0.5: (2 - 0.5) × 0.2 = 0.3.
    expect(tickWith(200).condition).toBeCloseTo(0.8, 6);
  });

  test("repair stops at 1.0", () => {
    expect(tickWith(1000, 0.9).condition).toBe(1);
  });

  test("full upkeep repairs damage", () => {
    expect(tickWith(100).condition).toBeCloseTo(0.5 + 0.2 * 0.5, 6);
  });

  test("its condition approaches the share of upkeep paid", () => {
    const item = new Infrastructure(plant, config);
    for (let i = 0; i < 100; i++) {
      item.receive(50);
      item.tick();
    }
    expect(item.condition).toBeCloseTo(0.5, 6);
  });

  test("it's destroyed when its condition falls below the threshold", () => {
    // 0.06 − 0.2 × 0.06 = 0.048.
    expect(tickWith(0, 0.06).destroyed).toBe(true);
    expect(
      new Infrastructure({ ...plant, condition: 0.05 }, config).destroyed,
    ).toBe(false);
  });

  test("a tick it wasn't offered upkeep damages it like one paid nothing", () => {
    const item = new Infrastructure({ ...plant, condition: 0.5 }, config);
    item.tick();
    expect(item.condition).toBeCloseTo(0.4, 6);
  });

  test("gets and sets its state", () => {
    const item = new Infrastructure(plant, config);
    const other = { ...plant, controller: "res" };
    item.setState(other);
    expect(item.controllerId).toBe("res");
    expect(item.getState()).toBe(other);
  });
});

describe("Unbuilt infrastructure", () => {
  test("createInfrastructure defaults to built", () => {
    expect(plant.built).toBe(true);
    expect(
      createInfrastructure(
        { ...plant, built: false, condition: undefined },
        config,
      ).built,
    ).toBe(false);
  });

  function unbuilt(condition?: number): Infrastructure {
    return new Infrastructure(
      createInfrastructure({ ...plant, built: false, condition }, config),
      config,
    );
  }

  test("it starts at condition 0", () => {
    expect(unbuilt().condition).toBe(0);
  });

  test("upkeep matching its condition holds it, and less damages it", () => {
    const held = unbuilt(0.5);
    held.receive(50);
    held.tick();
    expect(held.condition).toBe(0.5);
    const neglected = unbuilt(0.5);
    neglected.receive(30);
    neglected.tick();
    expect(neglected.condition).toBeCloseTo(0.5 - 0.2 * (0.5 - 0.3), 6);
  });

  test("upkeep beyond its condition doesn't build it", () => {
    const item = unbuilt(0.5);
    item.receive(1000);
    item.tick();
    expect(item.condition).toBe(0.5);
    expect(item.built).toBe(false);
  });

  test("it isn't destroyed by itself below the threshold; its region decides", () => {
    expect(unbuilt(0.01).destroyed).toBe(false);
  });

  test("construction raises its condition and builds it at 1.0", () => {
    const item = unbuilt();
    for (let i = 0; i < 9; i++) {
      item.construct(0.1);
    }
    expect(item.condition).toBeCloseTo(0.9, 6);
    expect(item.built).toBe(false);
    // Ten tenths sum to just under 1.0 in floating point.
    item.construct(0.1);
    expect(item.condition).toBe(1);
    expect(item.built).toBe(true);
  });

  test("repair work raises a built piece's condition, up to 1.0", () => {
    const item = new Infrastructure({ ...plant, condition: 0.4 }, config);
    item.restore(0.2);
    expect(item.condition).toBeCloseTo(0.6, 6);
    // Two fifths sum to just under 0.4 in floating point.
    item.restore(0.2);
    item.restore(0.2);
    expect(item.condition).toBe(1);
    item.restore(0.2);
    expect(item.condition).toBe(1);
  });

  test("repair work doesn't build an unbuilt piece", () => {
    const item = unbuilt(0.5);
    item.restore(0.25);
    expect(item.condition).toBe(0.5);
    expect(item.built).toBe(false);
  });

  test("construction doesn't repair built infrastructure", () => {
    const item = new Infrastructure({ ...plant, condition: 0.5 }, config);
    item.construct(0.25);
    expect(item.condition).toBe(0.5);
  });
});
