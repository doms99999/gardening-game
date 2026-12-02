// The sidebar: the almanac calendar, the gardener's tools, the seed and
// harvest inventory, and the market orders. Every system the game simulates
// has a visible panel here — the calendar shows the season and the forecast,
// seed cards show each crop's schedule and favourite seasons, order cards
// show their progress — so the depth of the garden can be read at a glance.

import { CROPS, CROP_BY_ID, STAGE_NAMES, qualityStars, sellPriceToday, stageOf } from './crop-catalogue.js';
import { SEASON_NAMES, SEASON_NOTES, seasonOfDay } from './season-calendar.js';
import { WEATHERS, forecastFor, weatherForDay } from './weather-forecast.js';
import { CAN_CAPACITY, COMPOST_COST, basketValue, hasBeeSynergy } from './garden-state.js';
import { orderProgress } from './market-orders.js';
import { questProgress } from './season-quests.js';

const TOOLS = [
  { id: 'plant', name: 'Plant', icon: '\uD83C\uDF31', key: '1–6' },
  { id: 'water', name: 'Water', icon: '\uD83D\uDCA7', key: 'Q' },
  { id: 'harvest', name: 'Harvest', icon: '\uD83E\uDDFA', key: 'E' },
  { id: 'compost', name: 'Compost', icon: '\uD83C\uDF42', key: 'C' },
];

function seasonDots(crop) {
  return ['spring', 'summer', 'autumn', 'winter']
    .map((season) => (crop.bonusSeasons.includes(season) ? '\u25CF' : '\u25CB'))
    .join('');
}

function moistureWord(moisture) {
  return moisture >= 66 ? 'Wet' : moisture >= 33 ? 'Damp' : moisture >= 12 ? 'Dry' : 'Parched';
}

function fertilityWord(fertility) {
  return fertility >= 66 ? 'Rich' : fertility >= 33 ? 'Fair' : fertility >= 12 ? 'Tired' : 'Spent';
}

/** Tooltip HTML for a plot: crop, stage, soil, and time to harvest. */
export function plotTooltipHtml(state, index) {
  const plot = state.plots[index];
  const soil = `Soil: ${moistureWord(plot.moisture).toLowerCase()} (${Math.round(plot.moisture)}%), ${fertilityWord(plot.fertility).toLowerCase()} (${Math.round(plot.fertility)}%)`;
  if (!plot.crop) {
    return `<strong>Empty plot</strong><br>${soil}<br>Plant a seed, or let it rest and recover.`;
  }
  const crop = CROP_BY_ID[plot.crop];
  const stage = stageOf(plot.growth);
  const eta = stage === 4 ? 'Ready to harvest!' : `About ${Math.max(1, Math.ceil((1 - plot.growth) * crop.days))} day(s) to ripe`;
  const regrow = plot.regrowing ? '<br>Fruiting again after its last pick.' : '';
  const extras = [];
  if (plot.aphids) extras.push('ASH APHIDS: growth at 60% — click to shoo.');
  if (hasBeeSynergy(state, index)) extras.push('Bees at work: +15% growth (melon–kale pair).');
  if (plot.freshWater) extras.push('Freshly watered: +25% growth tonight.');
  if (stage === 4) extras.push(`Quality ${'★'.repeat(plot.quality > 0 ? plot.quality : qualityStars(plot.fertility))} from this soil.`);
  const extra = extras.length > 0 ? `<br>${extras.join('<br>')}` : '';
  return `<strong>${crop.name}</strong> — ${STAGE_NAMES[stage]}<br>${soil}<br>${eta}${regrow}${extra}`;
}

/**
 * The inspector chip: the selected bed's vital signs in one line — stage,
 * moisture, soil, days to ripe, and any live system (bees, aphids, fresh
 * water, quality) acting on it.
 */
function renderInspector(state) {
  const index = state.cursor;
  const plot = state.plots[index];
  let html;
  if (!plot.crop) {
    html = `<strong>▸ Fallow bed</strong> · ${Math.round(plot.moisture)}% ${moistureWord(plot.moisture).toLowerCase()} · ${fertilityWord(plot.fertility)} soil · resting +4/d`;
  } else {
    const crop = CROP_BY_ID[plot.crop];
    const stage = stageOf(plot.growth);
    const eta = stage === 4 ? 'ripe now' : `${Math.max(1, Math.ceil((1 - plot.growth) * crop.days))}d left`;
    const badges = [];
    if (plot.aphids) badges.push('<span class="badge-aphid">ASH APHIDS — click to shoo</span>');
    if (hasBeeSynergy(state, index)) badges.push('<span class="badge-bee">BEE SYNERGY +15%</span>');
    if (plot.freshWater) badges.push('<span class="badge-fresh">FRESH +25%</span>');
    if (weatherForDay(state.seed, state.year, state.day) === 'frost') {
      badges.push(`<span class="badge-frost">${crop.hardy ? 'FROST — hardy, grows on' : stage === 4 ? 'FROST — ripe, pick it' : 'FROST — stalled tonight'}</span>`);
    }
    if (stage === 4) badges.push(`<span class="badge-stars">${'★'.repeat(plot.quality > 0 ? plot.quality : qualityStars(plot.fertility))}</span>`);
    html = `<strong>▸ ${crop.name}</strong> · ${stage + 1}/5 ${STAGE_NAMES[stage]} · ${Math.round(plot.moisture)}% ${moistureWord(plot.moisture).toLowerCase()} · ${eta}` +
      (badges.length > 0 ? `<br>${badges.join(' ')}` : '');
  }
  document.getElementById('inspector-chip').innerHTML = html;
}

