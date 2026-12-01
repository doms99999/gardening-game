// The 28-day almanac year: four seasons of seven days each. The calendar is
// the game's planning surface — it names the season, tints each week, and
// (with weather-forecast.js) shows what the next three days will bring, so
// planting is always a choice about the season, not just about today.

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const SEASON_NAMES = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;

/** Season key for a day of the year (1..28). */
export function seasonOfDay(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON)];
}

/** Day within its season, 1..7. */
export function dayOfSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Sky colours per season: [top, horizon, glass tint] for the scene renderer. */
export const SEASON_SKIES = {
  spring: ['#8fd0e8', '#e6f6da', 'rgba(205,232,216,0.16)'],
  summer: ['#5db9e8', '#fdf3c0', 'rgba(160,225,255,0.13)'],
  autumn: ['#e8a56b', '#fdeecb', 'rgba(255,205,150,0.15)'],
  winter: ['#a8c4de', '#eef4fa', 'rgba(200,225,255,0.20)'],
};

/** One-line almanac note for a season, shown under the calendar. */
export const SEASON_NOTES = {
  spring: 'Radishes and Heartberries race. Plant for the summer orders.',
  summer: 'Peppers and Glass Melons pay best. Keep the beds drinking.',
  autumn: 'Moonbeans feed tired soil. Frost starts to visit.',
  winter: 'Velvet Kale carries the glasshouse. Rest the other beds.',
};
