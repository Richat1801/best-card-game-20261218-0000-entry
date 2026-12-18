# Three Lanterns — a duel of oil & omen

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Richat1801/best-card-game-20261218-0000-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Richat1801/best-card-game-20261218-0000-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Entered in the [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000)
bounty on [make.fun](https://make.fun).

![Three Lanterns table](screenshots/1-table.jpg)

## The game

You duel the Keeper of the river across **three lantern lanes**. Each round
both sides commit creatures to the lanes with a growing flame budget, then
every creature **clashes** with the foe across from it — or burns the foe's
**🪔 oil** if its lane stands open. Empty the Keeper's lamp before yours
goes dark.

- **Four suits, told apart by colour and shape** — ▲ Ember beats ◆ Thorn
  beats ● Tide beats ✦ Gale beats ▲ Ember. Suit advantage strikes for +2 ⚔.
- **The omen rotates every round**: one suit strikes for +1 ⚔, so the same
  hand plays differently as the weather of the duel turns.
- **20 original cards** with nine abilities — Swift, Guard, Drain, Spark,
  Bloom, Veil, Mend, Draw and Surge — combined in 30-card decks.
- **Kindle**: discard a card once per turn for +1 flame, trading a future
  play for tempo now.
- **A readable Keeper**: it telegraphs which lane it eyes, covers exposed
  slots, blocks lethal and hunts suit advantage. Two difficulties — Calm
  and Storm (more oil, heavier deck, it kindles too).
- Cards deal, flip, lunge and fall; damage numbers float; every sound is
  synthesised in code. No network, no libraries, no assets.

## Play

Serve the `game/` folder with any static server, or:

```sh
node serve.ts        # http://localhost:8080
```

Mouse: click a card, then a lane. Keys: `1`–`7` select, `Q`/`W`/`E` play
to a lane, `Space` ends the turn, `M` mutes, `R` restarts after a duel.

## Layout

- `game/index.html` + `game/style.css` — the table
- `game/src/cards.js` — suits and the 20-card catalogue
- `game/src/state.js` — duel rules and clash resolution (pure logic)
- `game/src/ai.js` — the Keeper's readable brain
- `game/src/render.js` — DOM rendering, title/win/loss screens
- `game/src/fx.js` — synthesised sound and celebration effects
- `game/src/shots.js` — staged states for the screenshots
- `game/src/main.js` — input and turn flow
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed.
