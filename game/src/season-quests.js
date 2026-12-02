// Season quests: three small contracts pinned beside the orders each
// season. They pay coins for the gardening the almanac already rewards —
// delivering orders, composting tired beds, shooing aphids — so a season
// has goals beyond the next harvest. Progress is read off the same stats
// the year report grades, snapshotted when the season turns.

import { SEASONS, seasonOfDay } from './season-calendar.js';

/** The quest pool: stat watched, target, coin reward, and the pinned label. */
export const QUEST_POOL = [
  { key: 'deliver', stat: 'ordersFilled', target: 2, reward: 40, label: 'Deliver 2 café orders' },
  { key: 'harvest', stat: 'harvested', target: 10, reward: 30, label: 'Harvest 10 crops' },
  { key: 'earn', stat: 'earned', target: 300, reward: 50, label: 'Earn 300c this season' },
  { key: 'plant', stat: 'planted', target: 12, reward: 25, label: 'Plant 12 seeds' },
  { key: 'water', stat: 'watered', target: 15, reward: 25, label: 'Water 15 beds' },
  { key: 'shoo', stat: 'shooed', target: 2, reward: 30, label: 'Shoo 2 aphid outbreaks' },
  { key: 'compost', stat: 'composted', target: 4, reward: 25, label: 'Compost 4 beds' },
  { key: 'star', stat: 'threeStar', target: 1, reward: 35, label: 'Harvest a ★★★ crop' },
];

/**
 * This season's three quests. The pool rotates two steps a season (and
 * three a year) so consecutive seasons ask for different work; each quest
 * snapshots its stat now, so progress counts only this season's gardening.
 */
export function makeQuests(state) {
  const seasonIndex = SEASONS.indexOf(seasonOfDay(state.day));
  const start = (seasonIndex * 2 + (state.year - 1) * 3) % QUEST_POOL.length;
  return [0, 1, 2].map((k) => {
    const def = QUEST_POOL[(start + k) % QUEST_POOL.length];
    return { ...def, base: state.stats[def.stat] ?? 0, done: false };
  });
}

/** How far a quest has come this season, clamped to its target. */
export function questProgress(state, quest) {
  return Math.max(0, Math.min(quest.target, (state.stats[quest.stat] ?? 0) - quest.base));
}

/**
 * Pay out every quest completed since the last check. Rewards land as
 * coins (not market earnings, so the year grade still measures selling);
 * completion lines queue on state.questLines for the message bar, the
 * floaters, and the morning report to announce.
 */
export function checkQuests(state) {
  const lines = [];
  for (const quest of state.quests ?? []) {
    if (quest.done) continue;
    if (questProgress(state, quest) >= quest.target) {
      quest.done = true;
      state.coins += quest.reward;
      lines.push(`Quest complete: ${quest.label} (+${quest.reward}c).`);
    }
  }
  if (lines.length > 0) state.questLines = [...(state.questLines ?? []), ...lines];
  return lines;
}
