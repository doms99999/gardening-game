// The garden's state and the gardener's hands: planting, watering, harvesting,
// composting, buying, selling. Soil is the memory of the game — every plot
// carries its moisture and fertility from day to day, so yesterday's watering
// (or neglect) is still visible in this morning's beds.

import { CROP_BY_ID, sellPriceToday, stageOf } from './crop-catalogue.js';
import { seasonOfDay } from './season-calendar.js';
import { forecastFor } from './weather-forecast.js';
import { makeOrder } from './market-orders.js';

export const BED_COUNT = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BED_COUNT * PLOTS_PER_BED;
export const CAN_CAPACITY = 8;
export const WATER_PER_POUR = 45;
export const COMPOST_COST = 4;
export const COMPOST_FERTILITY = 35;

/** Mulberry32: tiny seeded random source for orders and starting soil. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh plot: rested soil, damp from the spring rains. */
function freshPlot(rng) {
  return {
    crop: null,
    growth: 0,
    moisture: 48 + Math.floor(rng() * 18),
    fertility: 62 + Math.floor(rng() * 22),
    plantedDay: 0,
    regrowing: false,
  };
}

/** A new game on Day 1 of Spring, Year 1, with a starter seed pouch. */
export function newGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    year: 1,
    day: 1,
    coins: 60,
    seeds: { radish: 4, moonbean: 2, heartberry: 2, kale: 2, pepper: 0, melon: 0 },
    harvest: { radish: 0, moonbean: 0, heartberry: 0, kale: 0, pepper: 0, melon: 0 },
    plots: Array.from({ length: PLOT_COUNT }, () => freshPlot(rng)),
    orders: [],
    tool: 'plant',
    selectedSeed: 'radish',
    cursor: 7,
    canWater: CAN_CAPACITY,
    message: 'Spring, Day 1. Pick a seed (keys 1–6) and click a bed to plant.',
    harvestedDays: {},
    stats: { earned: 0, planted: 0, harvested: 0, ordersFilled: 0, watered: 0 },
    gardener: { x: 0, y: 0, facing: 1, toolAnim: 0, atBarrel: false },
    particles: [],
    floaters: [],
    daySummary: null,
    yearReport: null,
    screen: 'title',
    soundOn: true,
    animTime: 0,
    frozen: false,
  };
  state.orders = [makeOrder(state), makeOrder(state)];
  return state;
}

/** Today's season key. */
export function seasonToday(state) {
  return seasonOfDay(state.day);
}

/** Today's weather key. */
export function weatherToday(state) {
  return forecastFor(state.seed, state.year, state.day)[0];
}

function fail(message) {
  return { ok: false, message, fx: 'deny' };
}

/** Plant the selected seed in a plot. */
export function plantSeed(state, plotIndex) {
  const plot = state.plots[plotIndex];
  const crop = CROP_BY_ID[state.selectedSeed];
  if (plot.crop) return fail('That plot is already growing. Harvest it first.');
  if (state.seeds[crop.id] <= 0) return fail(`No ${crop.name} seeds left — buy more in the inventory.`);
  state.seeds[crop.id] -= 1;
  plot.crop = crop.id;
  plot.growth = 0.02;
  plot.plantedDay = state.day;
  plot.regrowing = false;
  plot.regrowsLeft = crop.regrows ?? 0;
  plot.fertility = Math.max(0, plot.fertility - 3);
  state.stats.planted += 1;
  return { ok: true, message: `Planted ${crop.name}. Ready in about ${crop.days} days.`, fx: 'plant' };
}

/** Pour the watering can over a plot. */
export function waterPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (state.canWater <= 0) return fail('The can is empty — refill at the rain barrel (R).');
  if (plot.moisture >= 98) return fail('That soil is already soaking.');
  state.canWater -= 1;
  plot.moisture = Math.min(100, plot.moisture + WATER_PER_POUR);
  state.stats.watered += 1;
  return { ok: true, message: 'Watered. Dark soil is happy soil.', fx: 'water' };
}