const SEASON_GROUP_NOTES = {
  spring: 'radish & berry race',
  summer: 'melon & pepper pay',
  autumn: 'moonbeans feed soil',
  winter: 'kale carries on',
};

function renderCalendar(state) {
  const groups = document.getElementById('calendar-groups');
  const forecast = forecastFor(state.seed, state.year, state.day);
  let html = '';
  for (const season of ['spring', 'summer', 'autumn', 'winter']) {
    const firstDay = ['spring', 'summer', 'autumn', 'winter'].indexOf(season) * 7 + 1;
    let cells = '';
    for (let day = firstDay; day < firstDay + 7; day += 1) {
      const classes = ['cal-cell', season];
      if (day < state.day) classes.push('past');
      if (day === state.day) classes.push('today');
      let wx = '';
      const offset = day - state.day;
      if (offset >= 0 && offset < 3) wx = `<span class="cal-wx">${WEATHERS[forecast[offset]].icon}</span>`;
      const harvested = state.harvestedDays[day] ? '<span class="cal-harvest">&#10003;</span>' : '';
      cells += `<div class="${classes.join(' ')}" title="Day ${day} — ${SEASON_NAMES[season]}">${day}${harvested}${wx}</div>`;
    }
    html += `<div class="cal-group"><div class="cal-group-name">${SEASON_NAMES[season].toUpperCase()} <span class="cal-group-note">${SEASON_GROUP_NOTES[season]}</span></div><div class="cal-group-days">${cells}</div></div>`;
  }
  groups.innerHTML = html;
  const line = document.getElementById('forecast-line');
  line.innerHTML = forecast
    .map((key, i) => {
      const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : 'Day after';
      return `<div class="forecast-chip"><span class="wx-icon">${WEATHERS[key].icon}</span> ${label} ${WEATHERS[key].name}<br><span class="wx-note">${WEATHERS[key].note}</span></div>`;
    })
    .join('');
}

function renderTools(state) {
  const wrap = document.getElementById('tool-buttons');
  wrap.innerHTML = TOOLS.map(
    (tool) => `<button type="button" class="tool-button${state.tool === tool.id ? ' selected' : ''}" data-action="tool" data-tool="${tool.id}" title="${tool.name} (key ${tool.key})"><span class="tool-icon">${tool.icon}</span> ${tool.name}</button>`,
  ).join('');
  const crop = CROP_BY_ID[state.selectedSeed];
  const price = sellPriceToday(crop, seasonOfDay(state.day));
  const bonus = price > crop.sellPrice ? ` <span class="season-bonus">+50%</span>` : '';
  document.getElementById('seed-card').innerHTML =
    `<strong>${crop.name}</strong> — ${crop.days}d · ${price}c${bonus} · <span class="season-dots">${seasonDots(crop)}</span> SpSuAuWi<br>` +
    `<em>${crop.blurb}</em> Thirst ${crop.thirst}/day.${crop.regrowDays ? ` Regrows ${crop.regrows}× every ${crop.regrowDays}d.` : ''}`;
  const drops = Array.from({ length: CAN_CAPACITY }, (_, i) => (i < state.canWater ? '\uD83D\uDCA7' : '\u25CB')).join(' ');
  document.getElementById('can-meter').innerHTML =
    `Watering can <span class="can-drops">${drops}</span> ${state.canWater}/${CAN_CAPACITY}` +
    (state.canWater === 0 ? ' — refill at the barrel (R)' : '');
  renderInspector(state);
}

