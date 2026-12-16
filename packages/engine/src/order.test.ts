import { afterEach, describe, expect, test, vi } from "vitest";
import {
  Cell,
  createCell,
  createConfig,
  createFaction,
  createGame,
  createInfrastructure,
  createPlanet,
  createPop,
  createRegion,
  Game,
  type OrderAction,
  type OrderReport,
} from "./index";

const config = createConfig({
  Infrastructure: {
    build: {
      production: { initialCost: 100, duration: 4, perTickCost: 50 },
      extraction: { initialCost: 100, duration: 4, perTickCost: 50 },
    },
  },
});

function piece(id: string, controller: string, fields = {}) {
  return createInfrastructure(
    { id, type: "production", controller, ...fields },
    config,
  );
}

function newGame(stockpile = 1000, pops = true): Game {
  const people = (id: string) =>
    createPop({ id, size: 1000, expectedStandardOfLiving: 1 }, config);
  const planet = createPlanet({
    id: "pl",
    name: "Ferrix",
    regions: [
      createRegion(
        {
          id: "r1",
          type: "urban",
          productionCap: 1e9,
          pops: [people("gov-pop")],
          cells: [
            createCell({
              id: "res-1",
              faction: "res",
              region: "r1",
              stockpile,
              pops: pops ? [people("res-pop")] : [],
            }),
          ],
          infrastructure: [
            piece("damaged", "res", { condition: 0.5 }),
            piece("intact", "res"),
            piece("partial", "res", { built: false, condition: 0.5 }),
            piece("theirs", "pl-faction", { condition: 0.5 }),
          ],
        },
        config,
      ),
    ],
  });
  const factions = [createFaction({ id: "res", name: "The Resistance" })];
  return new Game({ factions, planets: [planet] }, config);
}

function cellOf(game: Game): Cell {
  const cell = game.planets[0]?.regions[0]?.cells[0];
  if (!cell) throw new Error("cell missing");
  return cell;
}

const build: OrderAction = { type: "build", infrastructure: "production" };
const order = (action: OrderAction) => ({ from: "res", to: "res-1", action });

