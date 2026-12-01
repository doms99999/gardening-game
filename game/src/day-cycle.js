// The overnight simulation: what the garden does while the gardener sleeps.
// Rain soaks every bed, sun drinks from them, crops grow by how wet, rich
// and in-season their soil is, resting plots recover, orders expire, and the
// calendar turns. Water and soil carry between days — that carry-over is the
// heart of the game, and this module is where it happens.

import { CROP_BY_ID, seasonGrowthFactor, stageOf } from './crop-catalogue.js';
import { DAYS_PER_YEAR, SEASON_NAMES, seasonOfDay } from './season-calendar.js';
import { weatherForDay } from './weather-forecast.js';
import { CAN_CAPACITY } from './garden-state.js';
import { makeOrder } from './market-orders.js';

function clampSoilPercent(value) {
  return Math.max(0, Math.min(100, value));
}

/** Growth speed from soil water: thirsty and drowned beds both crawl. */
function moistureFactor(plot, crop) {
  if (crop.needsWet && plot.moisture < 40) return 0.3;
  if (plot.moisture < 25) return 0.45;
  if (plot.moisture > 92) return 0.8;
  return 1;
}

/** Growth speed from soil richness: spent beds barely grow at all. */
function fertilityFactor(plot) {
  if (plot.fertility >= 30) return 1;
  if (plot.fertility >= 15) return 0.6;
  return 0.35;
}

/** One plot's night: weather, drinking, growing or resting. Returns events. */
function growPlotOvernight(state, plot, weather, season, events) {
  if (weather === 'rain') plot.moisture = clampSoilPercent(plot.moisture + 35);
  const evaporation = 8 + (season === 'summer' && weather === 'sunny' ? 7 : 0);
  if (!plot.crop) {
    plot.moisture = clampSoilPercent(plot.moisture - evaporation);
    plot.fertility = clampSoilPercent(plot.fertility + 4);
    return;
  }
  const crop = CROP_BY_ID[plot.crop];
  const stageBefore = stageOf(plot.growth);
  let growth = 0;
  if (weather === 'frost' && !crop.hardy) {
    events.frostStalled += 1;
  } else {
    growth = (1 / crop.days) * moistureFactor(plot, crop) * fertilityFactor(plot) * seasonGrowthFactor(crop, season);
  }
  plot.growth = Math.min(1, plot.growth + growth);
  plot.moisture = clampSoilPercent(plot.moisture - crop.thirst - evaporation);
  plot.fertility = clampSoilPercent(plot.fertility - 2);
  if (plot.moisture < 20 && stageOf(plot.growth) < 4) events.thirsty += 1;
  if (stageBefore < 4 && stageOf(plot.growth) === 4) events.ripened.push(crop.name);
  else if (stageOf(plot.growth) > stageBefore) events.grew += 1;
}

/** Expire orders whose deadline passed; replacements arrive with the morning. */
function expireOrders(state, events) {
  for (let i = 0; i < state.orders.length; i += 1) {
    if (state.orders[i].deadlineDay < state.day) {
      events.expired.push(state.orders[i].buyer);
      state.orders[i] = makeOrder(state);
    }
  }
}

/** The year-end report card: earnings, harvests, orders, and a grade. */
export function buildYearReport(state, yearEnded) {
  const score = state.stats.earned;
  const grade = score >= 3800 ? 'S — Almanac Master'
    : score >= 2800 ? 'A — Glasshouse Keeper'
    : score >= 1800 ? 'B — Steady Gardener'
    : score >= 900 ? 'C — Budding Grower'
    : 'D — The soil forgives';
  return {
    year: yearEnded,
    earned: state.stats.earned,
    harvested: state.stats.harvested,
    ordersFilled: state.stats.ordersFilled,
    planted: state.stats.planted,
    grade,
  };
}

/**
 * End the day: run the night, turn the calendar, refill the can, and return
 * the morning summary lines. After Winter's last day the year report opens;
 * the glasshouse keeps its soil (and its growing crops) into the next year.
 */
export function endDay(state) {
  const season = seasonOfDay(state.day);
  const weather = weatherForDay(state.seed, state.year, state.day);
  const events = { grew: 0, ripened: [], thirsty: 0, frostStalled: 0, expired: [] };
  for (const plot of state.plots) growPlotOvernight(state, plot, weather, season, events);

  const wasLastDay = state.day >= DAYS_PER_YEAR;
  state.day = wasLastDay ? 1 : state.day + 1;
  if (wasLastDay) state.year += 1;
  state.canWater = CAN_CAPACITY;
  state.gardener.atBarrel = false;
  if (wasLastDay) state.orders = [makeOrder(state), makeOrder(state)];
  else expireOrders(state, events);

  const lines = [];
  if (events.ripened.length > 0) lines.push(`Ripe and ready: ${[...new Set(events.ripened)].join(', ')}.`);
  if (events.grew > 0) lines.push(`${events.grew} crop(s) grew a stage overnight.`);
  if (events.thirsty > 0) lines.push(`${events.thirsty} bed(s) are thirsty — pale soil needs water.`);
  if (events.frostStalled > 0) lines.push(`Frost stalled ${events.frostStalled} crop(s). Only the kale grew.`);
  if (weather === 'rain') lines.push('Rain soaked every bed.');
  for (const buyer of events.expired) lines.push(`${buyer}’s order lapsed. A new one arrived.`);
  const newSeason = seasonOfDay(state.day);
  if (wasLastDay) lines.push(`A new year begins. The glasshouse kept its soil.`);
  else if (newSeason !== season) lines.push(`${SEASON_NAMES[newSeason]} arrives — check what it rewards.`);
  if (lines.length === 0) lines.push('A quiet night in the glasshouse.');

  state.daySummary = lines;
  state.message = `Day ${state.day} of ${SEASON_NAMES[newSeason]}. ${lines[0]}`;
  if (wasLastDay) {
    state.yearReport = buildYearReport(state, state.year - 1);
    state.screen = 'report';
    // The new year is graded on its own work; the soil carries over, the
    // scoreboard does not.
    state.stats = { earned: 0, planted: 0, harvested: 0, ordersFilled: 0, watered: 0 };
    state.harvestedDays = {};
  }
  return lines;
}
