# moonpetal-gambit

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/pang207/moonpetal-gambit/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/pang207/moonpetal-gambit/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Moonpetal Gambit** — a sigil card duel in a glass garden, playable offline
in a desktop browser. You are the Gardener; across the table sits the Glass
Warden, telegraphing its next move while its glass cracks and enrages.

- **Three sigils, two combos.** ☀ Sun strikes, ☾ Moon shields and heals,
  ✦ Star draws and sparks energy. Play all three in one turn to wake the
  **Resonance** (4 piercing damage + draw); play the same sigil twice in a
  row for a **Petal Chain** (+2 bloom). Every hand asks: chase the rainbow,
  or chain what you hold?
- **A readable opponent.** The Warden's intent box shows its coming Strike,
  Mend, Guard — or a flashing LETHAL — computed from the same plan it plays.
- **Phases.** At 15 ♥ the glass cracks (+1 damage); at 8 ♥ it enrages (+2).
  Three difficulties, a 24-card garden deck, 18 named cards, synthesized
  WebAudio chimes per sigil, drifting petals, and full keyboard play
  (`1`–`8` cards, `Space` end turn, `H` help, `M` sound).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly — the game is static files with no build
step and no network request. `main.ts` is the hand-in program: it copies
`game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes
`dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` + `game/styles.css` — title, table, win/loss and help screens
- `game/src/cards.js` — the 18-card pool and both decks, as data
- `game/src/engine.js` — duel rules: energy, shield, Resonance, Petal Chain, phases
- `game/src/ai.js` — the Warden's greedy planner and its telegraphed intent
- `game/src/render.js` — portraits, hands, intent box, log, floating numbers
- `game/src/audio.js` · `game/src/petals.js` — synthesized chimes, petal backdrop
- `game/src/main.js` — input, turn flow, and `?scene=` preview states
- `screenshots/` — title, table, win and loss, rendered from the running game

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
