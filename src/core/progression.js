import {grantStoryGearSlots} from './gear-slots.js';
import {enhancementBonuses} from './character-enhancement.js';
import {normalizeGodLedger} from './imprisoned-rewards.js';
import {normalizeBestiary,legacyBestiary} from './bestiary.js';
import {preparedMpDiscount} from './merchant-support.js';
import {normalizeHomeScene} from './home-scenes.js';
import {storySkillRankFloors} from './story-skill-mastery.js';
import {normalizeRevelations} from './moonlight-revelation.js';
import {emptyTournamentState,normalizeTournamentState} from './tournament-session.js';
import {preparedTeamAuras} from './knight-passives.js';
import {grantTrialMilestones} from './unrecorded-rewards.js';
import {normalizeTrialLedger} from './unrecorded-trials.js';
import {emptyArenaProgress,normalizeArenaProgress} from './arena-progression.js';
import {emptyChronicleState,normalizeChronicleState} from './chronicle-state.js';
import {applySpecialLoadout} from './exclusive-loadout.js';
import {validateCharacterSkillRanks,skillRules} from './skill-rules.js';
import {normalizeLevelState,allocationBonuses,levelCap} from './leveling.js';
import {gearItemStatBonuses} from './gear-rules.js';
import {normalizeTrainingCharges} from './training-charges.js';
import {exclusiveStatModifiers} from './exclusive-hooks.js';
import {emptyShopDaily,normalizeShopDaily} from './shop-daily.js';
import {emptyDailyCommissions,normalizeDailyCommissions} from './daily-commissions.js';
import {emptyCrimsonFarm,normalizeCrimsonFarm} from './crimson-farm.js';
import {emptyCoreCommerce,normalizeCoreCommerce} from './prisma-core.js';
import { isValidParty } from "./party.js";
import { effectiveStat } from "./combat-math.js";
import { teamBonusesFor } from "./team-bonuses.js";
import { assertOwnedParty } from "./ownership.js";
import { economyRules, validateGear } from "./economy.js";
import { equippedGear, assertValidEquipment } from "./equipment.js";
import { grantEligibleUpgrades } from "./story-events.js";
import { normalizeGachaState } from "./gacha-state.js";
import { normalizeDungeonDaily } from "./dungeon-rules.js";
import { emptyBlacksmithState, normalizeBlacksmithState, equippedExclusive } from "./blacksmith-state.js";
import { emptyMirage, normalizeMirage } from './mirage.js';
import { emptyIllusionState, normalizeIllusionState } from './legacy-illusion-state.js';
export { grantEligibleUpgrades, completeStoryEvent } from "./story-events.js";

export const SAVE_VERSION = 3;

export function createCampaign(content) {
  return {
    version: SAVE_VERSION,
    bestiary:[],
    unrecordedLedger:normalizeTrialLedger(),imprisonedLedger:normalizeGodLedger(),
    honor:0,arenaProgress:emptyArenaProgress(),
    recruitmentTickets:0,xpBooksGreen:0,xpBooksBlue:0,xpBooksPurple:0,levelProgressionVersion:1,limitBreakStones:0,sweepTickets:0,trainingCharges:{charges:9,lastSlot:null},dungeonClearedDifficulties:{},
    party: ["arthur", "iris", "elaine", "garrek"],
    homeScene:'tavern',moonlightRevelations:{},
    characters: Object.fromEntries(
      Object.keys(content.characters).map((id) => [
        id,
        { level: 1, xp:0, allocations:{}, limitBreakRank:0, skillRanks:{}, upgradeIds: [] },
      ]),
    ),
    storyFlags: [],
    victories: 0,
    claimedFirstClearRewards: [],
    unlockedCharacterIds: [...economyRules(content).starterCharacters],
    coins: 0,
    prisma: 0,
    crimsonPrisma: 0,
    prismaCore: 0,
    coreCommerce: emptyCoreCommerce(),
    crimsonFarm: emptyCrimsonFarm(),
    recruitmentShards: 0,
    gear: [],
    equipment: {},
    extraGearSlots: {},
    gacha: { rateUpMileage:0,totalPulls: 0, pity: {}, lastSummon: null },
    dungeonDaily: { day: null, clears: {} },
    dailyCommissions: emptyDailyCommissions(),
    shopDaily: emptyShopDaily(),
    chronicles:emptyChronicleState(),
    tournaments:emptyTournamentState(),
    mirage: emptyMirage(),
    illusion: emptyIllusionState(),
    ...emptyBlacksmithState(),
  };
}

