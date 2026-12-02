// The four screenshot scenes behind ?shot=cover|watering|harvest|winter.
// Each one stages a real garden the rules could have grown — beds planted
// through the same state the game plays with, soil at honest moisture and
// fertility, the gardener mid-action — then freezes time so the frame is
// the same on every capture. Together they show the year turning: spring
// planting, the lush summer cover, autumn's payoff, and the cozy winter.

import { forecastFor } from './weather-forecast.js';
import { gardenerTarget, plotRect } from './garden-scene.js';
import { canSpoutPosition } from './gardener.js';
import { makeQuests } from './season-quests.js';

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
  plot.aphids = false;
  plot.freshWater = false;
  plot.quality = 0;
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
  for (let i = 0; i < 16; i += 1) {
    const t = i / 15;
    state.particles.push({
      kind: 'drop',
      x: spout.x + (plot.cx - spout.x) * t + (i % 2 === 0 ? -4 : 4),
      y: spout.y + (plot.cy - spout.y) * t * t + Math.sin(t * Math.PI) * -12,
      vx: 0, vy: 0, life: 0.12, maxLife: 1, size: 6.2 + (i % 3) * 1.2,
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
  state.questLines = [];
  state.gardener.atBarrel = false;
  state.gardener.walkPhase = 0;
}

/**
 * Stage the season's quests at honest mid-season progress: real stats for
 * the year so far, baselines set so each quest reads the progress the
 * scene claims (a completed quest is marked done, as play would leave it).
 */
function stageQuests(state, stats, progressByKey) {
  Object.assign(state.stats, stats);
  state.quests = makeQuests(state);
  for (const quest of state.quests) {
    const progress = progressByKey[quest.key] ?? 0;
    quest.base = (state.stats[quest.stat] ?? 0) - progress;
    quest.done = progress >= quest.target;
  }
}

function stageCover(state) {
  baseScene(state, 12, pickSeedForWeather(12, 'sunny'));
  state.animTime = 3.2;
  state.coins = 186;
  state.seeds = { radish: 6, moonbean: 3, heartberry: 4, kale: 5, pepper: 2, melon: 1 };
  state.harvest = { radish: 4, moonbean: 0, heartberry: 3, kale: 0, pepper: 2, melon: 1 };
  state.harvestedDays = { 9: true, 11: true };
  setBeds(state, [
    [['melon', 1, 82, 78], ['kale', 0.85, 74, 72], ['pepper', 1, 68, 64], ['melon', 0.78, 70, 70], ['heartberry', 1, 72, 66], ['pepper', 0.8, 60, 58]],
    [['moonbean', 0.75, 58, 82], ['moonbean', 0.5, 64, 76], ['heartberry', 0.5, 55, 60], ['radish', 1, 66, 62], ['radish', 0.25, 52, 68], ['pepper', 1, 70, 60]],
    [['heartberry', 1, 76, 72], ['radish', 0.8, 62, 58], ['kale', 0.2, 44, 64], ['melon', 0.72, 100, 66], ['moonbean', 0.3, 57, 80], [null, 0, 12, 38]],
    [['kale', 0.8, 54, 74], ['pepper', 0.5, 63, 56], ['radish', 1, 69, 60], ['heartberry', 0.85, 71, 68], ['moonbean', 1, 66, 84], ['kale', 0.05, 55, 88]],
  ]);
  state.orders = [
    { id: 101, buyer: 'Café Lumière', crop: 'pepper', qty: 3, pay: 174, deadlineDay: 14 },
    { id: 102, buyer: 'The Ferry Café', crop: 'melon', qty: 2, pay: 252, deadlineDay: 16 },
  ];
  state.tool = 'water';
  state.selectedSeed = 'melon';
  state.cursor = 15;
  state.canWater = 5;
  state.plots[15].freshWater = true;
  state.lastWateredIndex = 15;
  state.plots[10].aphids = true;
  stageQuests(state,
    { earned: 252, planted: 21, harvested: 14, ordersFilled: 1, watered: 26, shooed: 0, composted: 2, threeStar: 1 },
    { earn: 212, plant: 9, water: 11 });
  state.message = 'Summer, Day 12. Bees work the melon–kale bed — shoo the aphids off the radish; the café order is one pepper short.';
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
    [['radish', 0.5, 62, 74], ['radish', 0.3, 58, 72], ['heartberry', 0.25, 66, 70], ['kale', 0.15, 55, 69], ['radish', 0.05, 64, 73], ['moonbean', 0.1, 60, 78]],
    [['kale', 0.2, 55, 69], ['heartberry', 0.3, 63, 68], ['radish', 0.45, 59, 70], ['moonbean', 0.05, 61, 78], ['kale', 0.1, 52, 72], ['radish', 0.2, 57, 71]],
    [['radish', 1, 66, 66], ['radish', 1, 64, 67], ['heartberry', 0.35, 100, 68], ['kale', 0.3, 58, 71], ['moonbean', 0.2, 60, 80], ['radish', 0.55, 62, 69]],
    [['heartberry', 0.15, 60, 70], ['radish', 0.4, 61, 69], ['kale', 0.05, 56, 72], ['moonbean', 0.25, 59, 79], ['radish', 0.1, 58, 70], [null, 0, 55, 70]],
  ]);
  state.orders = [
    { id: 103, buyer: 'Orchard Row Bakery', crop: 'radish', qty: 4, pay: 64, deadlineDay: 6 },
    { id: 104, buyer: 'Café Lumière', crop: 'heartberry', qty: 2, pay: 80, deadlineDay: 8 },
  ];
  state.tool = 'water';
  state.selectedSeed = 'heartberry';
  state.cursor = 14;
  state.canWater = 6;
  state.plots[14].freshWater = true;
  state.lastWateredIndex = 14;
  stageQuests(state,
    { earned: 18, planted: 9, harvested: 2, ordersFilled: 0, watered: 5, shooed: 0, composted: 0, threeStar: 0 },
    { deliver: 0, harvest: 2, earn: 18 });
  state.message = 'Spring, Day 3. Fresh water grows +25% tonight — tomorrow’s rain finishes the job.';
  stageDropletArc(state);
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
  state.plots[22].aphids = true;
  state.orders = [
    { id: 105, buyer: 'Madame Sorrel’s Kitchen', crop: 'moonbean', qty: 4, pay: 120, deadlineDay: 22 },
    { id: 106, buyer: 'The Night Market', crop: 'kale', qty: 4, pay: 88, deadlineDay: 25 },
  ];
  state.tool = 'harvest';
  state.selectedSeed = 'moonbean';
  state.cursor = 12;
  state.canWater = 6;
  stageQuests(state,
    { earned: 1180, planted: 38, harvested: 41, ordersFilled: 4, watered: 47, shooed: 1, composted: 6, threeStar: 2 },
    { water: 12, shoo: 1, compost: 3 });
  state.message = 'Autumn, Day 20. Madame Sorrel’s Moonbeans are ready — and ash aphids to shoo off the pepper.';
  const target = gardenerTarget(state);
  state.gardener.x = target.x;
  state.gardener.y = target.y;
  state.gardener.facing = 1;
  state.gardener.toolAnim = 0.6;
  stageSparkles(state, 12);
  const r = plotRect(12);
  state.floaters.push({ x: r.cx, y: r.y - 40, text: '+2 Moonbean ★★★', color: '#2e6b4f', life: 0.2, maxLife: 1.5 });
}

