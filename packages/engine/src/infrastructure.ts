import { defaultConfig, type EngineConfig } from "./config";
import type { Stateful, Tickable } from "./traits";

// Build and repair work come in 1/duration steps, whose sum can fall just
// short of 1.0.
const WORK_TOLERANCE = 1e-9;

export const infrastructureTypes = ["production", "extraction"] as const;

export type InfrastructureType = (typeof infrastructureTypes)[number];

export interface InfrastructureState {
  readonly id: string;
  readonly type: InfrastructureType;
  readonly controller: string;
  readonly condition: number;
  readonly upkeepBudget: number;
  readonly built: boolean;
}

export interface InfrastructureFields
  extends Pick<InfrastructureState, "id" | "type" | "controller"> {
  readonly condition?: number;
  readonly upkeepBudget?: number;
  readonly built?: boolean;
}

export function createInfrastructure(
  fields: InfrastructureFields,
  config: EngineConfig = defaultConfig,
): InfrastructureState {
  const { id, type, controller } = fields;
  const built = fields.built ?? true;
  const condition = fields.condition ?? (built ? 1 : 0);
  const upkeepBudget =
    fields.upkeepBudget ?? config.Infrastructure.upkeep[type];
  if (
    built
      ? !(condition > 0 && condition <= 1)
      : !(condition >= 0 && condition < 1)
  ) {
    throw new Error(
      `Infrastructure ${id} condition must be in ${built ? "(0, 1]" : "[0, 1)"} when ${built ? "built" : "unbuilt"}, got ${condition}`,
    );
  }
  if (!(upkeepBudget >= 0) || !Number.isFinite(upkeepBudget)) {
    throw new Error(
      `Infrastructure ${id} upkeep budget must be at least 0, got ${upkeepBudget}`,
    );
  }
  return { id, type, controller, condition, upkeepBudget, built };
}

export class Infrastructure implements Stateful<InfrastructureState>, Tickable {
  private _state: InfrastructureState;
  private upkeep = 0;
  private readonly config: EngineConfig;

  constructor(
    state: InfrastructureState,
    config: EngineConfig = defaultConfig,
  ) {
    this._state = state;
    this.config = config;
  }

  get id(): string {
    return this._state.id;
  }

  get type(): InfrastructureType {
    return this._state.type;
  }

  get controllerId(): string {
    return this._state.controller;
  }

  get condition(): number {
    return this._state.condition;
  }

  get upkeepBudget(): number {
    return this._state.upkeepBudget;
  }

  get fullUpkeep(): number {
    return this.config.Infrastructure.upkeep[this._state.type];
  }

  get upkeepRequirement(): number {
    return this.fullUpkeep * this._state.condition;
  }

  get built(): boolean {
    return this._state.built;
  }

  get staffRequirement(): number {
    return this.config.Infrastructure.staff[this._state.type];
  }

  get destroyed(): boolean {
    return (
      this.built &&
      this._state.condition < this.config.Infrastructure.destructionThreshold
    );
  }

  getState(): InfrastructureState {
    return this._state;
  }

  setState(state: InfrastructureState): void {
    this._state = state;
  }

  receive(upkeep: number): void {
    this.upkeep = upkeep;
  }

  // Raises an unbuilt piece's condition by build work, and builds it at 1.0.
  construct(amount: number): void {
    if (this.built) {
      return;
    }
    const condition = this._state.condition + amount;
    this._state =
      condition >= 1 - WORK_TOLERANCE
        ? { ...this._state, condition: 1, built: true }
        : { ...this._state, condition };
  }

  // Raises a built piece's condition by repair work, up to 1.0.
  restore(amount: number): void {
    if (!this.built) {
      return;
    }
    const condition = this._state.condition + amount;
    this._state = {
      ...this._state,
      condition: condition >= 1 - WORK_TOLERANCE ? 1 : condition,
    };
  }

  tick(n = 1): void {
    for (let i = 0; i < n; i++) {
      const full = this.fullUpkeep;
      const paid = full > 0 ? this.upkeep / full : 1;
      // Upkeep only holds an unbuilt piece; building it takes an operation.
      const satisfied = this.built
        ? paid
        : Math.min(paid, this._state.condition);
      const delta = satisfied - this._state.condition;
      const efficiency =
        delta < 0
          ? this.config.Infrastructure.neglectEfficiency
          : this.config.Infrastructure.repairEfficiency;
      const condition = Math.min(
        1,
        Math.max(0, this._state.condition + efficiency * delta),
      );
      this._state = { ...this._state, condition };
    }
  }
}
