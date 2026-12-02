// The six crops of the glasshouse, each with its own schedule, thirst and
// favourite season. The catalogue is the game's whole economy in one table:
// fast cheap radishes against the slow Glass Melon jackpot, Moonbeans that
// feed the soil, Heartberries that fruit again after harvest, and Velvet
// Kale that shrugs off frost. Every other module reads crops from here.

export const CROPS = [
  {
    id: 'radish', name: 'Dawn Radish', days: 2, seedCost: 4, sellPrice: 5, yield: 2,
    bonusSeasons: ['spring'], hardSeason: 'winter', thirst: 16, hardy: false,
    regrowDays: 0, fertilityGift: 0, needsWet: false, color: '#e88ca0',
    blurb: 'Fast cash in two days.',
  },
  {
    id: 'moonbean', name: 'Moonbean', days: 3, seedCost: 7, sellPrice: 10, yield: 2,
    bonusSeasons: ['autumn'], hardSeason: 'summer', thirst: 20, hardy: false,
    regrowDays: 0, fertilityGift: 18, needsWet: false, color: '#5b5bd6',
    blurb: 'Feeds the soil it leaves.',
  },
  {
    id: 'heartberry', name: 'Heartberry', days: 4, seedCost: 10, sellPrice: 13, yield: 2,
    bonusSeasons: ['spring', 'summer'], hardSeason: 'winter', thirst: 22, hardy: false,
    regrowDays: 2, regrows: 2, fertilityGift: 0, needsWet: false, color: '#d6455b',
    blurb: 'Harvest, and it fruits again.',
  },
  {
    id: 'kale', name: 'Velvet Kale', days: 4, seedCost: 6, sellPrice: 11, yield: 2,
    bonusSeasons: ['winter'], hardSeason: 'summer', thirst: 14, hardy: true,
    regrowDays: 0, fertilityGift: 0, needsWet: false, color: '#7b4fa6',
    blurb: 'Laughs at frost.',
  },
  {
    id: 'pepper', name: 'Ember Pepper', days: 5, seedCost: 11, sellPrice: 19, yield: 2,
    bonusSeasons: ['summer', 'autumn'], hardSeason: 'winter', thirst: 26, hardy: false,
    regrowDays: 0, fertilityGift: 0, needsWet: false, color: '#e85d26',
    blurb: 'Loves a long drink.',
  },
  {
    id: 'melon', name: 'Glass Melon', days: 7, seedCost: 16, sellPrice: 42, yield: 1,
    bonusSeasons: ['summer'], hardSeason: 'winter', thirst: 30, hardy: false,
    regrowDays: 0, fertilityGift: 0, needsWet: true, color: '#9fd8d2',
    blurb: 'The jackpot — keep it wet.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((crop) => [crop.id, crop]));

/** Growth stage 0..4 (seed, sprout, young, budding, ripe) for a 0..1 progress. */
export function stageOf(growth) {
  if (growth >= 1) return 4;
  if (growth >= 0.7) return 3;
  if (growth >= 0.4) return 2;
  if (growth >= 0.15) return 1;
  return 0;
}

export const STAGE_NAMES = ['Seed', 'Sprout', 'Young plant', 'Budding', 'Ripe'];

/** Short stage words for the per-plot label bars drawn in the beds. */
export const STAGE_LABELS = ['Seed', 'Sprout', 'Young', 'Budding', 'RIPE'];

/** Short crop names that fit a 120px plot label bar beside the stage word. */
export const SHORT_NAMES = {
  radish: 'Radish',
  moonbean: 'Moonbean',
  heartberry: 'Heartberry',
  kale: 'Kale',
  pepper: 'Pepper',
  melon: 'Melon',
};

/**
 * Harvest quality from soil richness: rich beds ripen three-star crops.
 * Stars pay a small coin bonus at harvest, so composting before a crop
 * ripens is worth real money, not just looks.
 */
export function qualityStars(fertility) {
  if (fertility >= 75) return 3;
  if (fertility >= 50) return 2;
  return 1;
}

/** Coin bonus per harvested unit for a quality rating (1 star pays none). */
export function qualityBonusPerUnit(stars) {
  return (stars - 1) * 3;
}

/** Filled pips of five for the progress dots drawn under a plant. */
export function progressPips(growth) {
  if (growth >= 1) return 5;
  return 1 + Math.floor(growth * 4);
}

/** Sell price of one unit today: favourite-season harvests pay half as much again. */
export function sellPriceToday(crop, season) {
  return crop.bonusSeasons.includes(season) ? Math.round(crop.sellPrice * 1.5) : crop.sellPrice;
}

/** Growth speed multiplier from the season: favourites race, hard seasons crawl. */
export function seasonGrowthFactor(crop, season) {
  if (crop.bonusSeasons.includes(season)) return 1.3;
  if (crop.hardSeason === season) return 0.65;
  return 1;
}