function stageWinter(state) {
  baseScene(state, 23, pickSeedForWeather(23, 'frost'));
  state.animTime = 2.6;
  state.coins = 518;
  state.seeds = { radish: 2, moonbean: 1, heartberry: 0, kale: 4, pepper: 0, melon: 0 };
  state.harvest = { radish: 1, moonbean: 2, heartberry: 0, kale: 5, pepper: 0, melon: 0 };
  state.harvestedDays = { 6: true, 11: true, 15: true, 18: true, 20: true, 22: true };
  setBeds(state, [
    [['melon', 1, 66, 76], ['kale', 1, 60, 78], ['heartberry', 0.6, 24, 68], ['moonbean', 0.55, 17, 84], ['radish', 0.45, 15, 66], ['kale', 0.5, 52, 72]],
    [['kale', 0.65, 54, 73], ['moonbean', 0.4, 15, 84], ['kale', 1, 59, 77], ['heartberry', 0.7, 30, 68], ['radish', 0.5, 20, 64], [null, 0, 52, 86]],
    [['kale', 0.85, 57, 75], ['kale', 1, 61, 79], [null, 0, 48, 88], ['kale', 1, 58, 76], ['radish', 0.25, 15, 64], ['moonbean', 0.35, 16, 82]],
    [['kale', 0.7, 55, 74], [null, 0, 53, 85], ['kale', 0.9, 59, 77], [null, 0, 50, 80], ['moonbean', 0.3, 18, 82], ['kale', 1, 60, 78]],
  ]);
  state.orders = [
    { id: 107, buyer: 'The Glasshouse Tea Room', crop: 'kale', qty: 6, pay: 204, deadlineDay: 28 },
    { id: 108, buyer: 'Bramble & Sons Grocers', crop: 'melon', qty: 1, pay: 84, deadlineDay: 24 },
  ];
  state.tool = 'harvest';
  state.selectedSeed = 'kale';
  state.cursor = 8;
  state.canWater = 7;
  stageQuests(state,
    { earned: 1640, planted: 52, harvested: 58, ordersFilled: 6, watered: 63, shooed: 2, composted: 9, threeStar: 3 },
    { compost: 4, star: 0, deliver: 1 });
  state.message = 'Winter, Day 23. Frost stalls all but the kale — the grocer’s cart waits, and autumn’s last melon ripens beside it.';
  const target = gardenerTarget(state);
  state.gardener.x = target.x;
  state.gardener.y = target.y;
  state.gardener.facing = 1;
  state.gardener.toolAnim = 0.6;
  stageSparkles(state, 0);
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

