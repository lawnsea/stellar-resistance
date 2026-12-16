# Game loop

This is the design for the MVP, which is played on a single planet. Most of it isn't built yet; the [entities](entities/README.md) and the [tick](../architecture/engine/tick.md) describe what is. Each system named here gets its own design before it's built, which settles the details this page leaves open.

## Playing the game

You are one person: the agent who leads a resistance faction. You are always in some region of the planet, and you know only what you've seen or been told. The clock runs until you pause it, and you repeat a loop:

1. **Read** the intel that has reached you.
2. **Decide** what's true and whom to trust.
3. **Order** your agents and cells to act, or act yourself.
4. **Wait** for reports, which may be late, wrong, or missing.

Acting yourself removes the doubt about whether someone else will do it, but puts you at risk. What your agent does can be observed like anything else, and they can be captured or killed like any other agent.

## The start

Three factions are on the planet when the game begins:

| Faction | Starts with |
|---|---|
| **The player's faction** | One cell, whose only member is the player's agent. It has no pops |
| **The Imperium** | Cells and infrastructure sufficient to exert full control over the planet. It has unanimous control of every region |
| **The planetary government** | The [planetary faction](entities/faction.md), which owns every region's regional cell and so holds the planet's people. It obeys the Imperium out of fear |

The Imperium and the planetary government are separate factions. The government is ruled by fear rather than conviction, so its obedience can be broken.

The player's first task is to recruit: a cell with no pops has no income, and while it's alone, losing the player's agent loses the game.

## Winning and losing

You **win** when no region is controlled by the Imperium. It doesn't matter who controls them instead, so turning the planetary government against the Imperium can win regions as surely as controlling them yourself.

If your agent is captured or killed, you continue as a **successor**: another agent of your faction, whom you play from then on. What only the old leader knew is lost, and so are the feelings others had about them personally. A captured leader remains in the world, where they can be rescued, or made to talk.

You **lose** when your agent is captured or killed and your faction has no other agent to take over.

## How the systems connect

Each system feeds the next:

- **Events** happen: an operation finishes, an agent moves, people go hungry.
- **Intel** about them reaches pops, agents, and factions, by observation or communication. Some of it is false.
- **Attitudes** change with the intel an entity receives, not with what really happened.
- **Control** of a region goes to the faction its pops obey, through loyalty or fear, and control of the planet follows from its regions.
- **Capabilities** follow from control: what a faction can extract, see, and do, and how it can restrict movement. What it does with them causes new events.

Two systems limit this cycle. Upkeep limits how much a faction can sustain, and communication sets how late its knowledge and orders are.

Every entity other than the player's agent acts on its own goals, through the same orders and with the same limits on what it knows.

## Tick order

Movement and planetary control span regions, so regions have to advance in step: each phase runs for every region on the planet before the next phase starts.

| # | Phase | What happens |
|---|---|---|
| 1 | Arrivals | Agents, pops, resources, and messages that have finished travelling arrive |
| 2 | Economy | Distribution, pop ticks, splitting and removal, and infrastructure |
| 3 | Operations | Operations advance and finish, causing events |
| 4 | Production | Production and extraction |
| 5 | Observation | Events are observed and become intel |
| 6 | Attitudes | Attitudes change with new intel, and some decay |
| 7 | Control | Control of each region, then of the planet, is recalculated. Winning is checked here |
| 8 | Decisions | Entities act on what they now know. Their orders, and the player's, take effect next tick |

Phases 2 to 4 are today's [region phases](../architecture/engine/tick.md), in the same order. Earlier phases use the control and attitudes calculated the tick before. Because every entity decides from the same moment, none gains from being processed first.

## Left to later designs

- How the government's obedience to the Imperium counts toward control of a region whose pops are in the government's cells (control)
- Whether an agent alone gives its faction a presence in a region, which today takes pops (agents)
- Where the first recruits' upkeep and costs come from, given a cell with no income (agent-run operations, upkeep)
- How a successor is chosen, and what a captured leader gives away (agents)