export function resolveCharacter(content, campaign, characterId) {
  const base = content.characters[characterId];
  const state = campaign.characters[characterId];
  if (!base || !state) throw new Error(`Unknown character ${characterId}`);
  const character = structuredClone(base);
  character.formationSlot=Math.max(0,campaign.party.indexOf(characterId));
  const upgrades = state.upgradeIds
    .map((id) => content.upgrades[id])
    .filter(Boolean)
    .sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id),
    );
  for (const upgrade of upgrades) {
    if (upgrade.characterId !== characterId)
      throw new Error(`Upgrade ${upgrade.id} belongs to another character`);
    for (const change of upgrade.changes) {
      if (
        change.type === "unlock_ability" &&
        !character.abilities.includes(change.ability)
      )
        character.abilities.push(change.ability);
      if (change.type === "replace_ability")
        character.abilities = character.abilities.map((id) =>
          id === change.from ? change.to : id,
        );
      if (change.type === "resource_max")
        character.resources[change.resource].max = change.max;
      if (change.type === "set_passive")
        character.passive = structuredClone(change.passive);
    }
  }
  character.moonlightRevelationEnabled=campaign.moonlightRevelations?.[characterId]?.enabled===true;
  character.skillRanks=structuredClone(state.skillRanks??{});character.skillProgression=structuredClone(skillRules(content));
  character.storySkillRankCaps=storySkillRankFloors(content,state);
  for(const[line,rank]of Object.entries(character.storySkillRankCaps))character.skillRanks[line]=Math.max(character.skillRanks[line]??1,rank);
  character.level=state.level;character.levelCap=levelCap(state,content);character.xp=state.xp;character.limitBreakRank=state.limitBreakRank;
  const enhancement=state.enhancement?enhancementBonuses(state):null;
  if(enhancement){
    for(const [key,value] of Object.entries(enhancement.flat))character.stats[key]+=value;
    character.enhancementModifiers=enhancement.percent;
    character.enhancementEffects=enhancement.special;
  }
  character.levelBonuses=allocationBonuses(content,state);
  for(const[key,n]of Object.entries(character.levelBonuses))character.stats[key]+=n;
  const gear = equippedGear(campaign, characterId);
  if (gear.length) {
    character.equippedGearIds = gear.map((item) => item.id);
    character.gearBonuses = {};
    for (const item of gear)
      for (const [key, amount] of Object.entries(gearItemStatBonuses(content,item,character.affiliation)))
        character.gearBonuses[key] = (character.gearBonuses[key] ?? 0) + amount;
    for (const [key, amount] of Object.entries(character.gearBonuses))
      character.stats[key] += amount;
  }
  character.gearEffects=gear.filter(item=>item.effectId).map(item=>structuredClone(content.gearEffects[item.effectId]));
  const exclusive = equippedExclusive(campaign, content, characterId);
  if (exclusive) {
    character.exclusiveGear = structuredClone(exclusive);
    character.exclusiveBonuses = { [exclusive.statKey]: exclusive.statValue };
    character.stats[exclusive.statKey] += exclusive.statValue;
    const modifiers=exclusiveStatModifiers(character);if(Object.keys(modifiers).length)character.exclusiveModifiers=modifiers;
  }
  const team = teamBonusesFor(content, campaign, characterId);
  character.teamBonuses = team.bonuses;
  character.teamBonusSources = team.sources;
  for (const [key, amount] of Object.entries(team.bonuses))
    character.stats[key] += amount;
  applySpecialLoadout(content,campaign,character);
  character.teamMpCostReduction=preparedMpDiscount(content,campaign,characterId);
  if(campaign.party.includes(characterId))character.teamAuraModifiers=preparedTeamAuras(content,campaign);
  const conditionalStats=character.gearConditionalBonuses?['attack','magic']:[];
  const nativeStats=['mp_stat_conversion','defense_average_conversion'].includes(character.passive?.type)?[character.passive.toStat]:character.passive?.type==='formation_stance'?Object.keys(character.passive[(character.formationSlot%2===0?'odd':'even')].modifiers):[];
  const enhancedStats=Object.keys(enhancement?.percent??{});
  if (enhancedStats.length || conditionalStats.length || nativeStats.length || ["stat_boost","stat_conversion"].includes(character.passive?.type) || character.exclusiveModifiers || character.exclusiveTeamModifiers || Object.keys(character.teamAuraModifiers??{}).length || character.passive?.baseStatBonuses) {
    character.baseStats = structuredClone(character.stats);
    for (const key of new Set([...enhancedStats,...conditionalStats,...nativeStats,...Object.keys(character.teamAuraModifiers??{}),...Object.keys(character.passive?.baseStatBonuses??{}),...Object.keys(character.passive?.type === "stat_boost" ? character.passive.modifiers : {}), ...Object.keys(character.exclusiveModifiers ?? {}), ...Object.keys(character.exclusiveTeamModifiers ?? {}), ...(character.passive?.type === "stat_conversion" ? [character.passive.toStat] : [])]))
      character.stats[key] = effectiveStat(character, key);
    if(enhancement?.percent.maxMp)character.stats.maxMp=Math.floor(character.stats.maxMp+1e-9);
    if(enhancement?.percent.maxHp)character.stats.maxHp=Math.floor(character.stats.maxHp*(1+enhancement.percent.maxHp)+1e-9);
  }
  return character;
}

