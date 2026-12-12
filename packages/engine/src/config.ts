import { type CellConfig, defaultCellConfig } from "./cell-config";
import {
  defaultGenerationConfig,
  type GenerationConfig,
} from "./generation-config";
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
  readonly Generation: GenerationConfig;
}

export const defaultConfig: EngineConfig = {
  Pop: defaultPopConfig,
  Region: defaultRegionConfig,
  Cell: defaultCellConfig,
  Infrastructure: defaultInfrastructureConfig,
  Generation: defaultGenerationConfig,
};

export type ConfigOverrides = {
  readonly [N in keyof EngineConfig]?: Partial<EngineConfig[N]>;
};

// Drops settings set to undefined, so they keep the base's value as a
// missing one would.
function defined<T extends object>(overrides: Partial<T> = {}): Partial<T> {
  return Object.fromEntries(
    Object.entries(overrides).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}

// Merges one level deep: a namespace's settings override the base's one by
// one, and a setting that's a record replaces the base's whole.
export function createConfig(
  overrides: ConfigOverrides = {},
  base: EngineConfig = defaultConfig,
): EngineConfig {
  return {
    Pop: { ...base.Pop, ...defined(overrides.Pop) },
    Region: { ...base.Region, ...defined(overrides.Region) },
    Cell: { ...base.Cell, ...defined(overrides.Cell) },
    Infrastructure: {
      ...base.Infrastructure,
      ...defined(overrides.Infrastructure),
    },
    Generation: { ...base.Generation, ...defined(overrides.Generation) },
  };
}
