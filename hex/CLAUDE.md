# Hex Stacks, `/hex`

Hexagon stacking puzzle for Sam's daughters. Drag a stack (or tap it, then tap a space); matching colours next to each other slide together and 10 or more of one colour pop. Noindex and not linked from any index.

- Single `index.html`, no build step, no libraries, works offline. Own bright toy look, not AESTHETIC.md.
- Settings are at the top of the script: `POP`, colours, level goals, start size, number of growths, egg and frog numbers.
- **Growing board:** `makeBoard` grows a random mirrored shape (at most five wide, seven tall). An early slice is the starting board; the rest opens in waves (`S.more`) at set scores, each adding a colour.
- **Mix:** each board gets only some of the surprises (`pickMix`): usually one, sometimes two, now and then none, never the same mix twice running. Sam doesn't want every feature in every game. The growing board is always on.
- **Mystery egg** (`EGG`): every pop cracks it once, a pop beside it twice, three to open. Gives 2 to 9 rainbow tiles (`WILD`, take the colour of the biggest group beside them) or a space where pops score double (`S.star`).
- **Frog** (`PET`, from Level 2): hops to a free space beside it after every turn; caught for 8 points when it has nowhere to go. It must arrive somewhere it can hop next turn: `frogSpot` needs at least two free spaces beside it (three if possible) and otherwise waits for a later turn.
- `resolve()` is a generator holding all the rules, with no drawing, so it can be run headless in Node to test difficulty. Measure win rates with simulated players before and after changing any numbers. On 2026-12-28 random placement won about 90% at Level 1, 45% at Level 4 and almost none at Level 7; one-move lookahead won about 90% at Level 5 and 50 to 65% at Level 10.
- The game is kept in localStorage under `hexstacks`, one per device. Old saves must still load.
- Also a Claude artifact called "Hex Stacks".
