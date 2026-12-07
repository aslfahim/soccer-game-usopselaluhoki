# Kampung Cup — Street Soccer 3v3

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/aslfahim/soccer-game-usopselaluhoki/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/aslfahim/soccer-game-usopselaluhoki/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

**Kampung Cup** is a village street soccer game: barefoot kids in sarong-pattern
kits play 3v3 in a narrow walled alley. The ball bounces off the brick walls,
chickens peck along the touchline, laundry dries on lines above the crowd, and
the match lasts two quick minutes under a setting sun.

An entry for the [make.fun best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600).

## How to play

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and open
http://localhost:8080. You are the red team (Kampung Merah).

- **WASD / arrow keys** — run (you control the red kid nearest the ball)
- **SHIFT** — sprint (drains stamina; tired legs slow you down)
- **SPACE** — pass to the best teammate in your facing direction
- **Z or click on the pitch** — shoot toward the goal (or toward the click)
- **R** — restart after full time

## The game

- **A complete match:** a marked alley pitch with two goals, two teams of
  three, a ball, a scoreboard and a clock. The clock runs down from 2:00 and
  the match ends at full time with a result screen and match stats.
- **Depth:** real passing that leads a teammate, pressing AI that hunts the
  carrier, tackles that poke the ball loose, shots that rise off the dirt,
  and stamina that rewards shaping a move instead of chasing the ball.
- **Feel:** wall bounces, a ball trail that reads at speed, a rising shot arc,
  a GOOOL! banner with confetti, and a crowd of villagers and chickens that
  jumps and scatters when the ball crosses the line.
- **Sound:** every sound is synthesized with WebAudio — boot thuds, the
  referee's whistle, the crowd roar, the goal horn. No audio files.
- **Original:** all names, art, sounds and music are my own. No commercial
  club names, kits or music.

## Layout

- `game/index.html` — the page
- `game/src/config.js` — pitch, teams, rules and feel knobs
- `game/src/world.js` — match state, physics, AI, passing, shooting, stamina
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — all canvas drawing: pitch, goals, kids, ball, crowd
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/shots.js` — staged screenshot scenes (`?shot=kickoff|pass|goal|fulltime`)
- `game/src/main.js` — the game loop
- `serve.ts` — a tiny static server for local play
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `buildDossier`
- `screenshots/` — four real renders of the game in headless Chromium

## Screenshots

1. `1-kickoff.jpg` — kickoff, the full game readable at a glance
2. `2-pass.jpg` — a pass travelling between teammates
3. `3-goal.jpg` — a goal: banner, confetti, celebrating crowd
4. `4-fulltime.jpg` — full time, final score and match stats
