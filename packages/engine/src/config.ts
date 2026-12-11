import { type CellConfig, defaultCellConfig } from "./cell-config";
import {
  defaultInfrastructureConfig,
  type InfrastructureConfig,
} from "./infrastructure-config";
import { defaultPopConfig, type PopConfig } from "./pop-config";
import { defaultRegionConfig, type RegionConfig } from "./region-config";

// Each module owns its namespace's settings and defaults, in its
// `<module>-config.ts`; they live apart from the module so this file can
// import them without an import cycle.
export interface EngineConfig {
  readonly Pop: PopConfig;
  readonly Region: RegionConfig;
  readonly Cell: CellConfig;
  readonly Infrastructure: InfrastructureConfig;
}

export const defaultConfig: EngineConfig = {
  Pop: defaultPopConfig,
  Region: defaultRegionConfig,
  Cell: defaultCellConfig,
  Infrastructure: defaultInfrastructureConfig,
};

export type ConfigOverrides = {
  readonly [N in keyof EngineConfig]?: Partial<EngineConfig[N]>;
};

// Merges one level deep: a namespace's settings override the base's one by
// one, and a setting that's a record replaces the base's whole.
export function createConfig(
  overrides: ConfigOverrides = {},
  base: EngineConfig = defaultConfig,
): EngineConfig {
  return {
    Pop: { ...base.Pop, ...overrides.Pop },
    Region: { ...base.Region, ...overrides.Region },
    Cell: { ...base.Cell, ...overrides.Cell },
    Infrastructure: { ...base.Infrastructure, ...overrides.Infrastructure },
  };
}
