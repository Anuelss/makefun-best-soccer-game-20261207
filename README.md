# makefun-best-soccer-game-20261207

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Anuelss/makefun-best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Anuelss/makefun-best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Lantern Cup — five-a-side soccer under the lights. The Ember Foxes take on the Tide Herons in a 150-second match on a striped night pitch: dribble, pass, shoot, tackle, and watch the crowd jump when the ball crosses the line. The clock runs down to full time, the scoreboard keeps the score, and the winner lifts the cup.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests: the game is plain static files under `game/`.

## Play

- **WASD / arrows** — move the highlighted player
- **Space** — shoot (aims at the goal; shots rise)
- **X** — pass to the best-placed teammate
- **Tab** — switch to the teammate nearest the ball
- **Shift** — sprint (drains stamina; the ring around your player shows it)
- **R** — restart the match, **M** — mute

Your AI teammates make runs into space, press when you lose the ball, and shoot when they are close; the keeper charges shots and parries the ones he reaches. Every goal brings confetti and a crowd roar, synthesized live with WebAudio — no audio files.

## How it is built

- `game/index.html` — the page: canvas, title, controls
- `game/src/config.js` — pitch, teams, rules, tuning
- `game/src/world.js` — match state, ball physics, AI, goals, stamina
- `game/src/render.js` — night stadium, pitch, kits, scoreboard, clock
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized whistles, kicks and cheers
- `game/src/main.js` — game loop and screenshot staging (`?shot=start|play|goal|end`)
- `game/src/random.js` — seeded RNG so staged scenes reproduce
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library

---

<sub>Entered on [make.fun](https://make.fun/?ref=0ztfhqkk&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