/** Harvest a ripe plot into the basket. Heartberries stay and fruit again. */
export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot.crop) return fail('Nothing growing there to harvest.');
  const crop = CROP_BY_ID[plot.crop];
  if (stageOf(plot.growth) < 4) return fail(`${crop.name} is not ripe yet — ${Math.max(1, Math.ceil((1 - plot.growth) * crop.days))} more day(s).`);
  state.harvest[crop.id] += crop.yield;
  state.stats.harvested += crop.yield;
  state.harvestedDays[state.day] = true;
  plot.fertility = Math.max(0, plot.fertility - 12 + crop.fertilityGift);
  if (crop.regrowDays > 0 && plot.regrowsLeft > 0) {
    plot.regrowsLeft -= 1;
    plot.fertility = Math.max(0, plot.fertility - 6);
    plot.growth = 1 - crop.regrowDays / crop.days;
    plot.regrowing = true;
    const left = plot.regrowsLeft > 0 ? ` It will fruit ${plot.regrowsLeft} more time(s).` : ' That was its last fruiting.';
    return { ok: true, message: `Picked ${crop.yield} ${crop.name}.${left}`, fx: 'harvest' };
  }
  plot.crop = null;
  plot.growth = 0;
  plot.regrowing = false;
  const gift = crop.fertilityGift > 0 ? ' The soil feels richer already.' : '';
  return { ok: true, message: `Harvested ${crop.yield} ${crop.name} into the basket.${gift}`, fx: 'harvest' };
}

/** Work compost into a plot for a few coins. */
export function compostPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (state.coins < COMPOST_COST) return fail(`Compost costs ${COMPOST_COST}c — sell a harvest first.`);
  if (plot.fertility >= 98) return fail('That soil is already rich.');
  state.coins -= COMPOST_COST;
  plot.fertility = Math.min(100, plot.fertility + COMPOST_FERTILITY);
  return { ok: true, message: 'Compost worked in. The bed smells wonderful.', fx: 'compost' };
}

/** Use the current tool on a plot; the one entry point for clicks and Space. */
export function useToolOnPlot(state, plotIndex) {
  state.cursor = plotIndex;
  state.gardener.atBarrel = false;
  const result = state.tool === 'plant' ? plantSeed(state, plotIndex)
    : state.tool === 'water' ? waterPlot(state, plotIndex)
      : state.tool === 'harvest' ? harvestPlot(state, plotIndex)
        : compostPlot(state, plotIndex);
  if (result.ok) state.gardener.toolAnim = 1;
  return result;
}

/** Refill the watering can at the rain barrel. */
export function refillCan(state) {
  state.canWater = CAN_CAPACITY;
  state.gardener.atBarrel = true;
  state.gardener.toolAnim = 1;
  return { ok: true, message: 'Can refilled at the rain barrel.', fx: 'refill' };
}

/** Buy one seed packet (or five with the bulk button). */
export function buySeed(state, cropId, count = 1) {
  const crop = CROP_BY_ID[cropId];
  const cost = crop.seedCost * count;
  if (state.coins < cost) return fail(`${count} ${crop.name} seed(s) cost ${cost}c — not enough coins.`);
  state.coins -= cost;
  state.seeds[cropId] += count;
  return { ok: true, message: `Bought ${count} ${crop.name} seed(s) for ${cost}c.`, fx: 'buy' };
}

/** Sell the whole basket of one crop at today's price. */
export function sellHarvest(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  const count = state.harvest[cropId];
  if (count <= 0) return fail(`No ${crop.name} in the basket to sell.`);
  const price = sellPriceToday(crop, seasonToday(state));
  const total = count * price;
  state.harvest[cropId] = 0;
  state.coins += total;
  state.stats.earned += total;
  const bonus = price > crop.sellPrice ? ' (in-season +50%)' : '';
  return { ok: true, message: `Sold ${count} ${crop.name} for ${total}c${bonus}.`, fx: 'coin', coins: total };
}
