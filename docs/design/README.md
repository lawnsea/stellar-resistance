Stellar Resistance is a grand strategy game about insurgency. You play as the leader of a resistance network fighting to overthrow an oppressive interstellar empire. By recruiting, spreading to new worlds, and allying with or absorbing other resistance groups, you must grow your network from a single cell into a movement strong enough to defeat the empire.

Be careful who you trust along the way, however. Your oppressors have eyes and ears everywhere and work tirelessly to find and snuff out all resistance. They control the public flow of information and smother rumors of dissent in mountains of propaganda and misinformation.

# High-level design

## Design pillars

### Resistance is necessary and possible

This game is an anti-fascist work inspired by Tony Gilroy's *Andor*. "Authority is brittle" and oppression is ultimately incapable of suppressing the "pure idea" of freedom ([*Andor* S1E12, "Rix Road"][andor-rix-road]).

### Information is imperfect and uncertain

No actor in the game has access to the true game state. Instead, each maintains its own perceived game state, which it updates as new information arrives. When doing so, the actor weights the new information based on how much it trusts the source. Even the apparent source of the information is uncertain: the new information might be misinformation crafted to appear to come from another source.

### First-person point of view

You control the leader of the network, not the network itself. You must delegate and accept the uncertainty and risk that trusting others entails.

### Emergent outcomes driven by the people

Outcomes arise from simulated populations' grievances, loyalties, and willingness to act, not from scripted events.

### Violence is effective but comes at a real cost

Violent resistance can radicalize supporters and is necessary to degrade the capability of the empire, but it also alienates potential allies and provokes repression.

## Game loop

See the [game loop](game-loop.md) for what playing the MVP is like, how it's won and lost, and how its systems fit together.

## Entities

See [entities](entities/README.md).

# Bibliography

- Baclagon, C. (2025). [Andor Through the Lens of Resistance and the Struggle for Power][cbaclagon-andor-thru-lens-of-resistance]. *Medium*.
- Clayton, G., et al. (2011). [The Method Makes the Manuscript: Key Texts in the Theoretical and Methodological Advancement of the Study of Civil War][clayton-et-al-key-texts-in-study-of-civil-war]. *Journal of Intervention and Statebuilding* 5(2).
- Devereaux, B. (2026). [Collections: Against the State – A Primer on Terrorism, Insurgency and Protest][acoup-insurgency]. *A Collection of Unmitigated Pedantry*.
- Gilroy, T. (Creator). (2022–2025). [*Andor*][gilroy-andor]. Disney+.
- Kalyvas, S. N., & Kocher, M. A. (2007). [How "Free" Is Free Riding in Civil Wars? Violence, Insurgency, and the Collective Action Problem][kalyvas-kocher-collective-action-problem]. *World Politics* 59(2).
- Kydd, A. H., & Walter, B. F. (2006). [The Strategies of Terrorism][kydd-walter-strategies-of-terrorism]. *International Security* 31(1).
- Paradox Interactive (2021). Stellaris Dev Diaries: [#194 Intel][stellaris-dev-diary-194]; [#196 Redacted][stellaris-dev-diary-196]; [#197 Operations and Assets][stellaris-dev-diary-197]; [#198 Provocations][stellaris-dev-diary-198].
- Pepinsky, T. (2017). [Everyday Authoritarianism is Boring and Tolerable][pepinsky-authoritarianism-is-boring-and-tolerable].
- Ricks, T. E. (2022). [*Waging a Good War: A Military History of the Civil Rights Movement, 1954–1968*][ricks-waging-a-good-war].
- Staniland, P. (2010). [*Explaining Cohesion, Fragmentation, and Control in Insurgent Groups*][staniland-cohesion-in-insurgents]. PhD thesis, MIT.
- Weinstein, J. M. (2007). [*Inside Rebellion: The Politics of Insurgent Violence*][weinstein-inside-rebellion].

[acoup-insurgency]: https://acoup.blog/2026/02/13/collections-against-the-state-a-primer-on-terrorism-insurgency-and-protest/
[andor-rix-road]: https://en.wikipedia.org/wiki/Rix_Road
[cbaclagon-andor-thru-lens-of-resistance]: https://medium.com/@cbaclagon/andor-through-the-lens-of-resistance-and-the-struggle-for-power-5ef5dd4adfde
[clayton-et-al-key-texts-in-study-of-civil-war]: https://kar.kent.ac.uk/37660/1/Clayton%20et%20al%20Review%20SB.pdf
[gilroy-andor]: https://en.wikipedia.org/wiki/Andor_(TV_series)
[kalyvas-kocher-collective-action-problem]: https://www.cambridge.org/core/services/aop-cambridge-core/content/view/EAAA891D5C9D591089EAA9705A6021D6/S0043887100020785a.pdf/how-free-is-free-riding-in-civil-wars-violence-insurgency-and-the-collective-action-problem.pdf
[kydd-walter-strategies-of-terrorism]: https://www.belfercenter.org/sites/default/files/pantheon_files/files/publication/is3101_pp049-080_kydd_walter.pdf
[pepinsky-authoritarianism-is-boring-and-tolerable]: https://tompepinsky.com/2017/01/06/everyday-authoritarianism-is-boring-and-tolerable/
[ricks-waging-a-good-war]: https://www.goodreads.com/en/book/show/59808602-waging-a-good-war
[staniland-cohesion-in-insurgents]: https://dspace.mit.edu/entities/publication/2222c13a-ca8b-4298-97ae-cd7453253847
[stellaris-dev-diary-194]: https://forum.paradoxplaza.com/forum/developer-diary/stellaris-dev-diary-194-intel.1445955/
[stellaris-dev-diary-196]: https://forum.paradoxplaza.com/forum/developer-diary/stellaris-dev-diary-196-redacted.1452177/
[stellaris-dev-diary-197]: https://forum.paradoxplaza.com/forum/developer-diary/stellaris-dev-diary-197-operations-and-assets.1453138/
[stellaris-dev-diary-198]: https://forum.paradoxplaza.com/forum/developer-diary/stellaris-dev-diary-198-provocations.1454011/
[weinstein-inside-rebellion]: https://www.goodreads.com/en/book/show/837001.Inside_Rebellion
