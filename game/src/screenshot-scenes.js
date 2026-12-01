// The four screenshot scenes behind ?shot=cover|watering|harvest|winter.
// Each one stages a real garden the rules could have grown — beds planted
// through the same state the game plays with, soil at honest moisture and
// fertility, the gardener mid-action — then freezes time so the frame is
// the same on every capture. Together they show the year turning: spring
// planting, the lush summer cover, autumn's payoff, and the cozy winter.

import { forecastFor, weatherForDay } from './weather-forecast.js';
import { gardenerTarget, plotRect } from './garden-scene.js';
import { canSpoutPosition } from './gardener.js';

/** Find a seed whose weather matches the scene (sunny cover, frosty winter). */
function pickSeedForWeather(day, want, forecastOffset = 0) {
  for (let seed = 1; seed < 400; seed += 1) {
    if (forecastFor(seed, 1, day)[forecastOffset] === want) return seed;
  }
  return 7;
}

/** Set one plot: [crop, growth, moisture, fertility]; crop null leaves it fallow. */
function setPlot(state, index, [crop, growth, moisture, fertility]) {
  const plot = state.plots[index];
  plot.crop = crop;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.fertility = fertility;
  plot.plantedDay = Math.max(1, state.day - 3);
  plot.regrowing = false;
}

function setBeds(state, beds) {
  beds.forEach((bed, bedIndex) => {
    bed.forEach((spec, within) => setPlot(state, bedIndex * 6 + within, spec));
  });
}

/** Freeze a watering arc from the can's spout toward the cursor plot. */
function stageDropletArc(state) {
  const target = gardenerTarget(state);
  state.gardener.x = target.x;
  state.gardener.y = target.y;
  state.gardener.facing = 1;
  state.gardener.toolAnim = 1;
  const spout = canSpoutPosition(state, target.x, target.y);
  const plot = plotRect(state.cursor);
  for (let i = 0; i < 15; i += 1) {
    const t = i / 14;
    state.particles.push({
      kind: 'drop',
      x: spout.x + (plot.cx - spout.x) * t + (i % 3 - 1) * 3,
      y: spout.y + (plot.cy - spout.y) * t * t + Math.sin(t * Math.PI) * -6,
      vx: 0, vy: 0, life: 0.12, maxLife: 1, size: 3.4 + (i % 3) * 0.9,
    });
  }
}

function stageSparkles(state, index) {
  const r = plotRect(index);
  for (let i = 0; i < 9; i += 1) {
    state.particles.push({
      kind: 'sparkle',
      x: r.cx + (i % 3 - 1) * 16,
      y: r.cy - 18 - Math.floor(i / 3) * 12,
      vx: 0, vy: 0, life: 0.1, maxLife: 1, size: 3.4 + (i % 3),
    });
  }
}

function baseScene(state, day, seed) {
  state.seed = seed;
  state.year = 1;
  state.day = day;
  state.screen = 'play';
  state.frozen = true;
  state.dayFade = 0;
  state.daySummary = null;
  state.particles = [];
  state.floaters = [];
  state.gardener.atBarrel = false;
  state.gardener.walkPhase = 0;
}

function stageCover(state) {
  baseScene(state, 12, pickSeedForWeather(12, 'sunny'));
  state.animTime = 3.2;
  state.coins = 186;
  state.seeds = { radish: 6, moonbean: 3, heartberry: 4, kale: 5, pepper: 2, melon: 1 };
  state.harvest = { radish: 4, moonbean: 0, heartberry: 3, kale: 0, pepper: 2, melon: 1 };
  state.harvestedDays = { 9: true, 11: true };
  setBeds(state, [
    [['melon', 1, 82, 78], ['melon', 0.78, 74, 70], ['pepper', 1, 68, 64], ['pepper', 0.8, 60, 58], ['heartberry', 1, 72, 66], ['heartberry', 0.5, 55, 60]],
    [['moonbean', 0.75, 58, 82], ['moonbean', 0.5, 64, 76], ['kale', 0.45, 48, 70], ['radish', 1, 66, 62], ['radish', 0.25, 52, 68], ['pepper', 1, 70, 60]],
    [['heartberry', 1, 76, 72], ['radish', 0.8, 62, 58], ['kale', 0.2, 44, 64], ['melon', 0.45, 16, 66], ['moonbean', 0.3, 57, 80], [null, 0, 12, 38]],
    [['kale', 0.8, 54, 74], ['pepper', 0.5, 63, 56], ['radish', 1, 69, 60], ['heartberry', 0.85, 71, 68], ['moonbean', 1, 66, 84], [null, 0, 55, 88]],
  ]);
  state.orders = [
    { id: 101, buyer: 'Café Lumière', crop: 'pepper', qty: 3, pay: 114, deadlineDay: 14 },
    { id: 102, buyer: 'The Ferry Café', crop: 'melon', qty: 2, pay: 168, deadlineDay: 16 },
  ];
  state.tool = 'water';
  state.selectedSeed = 'melon';
  state.cursor = 15;
  state.canWater = 5;
  state.message = 'Summer, Day 12. The Glass Melon is ripe — and the café order is one pepper short.';
  stageDropletArc(state);
}

