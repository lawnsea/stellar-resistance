# Operation

An operation is work a [cell](cell.md) is doing. It has an initial cost, paid from the cell's stockpile when it starts; a per-tick cost; and a duration in ticks. Each tick, the cell pays its operations' per-tick costs from its stockpile, every cost cut by the same share when the stockpile is short, and each operation does the share of a tick's work paid. On an operation's last tick, it's charged only the share of its per-tick cost that finishing takes. An operation that can't work on its target, because the target can't be found or it's a repair of an unbuilt piece, is dropped without being charged. Progress lives on what the operation acts on, so stopping an operation keeps what it's done.

Repairing built [infrastructure](infrastructure.md) is an operation too, and works the same way on a damaged piece: each fully paid tick restores 1 ÷ the duration of its condition, and the operation finishes when the piece is intact, at 1.0. Its costs come from its type's [`Infrastructure.repair`](../../architecture/engine/engine-config.md#infrastructure), and starting it costs the initial cost × (1 − condition) (see [`Cell.repair`](cell.md)). It's much faster than repairing by paying extra upkeep, which recovers [`Infrastructure.repairEfficiency`](../../architecture/engine/engine-config.md#infrastructure) of the remaining damage each tick.

A cell can pause an operation to divert its stockpile elsewhere. A paused operation costs nothing and does no work until it's resumed, but it still holds its target: a paused build's infrastructure is still paid upkeep, isn't destroyed for having no operation, and no other operation can start on it. It's still cancelled if its faction loses its presence.

Building [infrastructure](infrastructure.md) is an operation: the infrastructure exists, unbuilt at condition 0.0, from the start, and each fully paid tick raises its condition by 1 ÷ the duration. The operation finishes when the infrastructure is built, at condition 1.0; if the infrastructure decays while it's being built, that takes longer. Its costs and duration come from its type's [`Infrastructure.build`](../../architecture/engine/engine-config.md#infrastructure). If the building faction loses its presence in the region, the operation is cancelled and the unbuilt infrastructure reverts to the planetary faction at its current condition. A cell whose faction controls a partly built piece that no operation is building can take it up with a new build operation (see [`Cell.continueBuilding`](cell.md)), paying the share of the initial cost that the work left takes: initial cost × (1 − condition).

## API

Exported from `@stellar-resistance/engine`.

### `OperationState`

An operation's plain data.

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique identifier (`<cell>-op-<n>`) |
| `type` | `OperationType` | The kind of operation |
| `target` | `string` | The id of what it acts on; for a build operation, the infrastructure it builds |
| `initialCost` | `number` | Units of production paid when it starts; at least 0.0 |
| `duration` | `number` | Ticks of fully paid work it takes; positive |
| `perTickCost` | `number` | Units of production it's paid per tick when available; at least 0.0 |
| `paused` | `boolean` | Whether it's paused: paid nothing and doing no work, while holding its target |

### `OperationType`

`"build" | "repair"`

### `OperationCosts`

`{ initialCost, duration, perTickCost }`, as in `OperationState`.

### `createOperation(fields: OperationFields): OperationState`

Creates an operation's data. `OperationFields` is `OperationState` with `paused` optional; it defaults to false. Throws if a cost is below 0.0 or `duration` isn't positive.

### `class Operation`

Implements [`Stateful<OperationState>` and `Tickable`](../../architecture/engine/game.md). Constructed with `new Operation(state, cell?)`. Getters: `id`, `type`, `target`, `cell` (the [`Cell`](cell.md) running it), `targetInfrastructure` (the [`Infrastructure`](infrastructure.md) it builds, found in its cell's region), `initialCost`, `duration`, `perTickCost`, `paused`, `workable` (whether it can work on its target: it's found, and built for a repair), `tickCost` (what it needs this tick: its per-tick cost, only what finishing takes on its last tick, or nothing while paused), and `done` (whether its target is built). `pause()` and `resume()` pause and resume it. `receive(payment)` gives it a payment for one tick; `tick(n = 1)` raises its target's condition by the payment ÷ its per-tick cost ÷ its duration, and further ticks without a new payment, or while it's paused, do no work.
