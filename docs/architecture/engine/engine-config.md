# Engine config

`EngineConfig` holds the global values that shape the simulation: limits on entities and the rates that drive the economy. Engine functions that depend on these values take an optional `config` argument, which defaults to `defaultConfig`. The values will be tuned as the game develops.

Settings are grouped into namespaces, one per module that uses them, such as `config.Infrastructure.destructionThreshold`. Each module owns its namespace: its settings and their defaults are defined next to it, not here.

## Namespaces

### `Pop`

Settings for [pops](../../design/entities/pop.md), in `packages/engine/src/pop-config.ts`.

| Setting | Type | Default | Description |
|---|---|---|---|
| `maxSize` | `number` | `5000` | The largest allowed [pop](../../design/entities/pop.md) size |
| `expectationAdjustmentRate` | `number` | `0.1` | In (0.0, 1.0]; how far a [pop](../../design/entities/pop.md)'s expected standard of living moves toward its actual standard of living each tick |
| `baseBirthRate` | `number` | `0.01` | Births per person per tick at a standard of living of 1.0; see [`birthRate`](../../design/entities/pop.md) (default: equal to the base death rate, so pops are stable at 1.0) |
| `baseDeathRate` | `number` | `0.01` | Deaths per person per tick at a standard of living of 1.0; see [`deathRate`](../../design/entities/pop.md) |
| `prosperityResponse` | `number` | `1.4` | How strongly births rise and deaths fall above a standard of living of 1.0; the birth rate at 2.0 is the base × (1 + this) (default: about +0.19% net growth per tick at the default production rate's 1.05) |
| `prosperityCurvature` | `number` | `1` | How front-loaded the prosperity response is: higher values put more of it just above 1.0 (default: makes the prosperity curve logarithmic in the standard of living) |
| `deprivationResponse` | `number` | `4` | How strongly deaths rise below 1.0; the death rate at 0.0 is the base × (1 + this) (default: a starving pop loses 5% per tick) |
| `deprivationCurvature` | `number` | `4` | How front-loaded the deprivation response is: higher values put more of it just below 1.0 |

### `Region`

Settings for [regions](../../design/entities/region.md), in `packages/engine/src/region-config.ts`.

| Setting | Type | Default | Description |
|---|---|---|---|
| `productionRate` | `number` | `1.05` | Units of production per person per tick for a fully provided-for pop; see [regions](../../design/entities/region.md) (default: a little above 1.0, so fully provided-for pops produce a small surplus). [Generating planets](generation.md) requires it to be from 1 to 10 |

### `Cell`

Settings for [cells](../../design/entities/cell.md), in `packages/engine/src/cell-config.ts`.

| Setting | Type | Default | Description |
|---|---|---|---|
| `savingsRate` | `number` | `0` | The fraction of what each [cell](../../design/entities/cell.md) has left after its pops' reserve and upkeep that it saves in its stockpile (default: cells don't save, so they can't start operations, unless the config sets a rate) |

### `Infrastructure`

Settings for [infrastructure](../../design/entities/infrastructure.md), in `packages/engine/src/infrastructure-config.ts`.

| Setting | Type | Default | Description |
|---|---|---|---|
| `upkeep` | `Record<InfrastructureType, number>` | `{ production: 100, extraction: 100 }` | Each type of [infrastructure](../../design/entities/infrastructure.md)'s full upkeep: units of production per tick it needs to stay at condition 1.0; a piece's requirement is this × its condition |
| `staff` | `Record<InfrastructureType, number>` | `{ production: 100, extraction: 100 }` | People each type of infrastructure needs to work at full impact |
| `impact` | `Record<InfrastructureType, number>` | `{ production: 0.25, extraction: 0.1 }` | Each type's impact when fully staffed and intact: for production, the amount it adds to the production multiple; for extraction, the fraction of production it extracts |
| `build` | `Record<InfrastructureType, OperationCosts>` | `{ initialCost: 500, duration: 10, perTickCost: 50 }` for each type | The initial cost, duration (ticks of fully paid work from condition 0.0 to 1.0), and per-tick cost of the [operation](../../design/entities/operation.md) that builds each type of infrastructure |
| `repair` | `Record<InfrastructureType, OperationCosts>` | `{ initialCost: 200, duration: 5, perTickCost: 50 }` for each type | The initial cost, duration (ticks of fully paid work from condition 0.0 to 1.0), and per-tick cost of the [operation](../../design/entities/operation.md) that repairs each type of infrastructure; starting a repair costs the initial cost × (1 − condition) (default: a full repair costs 450 over 5 ticks, against 1,000 over 10 to build) |
| `neglectEfficiency` | `number` | `0.1` | The fraction of the gap between an [infrastructure](../../design/entities/infrastructure.md)'s condition and the share of its full upkeep it received that it loses per tick, when the share is lower |
| `repairEfficiency` | `number` | `0.05` | The fraction of that gap it regains per tick, when the share is higher; smaller than `neglectEfficiency` |
| `destructionThreshold` | `number` | `0.05` | Infrastructure whose condition falls below this is destroyed (default: unpaid infrastructure at full condition is destroyed after about 29 ticks) |

### `Generation`

Settings for [planet generation](generation.md), in `packages/engine/src/generation-config.ts`. A `Range` is `{ min, max }`, inclusive.

| Setting | Type | Default | Description |
|---|---|---|---|
| `regionsPerPlanet` | `Range` | `{ min: 5, max: 10 }` | How many regions each planet has; at most 100 |
| `urbanShare` | `number` | `0.4` | The chance that a region is urban rather than rural |
| `productionCap` | `Record<RegionType, Range>` | `{ urban: { min: 5000, max: 15000 }, rural: { min: 500, max: 2000 } }` | Each type of region's production cap; at most 1,000,000 |
| `populationShare` | `Range` | `{ min: 0.6, max: 1.1 }` | A region's population as a share of the people its production cap employs (the cap ÷ [`Region.productionRate`](#region)); at most 2 |
| `expectedStandardOfLiving` | `Range` | `{ min: 1, max: 1.3 }` | Each pop's expected standard of living; its actual standard of living starts at 1.0 |

## Adding a namespace

1. In `packages/engine/src/<module>-config.ts`, export the namespace's interface (`<Module>Config`) and its defaults (`default<Module>Config`). The file imports no values from the engine, so `config.ts` can import it without an import cycle.
2. In `config.ts`, add the namespace to `EngineConfig`, `defaultConfig`, and `createConfig`.
3. Export the interface and defaults from `index.ts`, and describe the namespace here.

To add a setting to an existing namespace, add it to the module's interface and defaults only.

## API

Exported from `@stellar-resistance/engine`.

### `EngineConfig`

`{ Pop: PopConfig, Region: RegionConfig, Cell: CellConfig, Infrastructure: InfrastructureConfig, Generation: GenerationConfig }`, the namespaces above.

### `defaultConfig: EngineConfig`

Every namespace's defaults: `defaultPopConfig`, `defaultRegionConfig`, `defaultCellConfig`, `defaultInfrastructureConfig`, and `defaultGenerationConfig`, each also exported.

### `createConfig(overrides?: ConfigOverrides, base?: EngineConfig): EngineConfig`

Creates a config from `base` (default `defaultConfig`) with the given settings overridden. `ConfigOverrides` takes each namespace optionally, each with any of its settings: `createConfig({ Region: { productionRate: 1 } })` keeps every other setting. A setting given as `undefined` keeps the base's value. The merge is one level deep, so a setting that's a record per type, such as `Infrastructure.upkeep`, is replaced whole.
