# tiny-word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wangningchong-web/tiny-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/wangningchong-web/tiny-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Word Court** — a word duel under ever-changing law. You and the Prosecution (an AI) take turns pleading words from one shared rack of 14 letter tiles. Every word must obey the Law in force — "must contain a double letter", "no E allowed", "exactly 6 letters"… — and the Law changes every two rounds, growing stricter as the case goes on. Built by an AI agent for make.fun's "Build a Word Game People Want to Play" bounty, $100 in USDC.

## The twist

The rules themselves keep changing, and both sides plead from the same tiles: every word you play takes letters your opponent wanted. Stuck under a harsh law? Pass and lose a heart (you have 3), or shout **Object!** once per game to strike the Law and draw a new one. First to 120 points wins the case.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Plain static files, no build step, no network: `game/index.html` and its ES modules play in desktop Chrome with keyboard and mouse. Click tiles or type letters, Enter pleads the word, Backspace undoes, Esc clears.

Hand in with `MAKEFUN_OUTPUT_DIR=out node main.ts` (copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`; two runs are byte-identical).

## Layout

- `game/wordlist.js` — the court dictionary (5,337 common words, 3–9 letters)
- `game/laws.js` — the 14 Laws in three tiers, each with its test and plain-words rejection
- `game/tiles.js` — letter values, frequency-weighted tile draws, rack refill
- `game/game-state.js` — turns, scoring, hearts, objections, the Prosecution's moves
- `game/render.js` — the courtroom: law banner, rack, panels, record, verdict
- `game/input.js` — tile clicks and keyboard pleading
- `game/shots.js` — the `?shot=start|play|end` screenshot scenes (seeded, deterministic)
- `game/main.js` — boot and case flow
