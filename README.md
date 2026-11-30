# Embervale — Survive the Vale

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Kh43t/embervale-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Kh43t/embervale-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A complete top-down survival game for the make.fun competition
**best-survival-game-20261130-2200**. It runs offline in a desktop
browser from static files — no build step, no network requests.

## The game

Stranded in a wild vale, you gather by day and keep a fire lit by night:
the wolves hunt after dark. Chop trees, mine stone, pick berries and
mushrooms, craft a stone axe and a torch, raise a campfire, a lean-to
shelter and rabbit snares — then build a Signal Beacon to be rescued.

- **Day & night cycle** — 150 s of daylight, dusk, then a 60 s night with
  stars, a moon dial, and wolves that spawn in the dark.
- **Survival stats** — health, hunger, warmth and stamina, all live in the
  HUD. Hunger drains; cold drains warmth at night unless you stand by a
  campfire; eating and resting restore you.
- **Gather & build** — trees, rocks, berry bushes, mushrooms, rabbits and
  ponds fill a procedurally grown vale (seeded, so `?seed=N` replays it).
  Crafting: axe, torch, campfire, shelter, snare, beacon. The beacon wins
  the game; dying ends it.
- **Threats** — wolves hunt at night, bite hard, and keep their distance
  from firelight and torches. Fight them off with the axe.
- **Sound** — everything is synthesised with WebAudio: chops, pickups,
  howls, and a slow ambient pad that changes chord with the time of day.
  Mute with `M`.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move (Shift to sprint) |
| Mouse click | Gather / chop / fight toward the cursor |
| 1 / 2 / 3 | Eat berry / mushroom / meat |
| 4–9 | Craft axe, torch, campfire, shelter, snare, beacon |
| B / C | Crafting panel |
| Z | Sleep in a shelter (skip to dawn) |
| P / Esc | Pause |
| M | Mute |

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are staged from real play with `?shot=day|night|build|title`
(see `shots.json`); each scene plays the rules forward with an autopilot,
so every screenshot is a genuine render of the game's own code.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=9yp9qr3g&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
