import {dungeonDay} from './dungeon-rules.js';

const DROP_CHANCE = 0.1;
const DAILY_LIMIT = 3;
const MAX_MISSES = 7;
const questCategories = [undefined, 'bounty', 'east_key', 'east_hunt', 'east_super', 'north_key'];

export const emptyCrimsonFarm = () => ({day:null, drops:0, misses:0});

export function normalizeCrimsonFarm(value = emptyCrimsonFarm()) {
  const validDay = day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;
  const inRange = (number, max) => Number.isInteger(number) && number >= 0 && number <= max;
  if (!value || !inRange(value.drops, DAILY_LIMIT) || !inRange(value.misses, MAX_MISSES) ||
      (value.day === null ? value.drops || value.misses : !validDay(value.day))) {
    throw Error('Tiến trình rơi Crimson Prisma không hợp lệ.');
  }
  return {day:value.day, drops:value.drops, misses:value.misses};
}

function farmState(campaign, now) {
  const state = normalizeCrimsonFarm(campaign.crimsonFarm);
  const day = dungeonDay(now);
  if (!state.day || day > state.day) return {...state, day, drops:0};
  return state;
}

export function canDropCrimson(encounter) {
  return Boolean(encounter && !encounter.travelerStory && !encounter.trialId &&
    encounter.rewardPolicy !== 'none' && questCategories.includes(encounter.category));
}

export function prepareCrimsonFarmRoll(campaign, battle, encounter, now) {
  if (!canDropCrimson(encounter)) return;
  const state = farmState(campaign, now);
  if (state.drops >= DAILY_LIMIT || state.misses === MAX_MISSES || battle.crimsonFarmRoll !== undefined) return;
  const value = (battle.crimsonRewardRandom ?? Math.random)();
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw Error('Nguồn thưởng không hợp lệ.');
  battle.crimsonFarmRoll = value;
}

export function settleCrimsonFarm(campaign, battle, encounter, now) {
  if (!canDropCrimson(encounter)) return 0;
  const state = farmState(campaign, now);
  if (state.drops >= DAILY_LIMIT) return 0;
  prepareCrimsonFarmRoll(campaign, battle, encounter, now);
  const dropped = state.misses === MAX_MISSES || battle.crimsonFarmRoll < DROP_CHANCE;
  if (dropped) state.drops += 1;
  state.misses = dropped ? 0 : state.misses + 1;
  campaign.crimsonFarm = state;
  return dropped ? 1 : 0;
}
