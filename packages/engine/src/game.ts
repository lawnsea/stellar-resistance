import { defaultConfig, type EngineConfig } from "./config";
import { Faction, type FactionState } from "./faction";
import {
  carryOutOrder,
  checkOrderAction,
  type OrderFields,
  type OrderReport,
  type OrderState,
} from "./order";
import { Planet, type PlanetState } from "./planet";
import type { Stateful, Tickable } from "./traits";

export interface GameState {
  readonly factions: readonly FactionState[];
  readonly planets: readonly PlanetState[];
  readonly orders: readonly OrderState[];
  readonly orderReports: readonly OrderReport[];
  readonly nextOrderNumber: number;
}

export interface GameFields extends Pick<GameState, "factions" | "planets"> {
  readonly orders?: readonly OrderState[];
  readonly orderReports?: readonly OrderReport[];
  readonly nextOrderNumber?: number;
}

export function createGame(fields: GameFields): GameState {
  const orders = [...(fields.orders ?? [])];
  for (const order of orders) {
    checkOrderAction(order.action);
  }
  const orderReports = [...(fields.orderReports ?? [])];
  const ids = [...orders, ...orderReports.map(({ order }) => order)].map(
    ({ id }) => id,
  );
  const repeated = ids.find((id, i) => ids.indexOf(id) !== i);
  if (repeated !== undefined) {
    throw new Error(`More than one order has the id ${repeated}`);
  }
  // Numbered above every order given, so ids are never reused.
  const nextOrderNumber = ids.reduce(
    (next, id) =>
      Math.max(next, Number(/^order-(\d+)$/.exec(id)?.[1] ?? 0) + 1),
    fields.nextOrderNumber ?? 1,
  );
  if (!Number.isSafeInteger(nextOrderNumber) || nextOrderNumber < 1) {
    throw new Error(
      `Next order number must be a whole number from 1 to ${Number.MAX_SAFE_INTEGER}, got ${nextOrderNumber}`,
    );
  }
  return {
    factions: [...fields.factions],
    planets: [...fields.planets],
    orders,
    orderReports,
    nextOrderNumber,
  };
}

export class Game implements Stateful<GameState>, Tickable {
  private _factions: readonly Faction[] = [];
  private _planets: readonly Planet[] = [];
  private _orders: readonly OrderState[] = [];
  private _orderReports: readonly OrderReport[] = [];
  private nextOrderNumber = 1;
  private readonly config: EngineConfig;

  constructor(fields: GameFields, config: EngineConfig = defaultConfig) {
    this.config = config;
    this.setState(fields);
  }

  get factions(): readonly Faction[] {
    return this._factions;
  }

  get planets(): readonly Planet[] {
    return this._planets;
  }

  // Orders given and not yet carried out.
  get orders(): readonly OrderState[] {
    return this._orders;
  }

  // What became of the orders carried out by the last call to tick.
  get orderReports(): readonly OrderReport[] {
    return this._orderReports;
  }

  giveOrder(fields: OrderFields): OrderState {
    checkOrderAction(fields.action);
    const order = {
      id: `order-${this.nextOrderNumber}`,
      from: fields.from,
      to: fields.to,
      action: { ...fields.action },
    };
    this.nextOrderNumber++;
    this._orders = [...this._orders, order];
    return order;
  }

  getState(): GameState {
    return {
      factions: this._factions.map((faction) => faction.getState()),
      planets: this._planets.map((planet) => planet.getState()),
      orders: this._orders,
      orderReports: this._orderReports,
      nextOrderNumber: this.nextOrderNumber,
    };
  }

  // Checks everything before replacing anything, so a state that's refused
  // leaves the game as it was.
  setState(fields: GameFields): void {
    const state = createGame(fields);
    const factions = state.factions.map((faction) => new Faction(faction));
    const planets = state.planets.map(
      (planet) => new Planet(planet, this.config),
    );
    const byId = new Map(factions.map((faction) => [faction.id, faction]));
    const cellIds = new Set<string>();
    for (const planet of planets) {
      for (const region of planet.regions) {
        for (const { id } of [region.regionalCell, ...region.cells]) {
          if (cellIds.has(id)) {
            throw new Error(`More than one cell has the id ${id}`);
          }
          cellIds.add(id);
        }
        for (const cell of region.cells) {
          if (cell.factionId === planet.planetaryFaction.id) continue;
          const faction = byId.get(cell.factionId);
          if (!faction) {
            throw new Error(
              `Cell ${cell.id} names faction ${cell.factionId}, which isn't in the game`,
            );
          }
          faction.addCell(cell);
        }
        for (const item of region.infrastructure) {
          if (
            item.controllerId !== planet.planetaryFaction.id &&
            !byId.has(item.controllerId)
          ) {
            throw new Error(
              `Infrastructure ${item.id} is controlled by faction ${item.controllerId}, which isn't in the game`,
            );
          }
        }
      }
    }
    this._factions = factions;
    this._planets = planets;
    this._orders = state.orders;
    this._orderReports = state.orderReports;
    this.nextOrderNumber = state.nextOrderNumber;
  }

  tick(n = 1): void {
    // Cleared once per call, so advancing several ticks loses no reports.
    if (n > 0) {
      this._orderReports = [];
    }
    for (let i = 0; i < n; i++) {
      this.carryOutOrders();
      for (const planet of this._planets) {
        planet.tick();
      }
    }
  }

  private carryOutOrders(): void {
    const cells = new Map(
      this._planets
        .flatMap((planet) => planet.regions)
        .flatMap((region) => [region.regionalCell, ...region.cells])
        .map((cell) => [cell.id, cell]),
    );
    // Each order leaves the waiting list before it's carried out, so an
    // unexpected error can't make the next tick repeat any.
    for (const order of this._orders) {
      this._orders = this._orders.slice(1);
      const report = carryOutOrder(order, cells.get(order.to));
      this._orderReports = [...this._orderReports, report];
    }
  }
}
