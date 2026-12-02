// Market orders: the buyers who make planting a decision. Each order wants a
// set harvest by a deadline and pays double the shelf price, so the player
// weighs a safe quick radish against a melon planted for an order three
// days out. Orders favour the season's crops, which is how the almanac
// rewards planning ahead instead of planting whatever is in hand.

import { CROPS, CROP_BY_ID, sellPriceToday } from './crop-catalogue.js';
import { seasonOfDay } from './season-calendar.js';
import { checkQuests } from './season-quests.js';

export const BUYERS = [
  'Café Lumière',
  'The Ferry Café',
  'Madame Sorrel’s Kitchen',
  'Orchard Row Bakery',
  'The Night Market',
  'Bramble & Sons Grocers',
  'The Glasshouse Tea Room',
];

let nextOrderId = 1;

/** A new order for the current day: season crops are twice as likely. */
export function makeOrder(state) {
  const season = seasonOfDay(state.day);
  const weighted = [];
  for (const crop of CROPS) {
    weighted.push(crop);
    if (crop.bonusSeasons.includes(season)) weighted.push(crop);
  }
  const crop = weighted[Math.floor(state.rng() * weighted.length)];
  const qty = 2 + Math.floor(state.rng() * 3);
  const buyer = BUYERS[Math.floor(state.rng() * BUYERS.length)];
  const deadlineDay = Math.min(28, state.day + 3 + Math.floor(state.rng() * 3));
  const order = {
    id: nextOrderId,
    buyer,
    crop: crop.id,
    qty,
    pay: qty * sellPriceToday(crop, season) * 2,
    deadlineDay: Math.max(deadlineDay, Math.min(28, state.day + 2)),
  };
  nextOrderId += 1;
  return order;
}

/** How much of an order the basket already holds. */
export function orderProgress(state, order) {
  return Math.min(order.qty, state.harvest[order.crop]);
}

/** Deliver a fulfilled order: basket out, double pay in, a fresh order follows. */
export function deliverOrder(state, orderId) {
  const index = state.orders.findIndex((order) => order.id === orderId);
  if (index < 0) return { ok: false, message: 'That order is gone.', fx: 'deny' };
  const order = state.orders[index];
  const crop = CROP_BY_ID[order.crop];
  if (state.harvest[order.crop] < order.qty) {
    return { ok: false, message: `${order.buyer} wants ${order.qty} ${crop.name} — the basket holds ${state.harvest[order.crop]}.`, fx: 'deny' };
  }
  state.harvest[order.crop] -= order.qty;
  state.coins += order.pay;
  state.stats.earned += order.pay;
  state.stats.ordersFilled += 1;
  state.orders[index] = makeOrder(state);
  checkQuests(state);
  return { ok: true, message: `Delivered to ${order.buyer}: +${order.pay}c.`, fx: 'order', coins: order.pay };
}
