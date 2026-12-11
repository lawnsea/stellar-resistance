# Operation

An operation is work a [cell](cell.md) is doing. It has an initial cost, paid from the cell's stockpile when it starts; a per-tick cost; and a duration in ticks. Each tick, the cell pays its operations' per-tick costs from its stockpile, every cost cut by the same share when the stockpile is short, and each operation does the share of a tick's work paid. On an operation's last tick, it's charged only the share of its per-tick cost that finishing takes. An operation whose target can't be found is dropped without being charged. Progress lives on what the operation acts on, so stopping an operation keeps what it's done.

Building [infrastructure](infrastructure.md) is an operation: the infrastructure exists, unbuilt at condition 0.0, from the start, and each fully paid tick raises its condition by 1 ÷ the duration. The operation finishes when the infrastructure is built, at condition 1.0; if the infrastructure decays while it's being built, that takes longer. Its costs and duration come from its type's [`Infrastructure.build`](../../architecture/engine/engine-config.md#infrastructure). If the building faction loses its presence in the region, the operation is cancelled and the unbuilt infrastructure reverts to the planetary faction at its current condition.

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

### `OperationType`

`"build"`

### `OperationCosts`

`{ initialCost, duration, perTickCost }`, as in `OperationState`.

### `createOperation(fields: OperationState): OperationState`

Creates an operation's data. Throws if a cost is below 0.0 or `duration` isn't positive.

### `class Operation`

Implements [`Stateful<OperationState>` and `Tickable`](../../architecture/engine/game.md). Constructed with `new Operation(state, cell?)`. Getters: `id`, `type`, `target`, `cell` (the [`Cell`](cell.md) running it), `targetInfrastructure` (the [`Infrastructure`](infrastructure.md) it builds, found in its cell's region), `initialCost`, `duration`, `perTickCost`, `tickCost` (what it needs this tick: its per-tick cost, or on its last tick only what finishing takes), and `done` (whether its target is built). `receive(payment)` gives it a payment for one tick; `tick(n = 1)` raises its target's condition by the payment ÷ its per-tick cost ÷ its duration, and further ticks without a new payment do no work.
