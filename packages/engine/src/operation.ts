import type { Cell } from "./cell";
import type { Infrastructure } from "./infrastructure";
import type { Stateful, Tickable } from "./traits";

export type OperationType = "build";

export interface OperationCosts {
  readonly initialCost: number;
  readonly duration: number;
  readonly perTickCost: number;
}

export interface OperationState extends OperationCosts {
  readonly id: string;
  readonly type: OperationType;
  readonly target: string;
}

export function createOperation(fields: OperationState): OperationState {
  const { id, type, target, initialCost, duration, perTickCost } = fields;
  for (const [name, value] of [
    ["initial cost", initialCost],
    ["per-tick cost", perTickCost],
  ] as const) {
    if (!(value >= 0) || !Number.isFinite(value)) {
      throw new Error(
        `Operation ${id} ${name} must be at least 0, got ${value}`,
      );
    }
  }
  if (!(duration > 0) || !Number.isFinite(duration)) {
    throw new Error(
      `Operation ${id} duration must be a positive number, got ${duration}`,
    );
  }
  return { id, type, target, initialCost, duration, perTickCost };
}

export class Operation implements Stateful<OperationState>, Tickable {
  private _state: OperationState;
  private payment = 0;
  private readonly _cell: Cell | undefined;

  constructor(state: OperationState, cell?: Cell) {
    this._state = state;
    this._cell = cell;
  }

  get id(): string {
    return this._state.id;
  }

  get type(): OperationType {
    return this._state.type;
  }

  get target(): string {
    return this._state.target;
  }

  get initialCost(): number {
    return this._state.initialCost;
  }

  get duration(): number {
    return this._state.duration;
  }

  get perTickCost(): number {
    return this._state.perTickCost;
  }

  // What a build operation is building, found in its cell's region.
  get targetInfrastructure(): Infrastructure | undefined {
    return this._cell?.region?.infrastructure.find(
      (item) => item.id === this._state.target,
    );
  }

  // The share of its per-tick cost it needs this tick: on its last tick, only
  // what finishing its target takes.
  get tickCost(): number {
    const { perTickCost, duration } = this._state;
    const condition = this.targetInfrastructure?.condition ?? 0;
    return perTickCost * Math.min(1, Math.max(0, (1 - condition) * duration));
  }

  get done(): boolean {
    return this.targetInfrastructure?.built ?? false;
  }

  get cell(): Cell | undefined {
    return this._cell;
  }

  getState(): OperationState {
    return this._state;
  }

  setState(state: OperationState): void {
    this._state = state;
  }

  receive(payment: number): void {
    this.payment = payment;
  }

  // Each payment pays for one tick: further ticks without one do no work.
  tick(n = 1): void {
    for (let i = 0; i < n; i++) {
      const { perTickCost, duration } = this._state;
      const share =
        perTickCost > 0
          ? Math.min(1, Math.max(0, this.payment / perTickCost))
          : 1;
      this.payment = 0;
      this.targetInfrastructure?.construct(share / duration);
    }
  }
}