function stageWatering(state) {
  let seed = 7;
  for (let s = 1; s < 400; s += 1) {
    const f = forecastFor(s, 1, 3);
    if (f[0] !== 'rain' && f[1] === 'rain') { seed = s; break; }
  }
  baseScene(state, 3, seed);
  state.animTime = 1.4;
  state.coins = 42;
  state.seeds = { radish: 2, moonbean: 2, heartberry: 3, kale: 2, pepper: 0, melon: 0 };
  state.harvest = { radish: 2, moonbean: 0, heartberry: 0, kale: 0, pepper: 0, melon: 0 };
  state.harvestedDays = {};
  setBeds(state, [
    [['radish', 0.5, 62, 74], ['radish', 0.25, 58, 72], ['heartberry', 0.2, 66, 70], [null, 0, 60, 76], [null, 0, 57, 71], ['radish', 0.05, 64, 73]],
    [['kale', 0.2, 55, 69], [null, 0, 52, 75], [null, 0, 59, 70], ['moonbean', 0.05, 61, 78], [null, 0, 50, 72], [null, 0, 56, 74]],
    [['radish', 0.8, 68, 66], ['heartberry', 0.45, 63, 68], [null, 0, 58, 73], ['kale', 0.05, 60, 71], [null, 0, 54, 76], [null, 0, 57, 70]],
    [[null, 0, 56, 72], ['radish', 0.45, 61, 69], [null, 0, 53, 74], [null, 0, 59, 71], [null, 0, 55, 75], [null, 0, 58, 70]],
  ]);
  state.orders = [
    { id: 103, buyer: 'Orchard Row Bakery', crop: 'radish', qty: 4, pay: 40, deadlineDay: 6 },
    { id: 104, buyer: 'Café Lumière', crop: 'heartberry', qty: 2, pay: 52, deadlineDay: 8 },
  ];
  state.tool = 'plant';
  state.selectedSeed = 'heartberry';
  state.cursor = 3;
  state.canWater = 8;
  state.message = 'Spring, Day 3. Rain tomorrow — plant the Heartberries now and let the sky water them.';
  const target = gardenerTarget(state);
  state.gardener.x = target.x;
  state.gardener.y = target.y;
  state.gardener.facing = 1;
  state.gardener.toolAnim = 0.7;
  const r = plotRect(3);
  for (let i = 0; i < 7; i += 1) {
    state.particles.push({
      kind: 'puff',
      x: r.cx + (i % 3 - 1) * 9,
      y: r.cy + 6 - Math.floor(i / 3) * 5,
      vx: 0, vy: 0, life: 0.15, maxLife: 1, size: 3.6 + (i % 3),
    });
  }
}

