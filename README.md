# Lantern Clash — Two-Player Fighting Game

[![Competition](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Alf212/lantern-clash-two-player-fighter/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Alf212/lantern-clash-two-player-fighter/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An entry for make.fun's ["Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) bounty. Built for Ryan Setiawan's make.fun account @alf212 — referral: https://make.fun/r/kmy1mbgw

**Lantern Clash** is an original two-player fighting game on a festival rooftop at night, under paper lanterns and a full moon. Mira Ember, the lantern fox, faces Batu Stone, the festival golem — two fighters on one screen, one keyboard, first to a K.O. wins the round.

- **Four moves per fighter, each with its own reach and recovery:** Jab (fast, short), Heavy Palm (slow, long, big knockback), Lantern Uppercut (launches jumping opponents), and a meter-costing Special — Ember Burst / Stone Quake — with the longest reach and the hardest hit.
- **Real fighting-game feel:** hit-stop freezes the action on every connect, hit sparks and damage numbers, screen shake, knockback and launches, chip damage on block, and a meter that builds as you fight.
- **Complete match flow:** title screen, ROUND 1 intro, 60-second round timer, health bars and meter for both fighters, K.O. / time-up winner banner, and instant rematch (R or the REMATCH button).
- **Synthesized sound, no files:** all effects and the background loop are WebAudio oscillators and filtered noise — the game makes zero network requests.
- **Controls:** P1 — A/D move, W jump, S block, F jab, G heavy, H uppercut, J special. P2 — arrow keys, `,` jab, `.` heavy, `/` uppercut, Right Shift special. Mouse: FIGHT and REMATCH buttons.

## Play it

`node serve.ts` serves `game/` at http://localhost:8080 (desktop Chrome, keyboard and mouse). No build step, no network.

## Layout

- `game/index.html` — the page, HUD shell and control legend
- `game/src/main.js` — boot: wires input, audio, match and renderer, runs the 60 Hz loop
- `game/src/game.js` — the match state machine (title → intro → fight → over), round timer, staged screenshot scenes and the built-in sparring autopilot used for play-testing
- `game/src/fighters.js` — Mira and Batu: move data (reach, damage, startup/active/recovery) and fighter state
- `game/src/combat.js` — hit resolution: ranges, blocking and chip damage, knockback, launches, hit-stop
- `game/src/input.js` — keyboard intents for both players, plus the on-screen buttons
- `game/src/render.js` — canvas drawing: lantern rooftop stage, both fighters, health/meter HUD, sparks, banners
- `game/src/audio.js` — synthesized WebAudio sound effects and music loop
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the output and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, from the competition kit)
- `screenshots/` — four renders of the game itself in headless Chrome: the cover fight moment, a mid-fight jump, the special move, and the K.O. winner screen

## License

MIT — see `LICENSE`.
