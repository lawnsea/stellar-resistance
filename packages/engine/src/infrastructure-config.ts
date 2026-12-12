import type { InfrastructureType } from "./infrastructure";
import type { OperationCosts } from "./operation";

export interface InfrastructureConfig {
  readonly upkeep: Readonly<Record<InfrastructureType, number>>;
  readonly staff: Readonly<Record<InfrastructureType, number>>;
  readonly impact: Readonly<Record<InfrastructureType, number>>;
  readonly build: Readonly<Record<InfrastructureType, OperationCosts>>;
  readonly repair: Readonly<Record<InfrastructureType, OperationCosts>>;
  readonly neglectEfficiency: number;
  readonly repairEfficiency: number;
  readonly destructionThreshold: number;
}

export const defaultInfrastructureConfig: InfrastructureConfig = {
  upkeep: { production: 100, extraction: 100 },
  staff: { production: 100, extraction: 100 },
  impact: { production: 0.25, extraction: 0.1 },
  build: {
    production: { initialCost: 500, duration: 10, perTickCost: 50 },
    extraction: { initialCost: 500, duration: 10, perTickCost: 50 },
  },
  repair: {
    production: { initialCost: 200, duration: 5, perTickCost: 50 },
    extraction: { initialCost: 200, duration: 5, perTickCost: 50 },
  },
  neglectEfficiency: 0.1,
  repairEfficiency: 0.05,
  destructionThreshold: 0.05,
};