function stageHarvest(state) {
  baseScene(state, 20, pickSeedForWeather(20, 'sunny'));
  state.animTime = 5.1;
  state.coins = 342;
  state.seeds = { radish: 3, moonbean: 2, heartberry: 1, kale: 6, pepper: 1, melon: 0 };
  state.harvest = { radish: 3, moonbean: 4, heartberry: 2, kale: 1, pepper: 3, melon: 0 };
  state.harvestedDays = { 6: true, 11: true, 15: true, 18: true, 19: true };
  setBeds(state, [
    [['moonbean', 1, 64, 88], ['moonbean', 1, 61, 90], ['moonbean', 0.82, 58, 86], ['pepper', 1, 66, 52], ['heartberry', 0.72, 62, 60], [null, 0, 48, 24]],
    [['kale', 0.85, 56, 72], ['pepper', 1, 63, 50], ['moonbean', 0.5, 59, 84], [null, 0, 44, 28], ['radish', 0.5, 57, 62], ['heartberry', 1, 65, 64]],
    [['moonbean', 1, 67, 92], ['kale', 0.5, 52, 70], [null, 0, 46, 26], ['pepper', 0.78, 60, 54], ['radish', 1, 64, 58], ['kale', 0.25, 50, 68]],
    [['heartberry', 0.85, 63, 62], [null, 0, 49, 30], ['moonbean', 0.3, 55, 82], ['kale', 1, 58, 74], ['pepper', 0.45, 61, 52], [null, 0, 52, 66]],
  ]);
  state.plots[4].regrowing = true;
  state.orders = [
    { id: 105, buyer: 'Madame Sorrel’s Kitchen', crop: 'moonbean', qty: 4, pay: 80, deadlineDay: 22 },
    { id: 106, buyer: 'The Night Market', crop: 'kale', qty: 4, pay: 88, deadlineDay: 25 },
  ];
  state.tool = 'harvest';
  state.selectedSeed = 'moonbean';
  state.cursor = 12;
  state.canWater = 6;
  state.message = 'Autumn, Day 20. Madame Sorrel’s Moonbeans are ready — deliver for double pay.';
  const target = gardenerTarget(state);
  state.gardener.x = target.x;
  state.gardener.y = target.y;
  state.gardener.facing = 1;
  state.gardener.toolAnim = 0.6;
  stageSparkles(state, 12);
  const r = plotRect(12);
  state.floaters.push({ x: r.cx, y: r.y - 26, text: '+2 Moonbean', color: '#2e6b4f', life: 0.2, maxLife: 1.5 });
}

function stageWinter(state) {
  baseScene(state, 26, pickSeedForWeather(26, 'frost'));
  state.animTime = 2.6;
  state.coins = 518;
  state.seeds = { radish: 2, moonbean: 1, heartberry: 0, kale: 4, pepper: 0, melon: 0 };
  state.harvest = { radish: 1, moonbean: 2, heartberry: 0, kale: 5, pepper: 0, melon: 0 };
  state.harvestedDays = { 6: true, 11: true, 15: true, 18: true, 20: true, 23: true, 25: true };
  setBeds(state, [
    [['kale', 1, 58, 76], ['kale', 0.85, 55, 74], ['kale', 1, 60, 78], ['kale', 0.5, 52, 72], ['kale', 0.3, 50, 70], ['kale', 0.8, 57, 75]],
    [['radish', 0.45, 48, 66], ['kale', 0.65, 54, 73], ['kale', 1, 59, 77], ['moonbean', 0.4, 50, 84], ['kale', 0.85, 56, 74], ['kale', 0.65, 54, 73]],
    [['kale', 0.85, 57, 75], ['kale', 1, 61, 79], ['kale', 0.5, 53, 71], ['kale', 1, 58, 76], ['kale', 0.3, 51, 69], ['radish', 0.25, 47, 64]],
    [['kale', 0.55, 52, 72], ['kale', 0.7, 55, 74], [null, 0, 48, 88], ['kale', 0.9, 59, 77], ['kale', 0.4, 52, 72], [null, 0, 53, 85]],
  ]);
  state.orders = [
    { id: 107, buyer: 'The Glasshouse Tea Room', crop: 'kale', qty: 6, pay: 132, deadlineDay: 28 },
    { id: 108, buyer: 'Bramble & Sons Grocers', crop: 'moonbean', qty: 3, pay: 60, deadlineDay: 28 },
  ];
  state.tool = 'water';
  state.selectedSeed = 'kale';
  state.cursor = 14;
  state.canWater = 7;
  state.message = 'Winter, Day 26. Frost on the glass, kale in every bed — two days to the year’s end.';
  stageDropletArc(state);
}

const SCENES = {
  cover: stageCover,
  watering: stageWatering,
  harvest: stageHarvest,
  winter: stageWinter,
};

/** Stage the named screenshot scene (cover when unknown) into the state. */
export function stageShot(name, state) {
  (SCENES[name] ?? stageCover)(state);
  return state;
}

export { weatherForDay };
