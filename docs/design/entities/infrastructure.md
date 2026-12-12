# Infrastructure

Infrastructure is built in a region and controlled by a faction. Each piece has a type, which is production or extraction for now. A faction keeps control only while it has a presence in the region, meaning a cell there with at least one pop; when it loses its presence, control reverts to the region's planetary faction.

A piece's condition runs from 0.0 to 1.0. It's the one measure of how much of the piece there is: while the piece is being built it's how complete the piece is, and once it's built, what it's lost is damage.

Infrastructure needs upkeep, in units of production per tick. Each type has a full upkeep, and a piece's upkeep requirement is its full upkeep × its condition: what it takes to hold its condition steady. Each piece has an upkeep budget, which defaults to its type's full upkeep. Each tick, the controlling faction's [cells](cell.md) in the region pay the budgets from their income, after reserving enough for their pops' needs. Each tick, a piece's condition moves toward the share of its full upkeep it received (upkeep ÷ full upkeep, which can exceed 1.0): down by [`Infrastructure.neglectEfficiency`](../../architecture/engine/engine-config.md#infrastructure) × the gap when the share is lower, and up by [`Infrastructure.repairEfficiency`](../../architecture/engine/engine-config.md#infrastructure) × the gap when it's higher, never above 1.0. So paying a piece its requirement holds it, paying part of it slows its decline, paying more than it repairs it, and a piece paid half its full upkeep tick after tick settles near 0.5. Below [`Infrastructure.destructionThreshold`](../../architecture/engine/engine-config.md#infrastructure) it's destroyed and removed.

Infrastructure also needs staff, a number of people set per type. Staff come from the pops in the controlling faction's cells in the region, drawn in proportion to size; if the faction has fewer people than all its infrastructure needs, every piece is staffed at the same share. Staff still consume but don't produce. Each piece's impact is scaled by the share staffed × its condition:

- **Production** infrastructure adds its [impact](../../architecture/engine/engine-config.md) to a multiple of the region's production: after the production cap is applied, production is multiplied by 1 plus the sum of every production piece's scaled impact.
- **Extraction** infrastructure takes its scaled impact as a fraction of the region's production for its faction's cells. A faction's pieces add together; if all factions' fractions add up to more than 1.0, the production is shared in proportion. The planetary faction doesn't build extraction infrastructure, so extraction it controls draws no staff, extracts nothing, and isn't paid upkeep, so it decays until it's destroyed; the regional cell receives everything that isn't extracted.

## Construction

A [cell](cell.md) builds infrastructure in its region with a build [operation](operation.md), and its faction controls the new piece. A cell can only build where its faction has pops, and the planetary faction's cells can't build extraction infrastructure. The piece exists from the start, unbuilt at condition 0.0, and the operation raises its condition; at 1.0 it's built and the operation finishes. Until then it draws no staff and has no impact, but it needs upkeep like a built piece, scaled by its condition, so a stalled build decays unless its upkeep is paid. Upkeep only holds an unbuilt piece: it's never paid more than its requirement, and paying more doesn't raise its condition. An unbuilt piece that no operation is building isn't paid upkeep, so it decays, and it's destroyed when its condition falls below the destruction threshold. Control of an unbuilt piece reverts to the planetary faction like control of built infrastructure, which cancels its operation and leaves it unbuilt at its current condition, to decay unless a planetary-faction cell takes it up. A cell can take up any partly built piece its faction controls that no operation is building (see [operations](operation.md)). A paused build operation still counts as building its piece.

## Repair

A damaged piece repairs slowly when it's paid more upkeep than its requirement. A [cell](cell.md) whose faction controls it can repair it faster with a repair [operation](operation.md), which restores its condition by 1 ÷ the duration each fully paid tick until it's intact. Only one operation at a time can work on a piece, whether building or repairing it.

## API

Exported from `@stellar-resistance/engine`.

### `InfrastructureState`

A piece of infrastructure's plain data.

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique identifier |
| `type` | `InfrastructureType` | The kind of infrastructure |
| `controller` | `string` | The id of the [faction](faction.md) that controls it |
| `condition` | `number` | In [0.0, 1.0]; 1.0 is intact or, while unbuilt, complete |
| `upkeepBudget` | `number` | Units of production it's paid per tick when available; at least 0.0 |
| `built` | `boolean` | Whether it's finished; false while its build operation runs |

### `InfrastructureType`

`"production" | "extraction"`

### `createInfrastructure(fields: InfrastructureFields, config?: EngineConfig): InfrastructureState`

Creates a piece of infrastructure's data. `InfrastructureFields` is `InfrastructureState` with `condition`, `upkeepBudget`, and `built` optional; they default to 1.0 (0.0 when `built` is false), the type's [`Infrastructure.upkeep`](../../architecture/engine/engine-config.md#infrastructure), and true. Throws if `condition` isn't in (0.0, 1.0] for a built piece or [0.0, 1.0) for an unbuilt one, or if `upkeepBudget` is below 0.0.

### `class Infrastructure`

Implements [`Stateful<InfrastructureState>` and `Tickable`](../../architecture/engine/game.md). Constructed with `new Infrastructure(state, config?)`. Getters: `id`, `type`, `controllerId`, `condition`, `upkeepBudget`, `fullUpkeep` (its type's upkeep), `upkeepRequirement` (its full upkeep × its condition), `staffRequirement` (its type's staff), `built`, and `destroyed` (built and below the destruction threshold). `receive(upkeep)` offers it upkeep, which it keeps until offered more; `tick(n = 1)` damages or repairs it by that upkeep, never raising an unbuilt piece's condition. `construct(amount)` raises an unbuilt piece's condition by `amount` and builds it at 1.0; `restore(amount)` raises a built piece's condition by `amount`, up to 1.0. Its [region](region.md) holds it, reverts its control, and removes destroyed pieces.