// Battle HP, cooldowns and temporary statuses deliberately never enter the campaign save.
export function serializeCampaign(campaign) {
  const {
    version,
    party,
    characters,
    storyFlags,
    victories,
    unlockedCharacterIds,
    coins,
    prisma = 0,
    recruitmentShards,
    gear,
    gacha,
    equipment = {},
    extraGearSlots = {},
    claimedFirstClearRewards = [],
  } = campaign;
  return JSON.stringify({
    bestiary:campaign.bestiary??[],
    homeScene:normalizeHomeScene(campaign.homeScene),moonlightRevelations:campaign.moonlightRevelations??{},
    recruitmentTickets:campaign.recruitmentTickets??0,xpBooksGreen:campaign.xpBooksGreen??0,xpBooksBlue:campaign.xpBooksBlue??0,xpBooksPurple:campaign.xpBooksPurple??0,levelProgressionVersion:1,limitBreakStones:campaign.limitBreakStones??0,sweepTickets:campaign.sweepTickets??0,trainingCharges:campaign.trainingCharges??{charges:9,lastSlot:null},dungeonClearedDifficulties:campaign.dungeonClearedDifficulties??{},
    unrecordedLedger:normalizeTrialLedger(campaign.unrecordedLedger),imprisonedLedger:normalizeGodLedger(campaign.imprisonedLedger),
    honor:campaign.honor??0,arenaProgress:campaign.arenaProgress??emptyArenaProgress(),
    version,
    party,
    characters,
    storyFlags,
    victories,
    unlockedCharacterIds,
    coins,
    prisma,
    crimsonPrisma: campaign.crimsonPrisma ?? 0,
    prismaCore: campaign.prismaCore ?? 0,
    coreCommerce: normalizeCoreCommerce(campaign.coreCommerce),
    crimsonFarm: normalizeCrimsonFarm(campaign.crimsonFarm),
    recruitmentShards,
    gear,
    gacha,
    equipment,
    extraGearSlots,
    claimedFirstClearRewards,
    dungeonDaily: campaign.dungeonDaily ?? { day: null, clears: {} },
    dailyCommissions: normalizeDailyCommissions(campaign.dailyCommissions),
    shopDaily: normalizeShopDaily(campaign.shopDaily),
    prismaFragments: campaign.prismaFragments ?? 0,
    originalPrisma: campaign.originalPrisma ?? 0,
    blueprints:campaign.blueprints===undefined?0:campaign.blueprints,unlockedExclusiveRecipes:campaign.unlockedExclusiveRecipes===undefined?[]:campaign.unlockedExclusiveRecipes,
    exclusiveGear: campaign.exclusiveGear ?? [],
    equippedExclusiveGear: campaign.equippedExclusiveGear ?? {},
    pendingReforge: campaign.pendingReforge ?? null,
    blacksmithRevision: campaign.blacksmithRevision ?? 0,
    craftedGearSerial: campaign.craftedGearSerial ?? 0,
    tobinCraftCount:campaign.tobinCraftCount??0,
    pendingGearReforge: campaign.pendingGearReforge ?? null,
    mirage: campaign.mirage ?? emptyMirage(),
    illusion: campaign.illusion ?? emptyIllusionState(),
    chronicles:campaign.chronicles??emptyChronicleState(),
    tournaments:campaign.tournaments??emptyTournamentState(),
  });
}

