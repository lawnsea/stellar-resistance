import { describe, expect, test } from "vitest";
import {
  createCell,
  createInfrastructure,
  createOperation,
  createRegion,
  type Infrastructure,
  Operation,
  Region,
} from "./index";

const build = createOperation({
  id: "c1-op-1",
  type: "build",
  target: "r1-infra-1",
  initialCost: 100,
  duration: 4,
  perTickCost: 50,
});

describe("createOperation", () => {
  test("creates an operation", () => {
    expect(build).toEqual({
      id: "c1-op-1",
      type: "build",
      target: "r1-infra-1",
      initialCost: 100,
      duration: 4,
      perTickCost: 50,
      paused: false,
    });
    expect(createOperation({ ...build, paused: true }).paused).toBe(true);
  });

  test.each([
    [{ initialCost: -1 }, "initial cost must be at least 0"],
    [{ perTickCost: Number.NaN }, "per-tick cost must be at least 0"],
    [{ duration: 0 }, "duration must be a positive number"],
  ])("rejects %o", (fields, message) => {
    expect(() => createOperation({ ...build, ...fields })).toThrow(
      `Operation c1-op-1 ${message}`,
    );
  });
});

describe("Operation", () => {
  // A build operation on an unbuilt piece in its cell's region.
  function building(
    condition = 0,
    perTickCost = 50,
  ): { operation: Operation; target: Infrastructure } {
    const region = new Region(
      createRegion({
        id: "r1",
        type: "urban",
        productionCap: 1e9,
        cells: [createCell({ id: "c1", faction: "res", region: "r1" })],
        infrastructure: [
          createInfrastructure({
            id: "r1-infra-1",
            type: "production",
            controller: "res",
            built: false,
            condition,
          }),
        ],
      }),
    );
    const cell = region.cells[0];
    const target = region.infrastructure[0];
    if (!cell || !target) throw new Error("setup missing");
    const operation = cell.startOperation("build", "r1-infra-1", {
      initialCost: 0,
      duration: 4,
      perTickCost,
    });
    return { operation, target };
  }

  // A repair operation on a built piece in its cell's region.
  function repairing(condition: number): {
    operation: Operation;
    target: Infrastructure;
  } {
    const region = new Region(
      createRegion({
        id: "r1",
        type: "urban",
        productionCap: 1e9,
        cells: [createCell({ id: "c1", faction: "res", region: "r1" })],
        infrastructure: [
          createInfrastructure({
            id: "r1-infra-1",
            type: "production",
            controller: "res",
            condition,
          }),
        ],
      }),
    );
    const cell = region.cells[0];
    const target = region.infrastructure[0];
    if (!cell || !target) throw new Error("setup missing");
    const operation = cell.startOperation("repair", "r1-infra-1", {
      initialCost: 0,
      duration: 4,
      perTickCost: 50,
    });
    return { operation, target };
  }

  test("a paid tick of repair restores its target by 1 / duration", () => {
    const { operation, target } = repairing(0.5);
    operation.receive(25);
    operation.tick();
    expect(target.condition).toBeCloseTo(0.625, 6);
    expect(operation.done).toBe(false);
  });

  test("a repair is done when its target is intact, and charged only what that takes", () => {
    const { operation, target } = repairing(0.9);
    expect(operation.tickCost).toBeCloseTo(20, 6);
    operation.receive(operation.tickCost);
    operation.tick();
    expect(target.condition).toBe(1);
    expect(operation.done).toBe(true);
  });

  function tickWith(payment: number, condition = 0) {
    const built = building(condition);
    built.operation.receive(payment);
    built.operation.tick();
    return built;
  }

  test("exposes its fields", () => {
    const operation = new Operation(build);
    expect(operation.id).toBe("c1-op-1");
    expect(operation.type).toBe("build");
    expect(operation.target).toBe("r1-infra-1");
    expect(operation.initialCost).toBe(100);
    expect(operation.duration).toBe(4);
    expect(operation.perTickCost).toBe(50);
    expect(operation.done).toBe(false);
    expect(operation.cell).toBeUndefined();
    expect(operation.targetInfrastructure).toBeUndefined();
  });

  test("finds its target in its cell's region", () => {
    const { operation, target } = building();
    expect(operation.targetInfrastructure).toBe(target);
  });

  test("a tick paid in full raises its target's condition by 1 / duration", () => {
    expect(tickWith(50).target.condition).toBeCloseTo(0.25, 6);
  });

  test("a tick paid in part raises it by the share paid", () => {
    expect(tickWith(20).target.condition).toBeCloseTo(0.1, 6);
    expect(tickWith(0).target.condition).toBe(0);
  });

  test("a negative payment does no work", () => {
    expect(tickWith(-1e-14, 0.5).target.condition).toBe(0.5);
  });

  test("a payment pays for one tick", () => {
    const { operation, target } = building();
    operation.receive(50);
    operation.tick(3);
    expect(target.condition).toBeCloseTo(0.25, 6);
    operation.tick();
    expect(target.condition).toBeCloseTo(0.25, 6);
  });

  test("it needs its per-tick cost each tick, but on its last only what finishing takes", () => {
    expect(building(0).operation.tickCost).toBe(50);
    expect(building(0.75).operation.tickCost).toBeCloseTo(50, 6);
    // 0.1 left at 1/4 a tick: 0.4 of a tick's cost.
    expect(building(0.9).operation.tickCost).toBeCloseTo(20, 6);
    expect(new Operation(build).tickCost).toBe(50);
  });

  test("paused, it costs nothing and does no work; resumed, it carries on", () => {
    const { operation, target } = building(0.5);
    operation.pause();
    expect(operation.paused).toBe(true);
    expect(operation.tickCost).toBe(0);
    operation.receive(50);
    operation.tick();
    expect(target.condition).toBe(0.5);
    operation.resume();
    expect(operation.tickCost).toBe(50);
    operation.receive(50);
    operation.tick();
    expect(target.condition).toBeCloseTo(0.75, 6);
  });

  test("paused, an operation with no per-tick cost does no work", () => {
    const { operation, target } = building(0, 0);
    operation.pause();
    operation.tick();
    expect(target.condition).toBe(0);
  });

  test("it's done when its target is built", () => {
    const { operation, target } = tickWith(50, 0.75);
    expect(target.built).toBe(true);
    expect(operation.done).toBe(true);
  });

  test("an operation with no per-tick cost works every tick", () => {
    const { operation, target } = building(0, 0);
    operation.tick(2);
    expect(target.condition).toBeCloseTo(0.5, 6);
  });

  test("gets and sets its state", () => {
    const operation = new Operation(build);
    const other = { ...build, perTickCost: 20 };
    operation.setState(other);
    expect(operation.getState()).toBe(other);
  });
});