function renderInventory(state) {
  const season = seasonOfDay(state.day);
  document.getElementById('basket-value').textContent = `BASKET ${basketValue(state)}c`;
  const head = `<div class="crop-head"><span style="width:14px"></span><span style="width:96px">CROP</span><span style="width:100px;text-align:center">SEEDS</span><span style="flex:1;text-align:center">BASKET</span></div>`;
  const rows = CROPS.map((crop, i) => {
    const selected = state.selectedSeed === crop.id && state.tool === 'plant' ? ' selected' : '';
    const basket = state.harvest[crop.id];
    const price = sellPriceToday(crop, season);
    const bonus = price > crop.sellPrice ? ' <span class="season-bonus">+50%</span>' : '';
    return `<div class="crop-row${selected}" data-action="seed" data-crop="${crop.id}" title="Plant ${crop.name} (key ${i + 1})">` +
      `<span class="crop-chip" style="background:${crop.color}"></span>` +
      `<span class="row-name">${crop.name}<span class="row-meta">${crop.days}d · ${crop.seedCost}c → ${price}c${bonus}</span></span>` +
      `<span class="row-count">${state.seeds[crop.id]}</span>` +
      `<button type="button" class="row-button" data-action="buy" data-crop="${crop.id}" ${state.coins < crop.seedCost ? 'disabled' : ''}>Buy</button>` +
      `<button type="button" class="row-button" data-action="buy5" data-crop="${crop.id}" ${state.coins < crop.seedCost * 5 ? 'disabled' : ''}>+5</button>` +
      `<span class="row-count">${basket}</span>` +
      `<button type="button" class="row-button" data-action="sell" data-crop="${crop.id}" ${basket <= 0 ? 'disabled' : ''}>Sell ${basket > 0 ? `${basket * price}c` : ''}</button></div>`;
  }).join('');
  document.getElementById('crop-rows').innerHTML = head + rows;
}

function renderOrders(state) {
  document.getElementById('order-cards').innerHTML = state.orders
    .map((order) => {
      const crop = CROP_BY_ID[order.crop];
      const have = orderProgress(state, order);
      const ready = have >= order.qty;
      const daysLeft = order.deadlineDay - state.day;
      const pct = Math.round((have / order.qty) * 100);
      const shortBy = order.qty - have;
      return `<div class="order-card${ready ? ' ready' : ' short'}">` +
        `<span class="order-pay">${order.pay}c</span>` +
        `<span class="order-buyer">${order.buyer}</span><br>` +
        `<span class="order-want">${order.qty} × ${crop.name}</span> by Day ${order.deadlineDay}` +
        `<div class="order-progress"><div style="width:${pct}%"></div></div>` +
        (ready ? `<button type="button" class="deliver-button" data-action="deliver" data-order="${order.id}">Deliver ${order.pay}c</button>` : '') +
        `<span class="order-count">${have}/${order.qty}</span>` +
        `<span class="order-meta">${ready ? 'ready — pays double' : `${shortBy} short · ${daysLeft <= 0 ? 'due today!' : `${daysLeft} day(s) left`} · pays double`}</span>` +
        `</div>`;
    })
    .join('');
}

/** The season's three quests: label, progress bar, and the coins they pay. */
function renderQuests(state) {
  const season = seasonOfDay(state.day);
  const quests = state.quests ?? [];
  const done = quests.filter((quest) => quest.done).length;
  document.getElementById('quests-title').innerHTML =
    `Season Quests · ${SEASON_NAMES[season]} <span class="quest-count">${done}/3 done</span>`;
  document.getElementById('quest-rows').innerHTML = quests
    .map((quest) => {
      const progress = questProgress(state, quest);
      const pct = Math.round((progress / quest.target) * 100);
      return `<div class="quest-row${quest.done ? ' done' : ''}">` +
        `<span class="quest-label">${quest.done ? '✓ ' : ''}${quest.label}</span>` +
        `<span class="quest-bar"><span style="width:${pct}%"></span></span>` +
        `<span class="quest-meta">${progress}/${quest.target} · ${quest.reward}c</span></div>`;
    })
    .join('');
}

/** Refresh every panel from the state. Called after each action, not per frame. */
export function renderHud(state) {
  const season = seasonOfDay(state.day);
  const weather = WEATHERS[weatherForDay(state.seed, state.year, state.day)];
  document.getElementById('day-readout').innerHTML =
    `<span class="day-big">${SEASON_NAMES[season]} · Day ${state.day}/28</span><br>` +
    `<span class="day-small">Year ${state.year} · ${weather.icon} ${weather.name} today</span>`;
  document.getElementById('calendar-strip').title = SEASON_NOTES[season];
  document.getElementById('coin-readout').textContent = `\uD83E\uDE99 ${state.coins}c`;
  document.getElementById('message-bar').textContent = state.message;
  document.getElementById('status').textContent = state.message;
  renderCalendar(state);
  renderTools(state);
  renderInventory(state);
  renderQuests(state);
  renderOrders(state);
}

/** Wire sidebar buttons through one delegated listener. */
export function attachHudActions(actions) {
  document.getElementById('sidebar').addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const { action, crop, tool, order } = target.dataset;
    if (action === 'tool') actions.setTool(tool);
    else if (action === 'seed') actions.selectSeed(crop);
    else if (action === 'buy') actions.buy(crop, 1);
    else if (action === 'buy5') actions.buy(crop, 5);
    else if (action === 'sell') actions.sell(crop);
    else if (action === 'deliver') actions.deliver(Number(order));
  });
}