export function deserializeCampaign(raw, content) {
  const input = JSON.parse(raw);
  // Future schema changes belong here as explicit version-to-version migrations.
  if (!input || ![1, 2, SAVE_VERSION].includes(input.version))
    throw new Error("Phiên bản save chưa được hỗ trợ.");
  if (!isValidParty(input.party, content.characters))
    throw new Error("Đội hình trong save không hợp lệ.");
  if (
    !Array.isArray(input.storyFlags) ||
    input.storyFlags.some((flag) => typeof flag !== "string")
  )
    throw new Error("Mốc truyện trong save không hợp lệ.");
  if (!Number.isSafeInteger(input.victories) || input.victories < 0)
    throw new Error("Tiến trình trong save không hợp lệ.");
  if (
    !input.characters ||
    typeof input.characters !== "object" ||
    Array.isArray(input.characters)
  )
    throw new Error("Tiến trình nhân vật trong save không hợp lệ.");
  const result = createCampaign(content);
  result.unrecordedLedger=normalizeTrialLedger(input.unrecordedLedger);result.imprisonedLedger=normalizeGodLedger(input.imprisonedLedger);
  const honor=input.honor??0;if(!Number.isSafeInteger(honor)||honor<0)throw Error('Danh Dự không hợp lệ.');result.honor=honor;result.arenaProgress=normalizeArenaProgress(input.arenaProgress,content);
  if(input.levelProgressionVersion!==undefined&&input.levelProgressionVersion!==1)throw Error("Phiên bản tiến trình không hợp lệ.");
  for(const key of ["recruitmentTickets","limitBreakStones","sweepTickets","xpBooksGreen","xpBooksBlue","xpBooksPurple"]){const value=input[key]===undefined?0:input[key];if(!Number.isSafeInteger(value)||value<0)throw Error("Vật phẩm tiến trình không hợp lệ.");result[key]=value;}
  result.trainingCharges=normalizeTrainingCharges(input.trainingCharges);
  const cleared=input.dungeonClearedDifficulties===undefined?{}:input.dungeonClearedDifficulties;if(!cleared||typeof cleared!=="object"||Array.isArray(cleared))throw Error("Tiến trình quét không hợp lệ.");
  for(const[id,list]of Object.entries(cleared)){if(!content.dungeons[id]||!Array.isArray(list)||new Set(list).size!==list.length||list.some(key=>!content.dungeons[id].difficulties.some(d=>d.id===key&&d.enabled)))throw Error("Mức hầm ngục đã vượt không hợp lệ.");}result.dungeonClearedDifficulties=structuredClone(cleared);
  result.illusion = normalizeIllusionState(input.illusion);
  result.dailyCommissions = normalizeDailyCommissions(input.dailyCommissions);
  result.crimsonFarm = normalizeCrimsonFarm(input.crimsonFarm);
  result.coreCommerce = normalizeCoreCommerce(input.coreCommerce);
  result.shopDaily = normalizeShopDaily(input.shopDaily);
  result.dungeonDaily = normalizeDungeonDaily(input.dungeonDaily, content);
  result.party = [...input.party];
  result.storyFlags = [...new Set(input.storyFlags)];
  result.victories = input.victories;
  if (input.version === 1) {
    // v1 had no ownership. Retain story progress, but only starter characters remain playable.
    result.party = input.party.map((id) =>
      result.unlockedCharacterIds.includes(id) ? id : null,
    );
    if (!result.party.some(Boolean))
      result.party = [...createCampaign(content).party];
    result.coins = input.victories * economyRules(content).legacyVictoryCoins;
    if (!Number.isSafeInteger(result.coins))
      throw new Error("Số coin chuyển đổi vượt giới hạn.");
  } else {
    const ids = input.unlockedCharacterIds;
    if (
      !Array.isArray(ids) ||
      new Set(ids).size !== ids.length ||
      ids.some(
        (id) =>
          typeof id !== "string" || !Object.hasOwn(content.characters, id),
      ) ||
      economyRules(content).starterCharacters.some((id) => !ids.includes(id))
    )
      throw new Error("Nhân vật đã mở khóa không hợp lệ.");
    result.unlockedCharacterIds = [...ids];
    assertOwnedParty(result);
    for (const key of ["coins", "recruitmentShards"]) {
      if (!Number.isSafeInteger(input[key]) || input[key] < 0)
        throw new Error(`Số dư ${key} không hợp lệ.`);
      result[key] = input[key];
    }
    const prisma = input.prisma === undefined ? 0 : input.prisma;
    if (!Number.isSafeInteger(prisma) || prisma < 0)
      throw new Error("Số dư Prisma không hợp lệ.");
    result.prisma = prisma;
    const crimson = input.crimsonPrisma === undefined ? 0 : input.crimsonPrisma;
    if (!Number.isSafeInteger(crimson) || crimson < 0) throw Error('Số dư Crimson Prisma không hợp lệ.');
    result.crimsonPrisma = crimson;
    const cores = input.prismaCore === undefined ? 0 : input.prismaCore;
    if (!Number.isSafeInteger(cores) || cores < 0) throw Error('Số dư Prisma Core không hợp lệ.');
    result.prismaCore = cores;
    if (
      !Number.isSafeInteger(input.gacha?.totalPulls) ||
      input.gacha.totalPulls < 0
    )
      throw new Error("Số lượt quay không hợp lệ.");
    const mileage=input.gacha.rateUpMileage??0;if(!Number.isSafeInteger(mileage)||mileage<0||mileage>input.gacha.totalPulls)throw Error('Tiến độ Vé Chiêu Mộ không hợp lệ.');
    result.gacha = { totalPulls: input.gacha.totalPulls,rateUpMileage:mileage };
    if (
      !Array.isArray(input.gear) ||
      input.gear.some(
        (item) =>
          !validateGear(item, content) ||
          !Number.isSafeInteger(Number(item.id.slice(5))) ||
          Number(item.id.slice(5)) > (item.id.startsWith('loot_') ? result.illusion.gearSerial : item.id.startsWith('rune_') ? (input.craftedGearSerial??0) : result.gacha.totalPulls),
      ) ||
      new Set(input.gear.map((item) => item.id)).size !== input.gear.length
    )
      throw new Error("Gear trong save không hợp lệ.");
    result.gear = input.gear.map(({ id, typeId, stats,primaryStat,secondaryStat,effectId }) => ({
      id,
      typeId,
      stats: { ...stats },
      ...(primaryStat!==undefined?{primaryStat,secondaryStat}:{}),
      ...(effectId!==undefined?{effectId}:{}),
    }));
    result.equipment = input.equipment === undefined ? {} : input.equipment;
    if (input.version === 2) {
      if (
        !result.equipment ||
        typeof result.equipment !== "object" ||
        Array.isArray(result.equipment)
      )
        throw new Error("Dữ liệu trang bị không hợp lệ.");
      result.equipment = Object.fromEntries(
        Object.entries(result.equipment).map(([id, gearId]) => {
          if (typeof gearId !== "string")
            throw new Error("Trang bị v2 không hợp lệ.");
          return [id, [gearId]];
        }),
      );
    } else result.extraGearSlots = input.extraGearSlots;
    assertValidEquipment(result, content);
    result.equipment = Object.fromEntries(
      Object.entries(result.equipment).map(([id, slots]) => [id, [...slots]]),
    );
    result.extraGearSlots = { ...result.extraGearSlots };
  }
  const claimed = input.claimedFirstClearRewards ?? [];
  if (
    !Array.isArray(claimed) ||
    new Set(claimed).size !== claimed.length ||
    claimed.some(
      (id) => {
        if (typeof id !== "string" || !Object.hasOwn(content.encounters, id)) return true;
        const encounter = content.encounters[id];
        return !encounter.firstClearRewards?.length
          && id !== 'alice_superboss'
          && !['east_key','east_hunt','east_super','north_key'].includes(encounter.category);
      },
    )
  )
    throw new Error("Thưởng lần đầu trong save không hợp lệ.");
  result.claimedFirstClearRewards = [...claimed];
  grantStoryGearSlots(result, content, 'blair');
  if(claimed.includes('east_ke_08')&&!result.storyFlags.includes('east_campaign_completed'))result.storyFlags.push('east_campaign_completed');
  if (claimed.includes('east_ke_03') && !result.unlockedCharacterIds.includes('senya')) result.unlockedCharacterIds.push('senya');
  if (claimed.includes('north_ke_04') && Object.hasOwn(content.characters, 'stella') && !result.unlockedCharacterIds.includes('stella')) result.unlockedCharacterIds.push('stella');
  for (const id of Object.keys(content.characters)) {
    const saved = input.characters?.[id];
    if (!Object.hasOwn(input.characters, id)) continue; // New content characters can be added to an older save.
    if (!saved || typeof saved !== "object" || Array.isArray(saved))
      throw new Error(`Dữ liệu ${id} không hợp lệ.`);
    if (
      !Number.isInteger(saved.level) ||
      saved.level < 1 ||
      saved.level > 99 ||
      !Array.isArray(saved.upgradeIds)
    )
      throw new Error(`Dữ liệu ${id} không hợp lệ.`);
    for (const upgradeId of saved.upgradeIds) {
      const upgrade = content.upgrades[upgradeId];
      if (
        !upgrade ||
        upgrade.characterId !== id ||
        !result.storyFlags.includes(upgrade.requires.storyFlag)
      )
        throw new Error(`Nâng cấp ${upgradeId} không hợp lệ.`);
    }
    if(saved.enhancement!==undefined&&!result.unlockedCharacterIds.includes(id))throw Error('Sức Mạnh Tăng Cường yêu cầu sở hữu nhân vật.');
    result.characters[id] = normalizeLevelState(content,{...saved,upgradeIds:[...new Set(saved.upgradeIds)]},{legacy:input.levelProgressionVersion!==1});
  }
  result.homeScene=normalizeHomeScene(input.homeScene);
  result.moonlightRevelations=normalizeRevelations(input.moonlightRevelations,content,result.unlockedCharacterIds);
  grantEligibleUpgrades(result, content);
  for (const id of claimed)
    for (const reward of content.encounters[id].firstClearRewards??[]) {
      if (reward.type === "upgrade") {
        const upgrade = content.upgrades[reward.upgradeId];
        if (
          !result.characters[upgrade.characterId]?.upgradeIds.includes(
            upgrade.id,
          )
        )
          throw new Error("Thưởng lần đầu không khớp nâng cấp đã nhận.");
      } else if (reward.type === "exclusive") {
        if (!input.exclusiveGear?.some(item => item.templateId === reward.templateId)) throw new Error("Thưởng lần đầu không khớp Trấn Phái đã nhận.");
      } else if(reward.type==="currency"||reward.type==="exclusive_recipe") {
        // Currency was committed atomically; recipes derive from this chapter receipt, regardless of character ownership.
      } else if (reward.type === "gear_recipe") {
        if(content.gearEffects[reward.recipeId]?.requires?.firstClear!==id) throw Error("Nguồn công thức không hợp lệ.");
      } else if (!result.unlockedCharacterIds.includes(reward.characterId))
        throw new Error("Thưởng lần đầu không khớp nhân vật đã sở hữu.");
    }
  if (input.version !== 1)
    result.gacha = normalizeGachaState(input.gacha, result, content);
  Object.assign(result, normalizeBlacksmithState(input, content, result));
  result.chronicles=normalizeChronicleState(input.chronicles,content,result);
  result.mirage=normalizeMirage(input.mirage,content,result);
  result.tournaments=normalizeTournamentState(input.tournaments);
  result.bestiary=input.bestiary===undefined?legacyBestiary(result,content):normalizeBestiary(input.bestiary,content);
  for(const id of Object.keys(result.characters)) result.characters[id].skillRanks=validateCharacterSkillRanks(content,result,id);
  grantTrialMilestones(result,content);
  return result;
}
