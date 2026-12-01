// Weather for the glasshouse year. Each day's weather is derived from a hash
// of (seed, year, day), so the three-day forecast on the calendar is always
// exact — the player plans around rain and frost instead of being ambushed
// by them. Rain waters every bed; frost stops all but the hardy kale.

import { seasonOfDay } from './season-calendar.js';

export const WEATHERS = {
  sunny: { name: 'Sunny', icon: '\u2600\uFE0F', note: 'soil dries fast' },
  cloudy: { name: 'Cloudy', icon: '\u2601\uFE0F', note: 'gentle day' },
  rain: { name: 'Rain', icon: '\uD83C\uDF27\uFE0F', note: '+water all beds' },
  frost: { name: 'Frost', icon: '\u2744\uFE0F', note: 'kale only grows' },
};

/** Small deterministic hash so a day's weather never changes once forecast. */
function hashDay(seed, year, day) {
  let h = (Math.imul(seed, 0x9e3779b1) ^ Math.imul(year, 0x85ebca6b) ^ Math.imul(day, 0xc2b2ae35)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** The weather of one day of one year, weighted by its season. */
export function weatherForDay(seed, year, day) {
  const season = seasonOfDay(day);
  const roll = hashDay(seed, year, day);
  if (season === 'winter') return roll < 0.34 ? 'frost' : roll < 0.55 ? 'rain' : roll < 0.8 ? 'cloudy' : 'sunny';
  if (season === 'autumn') return roll < 0.12 ? 'frost' : roll < 0.42 ? 'rain' : roll < 0.72 ? 'cloudy' : 'sunny';
  if (season === 'summer') return roll < 0.58 ? 'sunny' : roll < 0.78 ? 'cloudy' : 'rain';
  return roll < 0.3 ? 'rain' : roll < 0.62 ? 'sunny' : 'cloudy';
}

/** Today plus the next two days, wrapping into the next year at the seam. */
export function forecastFor(seed, year, day) {
  const out = [];
  for (let offset = 0; offset < 3; offset += 1) {
    const absolute = day + offset;
    out.push(weatherForDay(seed, year + Math.floor((absolute - 1) / 28), ((absolute - 1) % 28) + 1));
  }
  return out;
}
