# Glasshouse Almanac: plan 28 days, grow all four seasons under one glass roof, and get paid double for planting ahead

[![competition](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/doms99999/gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/doms99999/gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

**Pitch: the almanac tells you what the season will reward — plant to it,
water before the soil forgets, and deliver the market orders before the
frost does.**

You keep a glasshouse through a 28-day year: four seasons of seven days,
four raised beds of six plots each, and six crops that each want something
different from you. Dawn Radishes pay fast in spring. Glass Melons take a
week of daily watering and pay like a jackpot in summer. Moonbeans feed
the soil they leave. Heartberries fruit again after picking. Velvet Kale
laughs at frost while everything else stalls. Soil remembers: moisture and
richness carry overnight, so yesterday's watering — or neglect — is still
written in this morning's beds.

## How it plays

- **Plant to the calendar.** The season calendar runs across the top of
  the screen: all 28 days in four season bands, today ringed in brass,
  harvest days ticked, and an exact three-day weather forecast beside it.
  Every crop has favourite seasons (grows faster, sells +50%) and a hard
  one, so what you plant now is a bet on what the season rewards.
- **Water and soil carry over.** Each plot's moisture and fertility persist
  between days and show as droplet and leaf pips on the soil itself: pale
  and cracked when thirsty, dark when watered, gold-flecked when rich.
  Rain soaks every bed; frost stops all but the kale; compost and resting
  restore tired plots.
- **Orders pay double.** Two market buyers at a time want set harvests by a
  deadline — Café Lumière, the Night Market, Madame Sorrel's Kitchen —
  turning the seed pouch into a planning problem: a safe radish today, or
  a melon planted for an order four days out? Each order card shows its
  basket count big (2/3, one pepper short) so the gap reads at a glance,
  and ripe crops wear a RIPE ribbon in the beds.
- **The gardener works the beds.** Click a plot or walk the cursor with the
  arrow keys; the gardener follows with the tool in hand — seed pouch,
  watering can, harvest basket, compost sack — and every action answers at
  once: soil puffs, a droplet arc, harvest sparkles, floating coin text.
  Ending the day fades through dusk and reports what grew, what ripened,
  and what is thirsty.
- **A year that grades you.** After Winter's last day the almanac closes
  with a report card (earnings, harvests, orders, a grade from D to
  S — Almanac Master) and a new year begins on the same soil.

## The crops

| Crop | Ready | Seed | Sells | Yield | Loves | Notes |
|---|---|---|---|---|---|---|
| Dawn Radish | 2d | 4c | 5c | 2 | Spring | Fast cash |
| Moonbean | 3d | 7c | 10c | 2 | Autumn | Feeds the soil on harvest |
| Heartberry | 4d | 10c | 13c | 2 | Spring, Summer | Regrows twice, every 2d |
| Velvet Kale | 4d | 6c | 11c | 2 | Winter | Frost-proof |
| Ember Pepper | 5d | 11c | 19c | 2 | Summer, Autumn | Thirsty (26/day) |
| Glass Melon | 7d | 16c | 42c | 1 | Summer | The jackpot — keep it wet |

In-season harvests sell for half as much again; market orders pay double
the shelf price.

## Controls

Mouse click uses the current tool on a plot; clicking the rain barrel
refills the can. Keys: **1–6** pick a seed, **Q** watering can, **E**
harvest basket, **C** compost, **arrows/WASD** move, **Space** use tool,
**R** refill, **Enter** end the day, **M** mute, **?** help.

## Screenshots

1. **Cover** — Summer, Day 12: the 28-day calendar strip across the top
   with Day 12 ringed and rain forecast for tomorrow; beds at every
   growth stage (a ripe Glass Melon beside Velvet Kale, RIPE ribbons on
   the peppers and radishes), the gardener mid-pour over a thirsty melon,
   and a café order card reading 2/3 — one pepper short.
2. **Watering** — Spring, Day 3: young beds watered ahead of tomorrow's
   rain, the first radishes already ripe.
3. **Harvest** — Autumn, Day 20: Moonbeans ripe on their trellises, a
   fulfilled order ready to deliver for double pay.
4. **Winter** — Day 23: first frost on the glass; autumn's last Glass
   Melon ripens beside the frost-proof Velvet Kale, with a grocer's
   one-melon order due the next day.

## Structure

The game is plain static files under `game/` — no build step, no network,
no libraries. `game/src/` splits into one job per file:

- `crop-catalogue.js` — the six crops: schedules, prices, season affinities
- `season-calendar.js` — the 28-day year and its four seasons
- `weather-forecast.js` — deterministic weather and the 3-day forecast
- `garden-state.js` — state and the gardener's actions (plant, water, harvest)
- `day-cycle.js` — the overnight simulation: growth, soil, orders, the year report
- `market-orders.js` — buyers, deadlines, double-pay deliveries
- `plant-art.js` — every crop drawn at every growth stage, canvas paths only
- `garden-scene.js` — the glasshouse scene: sky, glass, beds, soil pips
- `gardener.js` — the gardener and the tools in hand
- `feedback-fx.js` — droplet arcs, soil puffs, sparkles, floating coin text
- `hud-panels.js` — the top calendar strip, tools, seed & harvest inventory, order cards
- `input-controls.js` — keyboard and mouse
- `audio-synth.js` — WebAudio-synthesised sounds, no audio files
- `screenshot-scenes.js` — the four staged scenes behind `?shot=`
- `main.js` — boot, the frame loop, and the dusk day-end transition

`main.ts` (Node 22, standard library only) hands the entry in: it copies
`game/` and `screenshots/` to the output directory and writes
`dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## Run it

```
node serve.ts          # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game's own code, staged through
`shots.json` (`?shot=cover|watering|harvest|winter`) and captured in
headless Chrome at 1280×800.

MIT licensed — see `LICENSE`. Built for the make.fun gardening game bounty.
