// The overnight simulation: what the garden does while the gardener sleeps.
// Rain soaks every bed, sun drinks from them, crops grow by how wet, rich
// and in-season their soil is, resting plots recover, orders expire, and the
// calendar turns. Water and soil carry between days — that carry-over is the
// heart of the game, and this module is where it happens.

import { CROP_BY_ID, qualityStars, seasonGrowthFactor, stageOf } from './crop-catalogue.js';
import { DAYS_PER_YEAR, SEASON_NAMES, seasonOfDay } from './season-calendar.js';
import { weatherForDay } from './weather-forecast.js';
import { CAN_CAPACITY, beePairs, hasBeeSynergy } from './garden-state.js';
import { makeOrder } from './market-orders.js';
import { checkQuests, makeQuests } from './season-quests.js';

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
function growPlotOvernight(state, plot, index, weather, season, events) {
  if (weather === 'rain') plot.moisture = clampSoilPercent(plot.moisture + 35);
  const evaporation = 8 + (season === 'summer' && weather === 'sunny' ? 7 : 0);
  if (!plot.crop) {
    plot.moisture = clampSoilPercent(plot.moisture - evaporation);
    plot.fertility = clampSoilPercent(plot.fertility + 4);
    plot.freshWater = false;
    return;
  }
  const crop = CROP_BY_ID[plot.crop];
  const stageBefore = stageOf(plot.growth);
  let growth = 0;
  if (weather === 'frost' && !crop.hardy) {
    events.frostStalled += 1;
  } else {
    growth = (1 / crop.days) * moistureFactor(plot, crop) * fertilityFactor(plot) * seasonGrowthFactor(crop, season);
    // The day's small kindnesses compound: a fresh watering and a bee-worked
    // neighbour speed the night; ash aphids slow it until they are shooed.
    if (plot.freshWater) growth *= 1.25;
    if (hasBeeSynergy(state, index)) growth *= 1.15;
    if (plot.aphids) growth *= 0.6;
  }
  plot.freshWater = false;
  plot.growth = Math.min(1, plot.growth + growth);
  plot.moisture = clampSoilPercent(plot.moisture - crop.thirst - evaporation);
  plot.fertility = clampSoilPercent(plot.fertility - 2);
  if (plot.moisture < 20 && stageOf(plot.growth) < 4) events.thirsty += 1;
  if (stageBefore < 4 && stageOf(plot.growth) === 4) {
    plot.quality = qualityStars(plot.fertility);
    events.ripened.push(crop.name);
  } else if (stageOf(plot.growth) > stageBefore) events.grew += 1;
}

/**
 * Ash aphids drift in on still nights: at most one bed at a time, settling
 * on a growing crop (never a ripe one). They halve nothing — growth drops
 * to 60% until the gardener shoos them off with a click.
 */
function settleAphids(state, events) {
  if (state.plots.some((plot) => plot.aphids)) return;
  const eligible = state.plots
    .map((plot, i) => ({ plot, i }))
    .filter(({ plot }) => plot.crop && stageOf(plot.growth) >= 1 && stageOf(plot.growth) <= 3);
  if (eligible.length === 0) return;
  if (state.rng() >= 0.14) return;
  const pick = eligible[Math.floor(state.rng() * eligible.length)];
  pick.plot.aphids = true;
  events.aphids = CROP_BY_ID[pick.plot.crop].name;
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
  const events = { grew: 0, ripened: [], thirsty: 0, frostStalled: 0, expired: [], aphids: null };
  state.plots.forEach((plot, index) => growPlotOvernight(state, plot, index, weather, season, events));
  settleAphids(state, events);
  checkQuests(state);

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
  if (events.aphids) lines.push(`Ash aphids settled on the ${events.aphids} — click it to shoo them off.`);
  if (beePairs(state).length > 0) lines.push('Bees worked the melon–kale beds overnight (+15% growth).');
  for (const questLine of state.questLines ?? []) lines.push(questLine);
  state.questLines = [];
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
    state.stats = { earned: 0, planted: 0, harvested: 0, ordersFilled: 0, watered: 0, shooed: 0, composted: 0, threeStar: 0 };
    state.harvestedDays = {};
  }
  // The season turned: pin fresh quests against the (possibly reset)
  // scoreboard, so their baselines never point at last season's numbers.
  if (seasonOfDay(state.day) !== season) {
    state.quests = makeQuests(state);
    lines.push(`New ${SEASON_NAMES[seasonOfDay(state.day)]} quests are pinned beside the orders.`);
  }
  return lines;
}