describe("orders", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("an order waits for the next tick, then is carried out and reported", () => {
    const game = newGame();
    const given = game.giveOrder(order(build));
    expect(given).toEqual({ id: "order-1", ...order(build) });
    expect(game.orders).toEqual([given]);
    expect(cellOf(game).operations).toEqual([]);
    expect(cellOf(game).stockpile).toBe(1000);

    game.tick();
    expect(game.orders).toEqual([]);
    expect(cellOf(game).operations.map((o) => o.target)).toEqual([
      "r1-infra-1",
    ]);
    expect(game.orderReports).toEqual([
      { order: given, status: "carried-out", operationId: "res-1-op-1" },
    ]);

    game.tick();
    expect(game.orderReports).toEqual([]);
  });

  test("an order does what calling its cell directly before the tick does", () => {
    const ordered = newGame();
    ordered.giveOrder(order(build));
    ordered.tick();
    const direct = newGame();
    cellOf(direct).build("production");
    direct.tick();
    expect(ordered.getState().planets).toEqual(direct.getState().planets);
  });

  test("a cell can be ordered to take up a build and to repair", () => {
    const game = newGame();
    game.giveOrder(
      order({ type: "continue-building", infrastructureId: "partial" }),
    );
    game.giveOrder(order({ type: "repair", infrastructureId: "damaged" }));
    game.tick();
    expect(cellOf(game).operations.map((o) => [o.type, o.target])).toEqual([
      ["build", "partial"],
      ["repair", "damaged"],
    ]);
  });

  test("a cell can be ordered to pause and resume an operation", () => {
    const game = newGame();
    const { id: operationId } = cellOf(game).build("production");
    const paused = () => cellOf(game).operations[0]?.paused;
    game.giveOrder(order({ type: "pause", operationId }));
    game.tick();
    expect(paused()).toBe(true);
    expect(game.orderReports[0]).toMatchObject({ operationId });
    game.giveOrder(order({ type: "resume", operationId }));
    game.tick();
    expect(paused()).toBe(false);
  });

  test("a planetary faction can order its regional cell", () => {
    const game = newGame();
    game.planets[0]?.regions[0]?.regionalCell.save(1000);
    game.giveOrder({ from: "pl-faction", to: "r1-cell", action: build });
    game.tick();
    expect(game.orderReports[0]?.status).toBe("carried-out");
  });

  test("orders are carried out in the order given, and one failing doesn't stop the rest", () => {
    // Enough for one build's initial cost, not two.
    const game = newGame(150);
    game.giveOrder(order(build));
    game.giveOrder(order(build));
    game.giveOrder(order({ type: "pause", operationId: "res-1-op-1" }));
    game.tick();
    expect(game.orderReports.map((r) => [r.order.id, r.status])).toEqual([
      ["order-1", "carried-out"],
      ["order-2", "failed"],
      ["order-3", "carried-out"],
    ]);
    expect(cellOf(game).operations).toHaveLength(1);
  });

  const repair = (infrastructureId: string): OrderAction => ({
    type: "repair",
    infrastructureId,
  });
  const take = (infrastructureId: string): OrderAction => ({
    type: "continue-building",
    infrastructureId,
  });
  test.each([
    ["no-infrastructure", repair("nothing")],
    ["not-controlled", repair("theirs")],
    ["not-built", repair("partial")],
    ["intact", repair("intact")],
    ["already-built", take("intact")],
    ["no-operation", { type: "pause", operationId: "nothing" } as const],
    ["no-operation", { type: "resume", operationId: "nothing" } as const],
  ])("reports %s for %o", (reason, action) => {
    const game = newGame();
    const given = game.giveOrder(order(action));
    game.tick();
    expect(game.orderReports).toEqual([
      { order: given, status: "failed", reason, message: expect.any(String) },
    ]);
    expect(cellOf(game).operations).toEqual([]);
    expect(cellOf(game).stockpile).toBeGreaterThanOrEqual(1000);
  });

  test("reports why a cell can't afford, reach, or share work", () => {
    const reason = (game: Game) =>
      game.orderReports.map((r) => (r.status === "failed" ? r.reason : null));

    const poor = newGame(0);
    poor.giveOrder(order(build));
    poor.tick();
    expect(reason(poor)).toEqual(["unaffordable"]);
    expect(poor.orderReports[0]).toMatchObject({
      message:
        "Cell res-1 can't afford the initial cost of 100 from its stockpile of 0",
    });

    const absent = newGame(1000, false);
    absent.giveOrder(order(build));
    absent.tick();
    expect(reason(absent)).toEqual(["no-presence"]);

    const busy = newGame();
    busy.giveOrder(order(repair("damaged")));
    busy.giveOrder(order(repair("damaged")));
    busy.tick();
    expect(reason(busy)).toEqual([null, "already-worked-on"]);

    const government = newGame();
    government.giveOrder({
      from: "pl-faction",
      to: "r1-cell",
      action: { type: "build", infrastructure: "extraction" },
    });
    government.tick();
    expect(reason(government)).toEqual(["not-allowed"]);
  });

  test("a cell that doesn't exist, or of another faction, doesn't carry out an order", () => {
    const game = newGame();
    game.giveOrder({ from: "res", to: "nobody", action: build });
    game.giveOrder({ from: "pl-faction", to: "res-1", action: build });
    game.tick();
    expect(game.orderReports).toMatchObject([
      { reason: "no-recipient", message: "There is no cell nobody" },
      {
        reason: "wrong-faction",
        message: "Cell res-1 doesn't take orders from faction pl-faction",
      },
    ]);
    expect(cellOf(game).operations).toEqual([]);
  });

  test("an error that isn't a broken rule isn't hidden in a report", () => {
    vi.spyOn(Cell.prototype, "build").mockImplementation(() => {
      throw new TypeError("bug");
    });
    const game = newGame();
    game.giveOrder(order(build));
    let error: unknown;
    try {
      game.tick();
    } catch (caught) {
      error = caught;
    }
    expect(error).toMatchObject({
      message: "Order order-1 to cell res-1 hit an unexpected error: bug",
      cause: new TypeError("bug"),
    });
  });

  test.each([
    ["Unknown order action demolish", { type: "demolish" }],
    ["Unknown order action toString", { type: "toString" }],
    [
      "Can't order unknown infrastructure shipyard",
      { type: "build", infrastructure: "shipyard" },
    ],
  ])(
    "refuses a malformed order when it's given or loaded: %s",
    (message, action) => {
      const malformed = order(action as unknown as OrderAction);
      const game = newGame();
      expect(() => game.giveOrder(malformed)).toThrow(message);
      expect(game.orders).toEqual([]);
      expect(game.giveOrder(order(build)).id).toBe("order-1");
      expect(() =>
        createGame({
          ...newGame().getState(),
          orders: [{ id: "order-1", ...malformed }],
        }),
      ).toThrow(message);
    },
  );

  test("reports last through a call that advances several ticks", () => {
    const game = newGame(0);
    game.giveOrder(order(build));
    game.tick(3);
    expect(game.orderReports).toMatchObject([{ reason: "unaffordable" }]);
    game.tick(0);
    expect(game.orderReports).toHaveLength(1);
    game.tick(2);
    expect(game.orderReports).toEqual([]);
  });

  test("after an unexpected error, orders already carried out aren't repeated", () => {
    vi.spyOn(Cell.prototype, "repair").mockImplementationOnce(() => {
      throw new TypeError("bug");
    });
    const game = newGame();
    game.giveOrder(order(build));
    game.giveOrder(order(repair("damaged")));
    const last = game.giveOrder(order(take("partial")));
    expect(() => game.tick()).toThrow("bug");
    expect(game.orderReports.map((r) => r.order.id)).toEqual(["order-1"]);
    expect(game.orders).toEqual([last]);

    game.tick();
    expect(cellOf(game).operations.map((o) => o.target)).toEqual([
      "r1-infra-1",
      "partial",
    ]);
  });

  test("a game created with orders numbers new ones after them", () => {
    const { factions, planets } = newGame().getState();
    const given = (id: string) => ({ id, ...order(build) });
    const create = (nextOrderNumber?: number) =>
      new Game(
        {
          factions,
          planets,
          orders: [given("order-2"), given("imported")],
          orderReports: [
            {
              order: given("order-4"),
              status: "carried-out",
              operationId: "x",
            },
          ],
          nextOrderNumber,
        },
        config,
      );
    const game = create();
    // Their reports are gone after two ticks, but their numbers stay used.
    game.tick();
    game.tick();
    expect(game.giveOrder(order(build)).id).toBe("order-5");
    expect(game.giveOrder(order(build)).id).toBe("order-6");
    expect(create(3).giveOrder(order(build)).id).toBe("order-5");
    expect(create(9).giveOrder(order(build)).id).toBe("order-9");
  });

  test("waiting orders and reports are saved with the game", () => {
    const game = newGame();
    game.giveOrder(order(build));
    game.tick();
    game.giveOrder(order(repair("damaged")));
    const copy = new Game(JSON.parse(JSON.stringify(game.getState())), config);
    expect(copy.getState()).toEqual(game.getState());
    expect(copy.giveOrder(order(build)).id).toBe("order-3");
    game.giveOrder(order(build));
    copy.tick(3);
    game.tick(3);
    expect(copy.getState()).toEqual(game.getState());
  });

  test("two orders with the same id are an error", () => {
    const state = newGame().getState();
    const one = { id: "order-1", ...order(build) };
    const report = { order: one, status: "carried-out", operationId: "x" };
    const message = "More than one order has the id order-1";
    expect(() => createGame({ ...state, orders: [one, one] })).toThrow(message);
    expect(() =>
      createGame({
        ...state,
        orders: [one],
        orderReports: [report as OrderReport],
      }),
    ).toThrow(message);
  });

  test.each([
    ["not a number", { nextOrderNumber: Number.NaN }],
    ["a fraction", { nextOrderNumber: 1.5 }],
    ["below 1", { nextOrderNumber: 0 }],
    [
      "too large to count from",
      { orders: [{ id: "order-99999999999999999999", ...order(build) }] },
    ],
  ])("a next order number that's %s is an error", (_, fields) => {
    const state = newGame().getState();
    expect(() => createGame({ ...state, ...fields })).toThrow(
      "Next order number must be a whole number from 1",
    );
  });

  test("loading a state without orders clears them", () => {
    const game = newGame();
    game.giveOrder(order(build));
    const { factions, planets } = newGame().getState();
    game.setState({ factions, planets });
    expect(game.orders).toEqual([]);
    expect(game.giveOrder(order(build)).id).toBe("order-1");
  });

  test("a state that's refused leaves the game as it was", () => {
    const game = newGame();
    game.giveOrder(order(build));
    const before = game.getState();
    expect(() =>
      game.setState({
        ...newGame(5).getState(),
        factions: [createFaction({ id: "other", name: "Other" })],
      }),
    ).toThrow("names faction res");
    expect(game.getState()).toEqual(before);
  });

  test("giving an order doesn't change an earlier state", () => {
    const game = newGame();
    const before = game.getState();
    game.giveOrder(order(build));
    expect(before.orders).toEqual([]);
  });
});
