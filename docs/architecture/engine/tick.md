# Tick

A tick advances the simulation one step. Ticks proceed down the hierarchy: the [game](game.md) ticks each planet once, and each planet ticks each of its regions once, so every tick's effects are applied in order across the whole game. Each region runs the phases below in order, and its pops tick during phase 2.

Production is made at the end of one tick and consumed during the next: each tick, cells feed their pops from the income they received the tick before, then the pops produce for the tick after.

At the start of a tick, before any planet ticks, the game carries out the [orders](orders.md) given since the last one, so an operation started by an order does its first work in the same tick.

## Region phases

| # | Phase | Reads | Writes |
|---|---|---|---|
| 1 | Distribution | Each cell's income from the previous tick; each cell's pop sizes; each faction's infrastructure's upkeep budgets and requirements | Each [cell](../../design/entities/cell.md) reserves enough of its income for its pops to have a standard of living of 1.0; each faction's cells pool the rest to pay its [infrastructure](../../design/entities/infrastructure.md)'s upkeep budgets (an unbuilt piece's no more than its requirement, and nothing if no operation is building it or if it's the planetary faction's extraction), every budget cut by the same share if there isn't enough. The remainder returns to each cell in proportion to what it put in; each cell saves `Cell.savingsRate` of its return in its stockpile, and its pops receive its reserve plus the rest of its return, divided by size |
| 2 | Pop ticks | Each pop's share, size, and expected standard of living | Each [pop](../../design/entities/pop.md)'s actual standard of living (share ÷ size), then its size (births and deaths at the rates for that standard of living), then its expected standard of living (moved toward the new actual) |
| 3 | Splitting and removal | Pop sizes after births and deaths | In each [cell](../../design/entities/cell.md), pops over the maximum split into two halves that stay in the cell; pops below 1 are removed |
| 4 | Infrastructure | Each cell's faction and whether it has pops, after phase 3; each piece of infrastructure's controller, upkeep, and condition | Infrastructure whose controller has no cell with pops in the region passes to the planetary faction, cancelling any operation building it; then each piece has its condition moved toward the share of its full upkeep it received by a fraction of the gap (an unbuilt piece's never rises), and built pieces below the destruction threshold, and unbuilt ones no operation is building, are destroyed and removed (see [infrastructure](../../design/entities/infrastructure.md)) |
| 5 | Operations | Each cell's stockpile; its [operations](../../design/entities/operation.md)' per-tick costs and durations; their targets' condition after phase 4 | Each cell drops operations that can't work on their target (it's gone, or it's an unbuilt piece being repaired) and pays the rest their per-tick costs from its stockpile (on an operation's last tick, only what finishing takes; every cost cut by the same share if it's short), and each build or repair operation raises its infrastructure's condition by the share paid ÷ its duration, building it or making it intact at 1.0. Upkeep is settled first, so a piece is held at the condition it had when upkeep was paid. Finished operations are removed |
| 6 | Production | Pop sizes and actual standards of living after phases 2 and 3; infrastructure after phases 4 and 5; the production cap | Staff are drawn from each faction's pops for its built infrastructure; working pops produce, capped at the production cap, then multiplied by production infrastructure (see [region economy](../../design/entities/region.md)) |
| 7 | Extraction | The production from phase 6; extraction infrastructure and its staffing | Each cell's income for the next tick: extraction infrastructure's share goes to its faction's cells by size, and the regional cell gets the rest |

A newly created region has no previous tick, so its starting production is computed from its pops as if it had already ticked.
