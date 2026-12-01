# Sunpetal Acres — 12 crops, 4 seasons, 9 tools, 1 stubborn crow

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/duckey11/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/duckey11/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete 2D gardening game that runs as plain static files — no build step, no network, no accounts. You inherit a small garden from Grandma: 12 beds, 12 original crops, 4 seasons of 7 days each, a watering can that runs dry, a crow that steals your harvest, and neighbours who pay bonus coins for the crops they crave.

## How to play

- **Plant:** click a seed in your inventory, then click an empty tilled bed. Hoe untilled beds first (buy the hoe in the Shop).
- **Water:** click a bed with the watering can. Soil moisture carries between days — water today and the bed is still damp tomorrow. Rain waters everything for free.
- **Grow:** plants grow overnight. Each crop loves one season and grows half speed outside it. Diagnose a plant (key 9) to learn exactly why it is not growing: thirsty, out of season, aphids, or just young.
- **Harvest & sell:** pick ripe crops, sell them in the Shop, fill the neighbour's daily order for bonus coins. Market prices shift every day.
- **Pests:** click the crow to shoo it away, cure aphids with compost, post scarecrows to keep crows off nearby beds.
- **Tools & upgrades:** hoe, lucky trowel, compost, fertilizer, scarecrow, sprinkler, golden can, beehive, rain barrel, mulch — all bought with coins in the Shop.
- **End Day (E):** grows everything overnight, dries the soil a little, and shows a day report. Score = coins + total harvests. Earn 7 medals, from First Harvest to a full 28-day year.

Keys: 1-9 tools · S shop · E end day · M mute · H help · Esc close. Sound and music are synthesized live with WebAudio — no audio files.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static server. Screenshot scenes are deterministic: `?shot=start|play|harvest|end&seed=1`.

## Hand-in

`node main.ts` copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `/output/dossier.json`. Two runs produce byte-identical output.
