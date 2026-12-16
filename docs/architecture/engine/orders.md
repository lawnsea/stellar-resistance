# Orders

An order tells a [cell](../../design/entities/cell.md) to act. Orders are the one way players and AI start actions: they call `giveOrder`, never methods such as `cell.build()`, which are how the engine carries orders out. That gives later features one place to delay, intercept, or refuse any action.

An order is given by a faction to one of its own cells. It waits in the [game](game.md)'s state, so it can be given while the game is paused, and is carried out at the start of the next [tick](tick.md), in the order given. The same starting state and orders always play out the same way.

The game reports on each order it carries out, and keeps the reports until the next call to `tick`. A call that advances several ticks keeps the reports from all of them. An order that the rules don't allow fails without changing anything, and its report says why. Giving an order checks only its form, and throws if the action or infrastructure type is unknown. It doesn't check whether the order can be carried out: that would use the true state of the world, which the faction giving the order may not know.

## API

Exported from `@stellar-resistance/engine`. The game's `giveOrder`, `orders`, and `orderReports` are described in [game](game.md).

### `OrderState`

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique identifier (`order-<n>`) |
| `from` | `string` | The id of the [faction](../../design/entities/faction.md) giving the order |
| `to` | `string` | The id of the cell that carries it out |
| `action` | `OrderAction` | What to do |

`OrderFields` is `OrderState` without `id`.

### `OrderAction`

| `type` | Other fields | What the cell does |
|---|---|---|
| `"build"` | `infrastructure: InfrastructureType` | Starts building new infrastructure of that type |
| `"continue-building"` | `infrastructureId: string` | Takes up building a partly built piece |
| `"repair"` | `infrastructureId: string` | Starts repairing a damaged piece |
| `"pause"` | `operationId: string` | Pauses one of its operations |
| `"resume"` | `operationId: string` | Resumes one of its operations |

### `OrderReport`

Every report has the `order` and a `status`. If the status is `"carried-out"`, `operationId` is the [operation](../../design/entities/operation.md) that was started, paused, or resumed. If it's `"failed"`, `message` explains why in words, and `reason` is an `OrderFailure`:

| `reason` | Meaning |
|---|---|
| `"no-recipient"` | There is no cell with that id |
| `"wrong-faction"` | The cell belongs to a faction other than the one giving the order |
| `"not-in-region"` | The cell isn't in the region |
| `"no-presence"` | The cell's faction has no pops in the region |
| `"not-allowed"` | The faction can't work on that type of infrastructure |
| `"unaffordable"` | The cell's stockpile doesn't cover the initial cost |
| `"no-infrastructure"` | The region has no infrastructure with that id |
| `"not-controlled"` | The cell's faction doesn't control the infrastructure |
| `"already-worked-on"` | An operation is already building or repairing it |
| `"already-built"` | It was ordered to be built, but it's already built |
| `"not-built"` | It was ordered to be repaired, but it isn't built |
| `"intact"` | It was ordered to be repaired, but it isn't damaged |
| `"no-operation"` | The cell has no operation with that id |

### Adding an action

1. Add it to `OrderAction`, `actionTypes`, and `act` in `packages/engine/src/order.ts`, which calls the cell method that carries it out.
2. In that method, throw an `OrderError` with a reason for anything the rules don't allow, before changing any state. Any other error is treated as a bug: it isn't turned into a report, and the tick throws an error naming the order, with the original as its `cause`. That order is dropped, and the ones after it stay waiting.
