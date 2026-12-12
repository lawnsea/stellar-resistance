# Region

Regions are part of a planet and contain zero or more pops, held in the region's [cells](cell.md); a region with no pops is unpopulated. Regions don't have a name. Each has a type, which is rural or urban for now.

A region's pops produce resources in units of production, where one unit meets one person's consumption requirement for a tick. Each tick, each [cell](cell.md) in the region receives its income from the previous tick, feeds its pops from it, and pays its faction's [infrastructure](infrastructure.md) upkeep (see the [tick phases](../../architecture/engine/tick.md)). At the end of the tick, the pops produce for the next one: each produces its working size (its size less any staff drawn from it) × the production rate × its new actual standard of living, capped at 1.0, so underfed pops produce less. A region never produces more than its production cap, which represents its carrying capacity, however many pops work it; production infrastructure then multiplies what's produced. Finally, extraction infrastructure moves a share of the production to its faction's cells as income, and the regional cell's income is the rest.

## API

Exported from `@stellar-resistance/engine`.

### `RegionState`

A region's plain data.

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique identifier |
| `type` | `RegionType` | The kind of region |
| `productionCap` | `number` | Carrying capacity: the most units of production the region produces per tick; positive |
| `production` | `number` | Units produced last tick, before extraction; at least 0.0 |
| `regionalCell` | `CellState` | The region's [regional cell](cell.md), which belongs to its planet's planetary faction and holds every pop not in another cell |
| `cells` | `readonly CellState[]` | The region's other [cells](cell.md), such as resistance cells |
| `infrastructure` | `readonly InfrastructureState[]` | The region's [infrastructure](infrastructure.md), built or under construction |
| `nextInfrastructureNumber` | `number` | The number in the id of the next infrastructure built here (`<region>-infra-<n>`); ids already in use are skipped |

### `RegionType`

`"rural" | "urban"`

### `createRegion(fields: RegionFields, config?: EngineConfig): RegionState`

Creates a region's data. `RegionFields` takes `id`, `type`, `productionCap`, and optionally `production`, `pops`, `cells`, `infrastructure`, and `nextInfrastructureNumber` (default 1): the given pops go into a new regional cell (id `<region>-cell`), and the given cells are kept. When `production` is omitted, it's computed as if the region had already ticked: min(`productionCap`, Σ (working pop size × [`Region.productionRate`](../../architecture/engine/engine-config.md#region) × min(1, `actualStandardOfLiving`))) × the production infrastructure multiple. Each cell's `income` is then set from `production` by extraction, as at the end of a tick. Throws if `productionCap` isn't a positive, finite number, or if `production` is below 0.0. `config` defaults to [`defaultConfig`](../../architecture/engine/engine-config.md).

### `class Region`

Implements [`Stateful<RegionState>` and `Tickable`](../../architecture/engine/game.md). Constructed with `new Region(state, config?)`. Getters: `id`, `type`, `productionCap`, `production`, `regionalCell` and `cells` (its [`Cell`](cell.md) instances, each referring back to the region), `infrastructure` (its [`Infrastructure`](infrastructure.md) instances), and `pops`, all its cells' [`Pop`](pop.md) instances. A cell whose `region` doesn't name the region holding it is an error. `continueBuilding(cell, infrastructureId)` takes up building one of its partly built pieces for one of its cells, and `repair(cell, infrastructureId)` starts repairing one of its damaged pieces (see [`Cell.continueBuilding` and `Cell.repair`](cell.md)). `build(cell, type)` starts a build operation for one of its cells and returns it (see [`Cell.build`](cell.md)). `tick(n = 1)` advances the region n ticks, running the [tick phases](../../architecture/engine/tick.md) in order each tick.

## Economy API

### `RegionEconomy`

Amounts are in units of production.

| Field | Type | Description |
|---|---|---|
| `production` | `number` | The region's `production`: what it produced last tick |
| `consumption` | `number` | Total pop size |
| `surplus` | `number` | `production` − `consumption`; negative for a deficit |

### `computeRegionEconomy(region: RegionState): RegionEconomy`

Computes a region's economy on demand: last tick's production against what its pops need this tick.

### `regionPops(region: RegionState): PopState[]`

All the pops in a region's data, across its regional cell and other cells.
