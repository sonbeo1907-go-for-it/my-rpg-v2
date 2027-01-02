import {validateValmontStaff} from './valmont-staff.js';
import {validateWitchCycle} from './witch-cycle.js';
import {validateMerchantSupport} from './merchant-support.js';
import {validateLampkeepers} from './lampkeeper.js';
import {validateLunarSupport} from './lunar-support.js';
import {validateMoonlightSynergies} from './moonlight-synergy.js';
import {validateMoonlight} from './moonlight-blessings.js';
import {validateTournamentContent,TOURNAMENT_COLLECTIONS} from './tournament-content.js';
import {validateShieldGuards} from './shield-guard.js';
import {validateSupportCharges} from './support-charge.js';
import {validatePerformanceContent} from './performance-stage.js';
import {validateSkillProcs} from './skill-procs.js';
import {validateEncounterBosses} from './encounter-rituals.js';
import {validateTurnDelegation} from './turn-delegation.js';
import {validateTrialContent} from './unrecorded-trials.js';
import {validateArenaProgressionRules} from './arena-progression.js';
import {validStatusChance} from './status-chance.js';
import {validatePvpAi} from './arena-ai.js';
import {validatePvpRules} from './pvp-rules.js';
import {validatePowderContent} from './powder-combat.js';
import {validateTacticalPassives} from './tactical-passives.js';
import {validateStatTheft} from './stat-theft.js';
import {validateAdvancedCombat} from './advanced-combat.js';
import {validateTeamResourceContent} from './team-resources.js';
import {validateChronicleContent} from './chronicle-rules.js';
import {validateSkillProgression} from './skill-rules.js';
import {enemyHpFactor,enemyHpProfile} from './enemy-scaling.js';
import {validateLevelRules} from './leveling.js';
import {validEvasion} from './evasion.js';
import {FIRST_CLEAR_CURRENCIES} from './first-clear-labels.js';
import {validateSummonDefinition} from './summon-rules.js';
import { validateEconomyContent } from './economy.js';
import { validateBossDefinition } from './boss-mechanics.js';
import { validateDungeonContent } from './dungeon-rules.js';
import { validateBlacksmithContent } from './blacksmith-rules.js';
import { validReactivePassive } from './reactive-passives.js';
import { validateTravelerStories } from './traveler-stories.js';

export const ELEMENTS = ['plain', 'fire', 'water', 'earth', 'wind', 'thunder', 'light', 'dark', 'moon', 'sword_soul'];
export const ELEMENT_NAMES = { plain: 'Thường', fire: 'Hỏa', water: 'Thủy', earth: 'Thổ', wind: 'Phong', thunder: 'Lôi', light: 'Quang', dark: 'Ám', moon:'Nguyệt',sword_soul:'Hồn Kiếm' };
export const DAMAGE_TYPE_NAMES = { physical: 'vật lí', magical: 'ma pháp' };
export const WEAKNESS_MULTIPLIER = 1.5;
export const ROLE_GROUPS = {
  physical_dps: 'DPS vật lí', magical_dps: 'DPS ma pháp',
  offensive_support: 'Hỗ trợ tấn công', defensive_support: 'Hỗ trợ phòng thủ',
  tank: 'Thủ Hộ', fighter: 'Đấu sĩ', sorcerer: 'Thuật Sư'
};
import {validateNorthKe4,northKe4FormationLimit} from './north-ke4-rules.js';
import {validateNorthKe5,northKe5FormationAllowed} from './north-ke5-rules.js';
import {northKe7FormationAllowed} from './north-ke7-campaign.js';
import {northKe6FormationAllowed} from './north-ke6-campaign.js';

export const EFFECT_TYPES = ['extend_buffs','extend_debuffs','command_moonlight','performance_stage','bind_turns','bound_exposure','selected_ally_exposure','restore_team','steal_base_stat','end_mode','team_resource','damage', 'heal', 'shield', 'status', 'toggle_status', 'resource', 'cleanse', 'grant_extra_turn', 'enter_mode', 'turn_order_field', 'formula_field', 'edit_formula', 'end_formula', 'prepare_mode', 'summon_companion', 'summon_enemy', 'dispel', 'revive', 'reduce_cooldowns', 'increase_cooldowns'];

// Release #33 was Astoria's technical-test slot. Never assign it to another character.
export const DEPRECATED_CHARACTER_RELEASE_IDS = Object.freeze([33]);

export function indexById(items) {
  return Object.fromEntries(items.map(item => [item.id, item]));
}

// Validate references before running a game, rather than failing midway through a battle.
export function validateContent(content) {
  const errors = [...validateMerchantSupport(content),...validateLampkeepers(content),...validateWitchCycle(content),...validateLunarSupport(content),...validateMoonlightSynergies(content),...validateMoonlight(content),...validateTurnDelegation(content),...validateArenaProgressionRules(content),...validateStatTheft(content),...validateTeamResourceContent(content),...validatePowderContent(content),...validateTacticalPassives(content),...validateAdvancedCombat(content)];
  errors.push(...validatePvpAi(content));
  if(content.pvpRules?.default)errors.push(...validatePvpRules(content.pvpRules.default,content));
  const fail = message => errors.push(message);
  const exists = (collection, id, where) => {
    if (!content[collection] || typeof id !== 'string' || !Object.hasOwn(content[collection], id)) fail(`${where}: unknown ${collection} id "${id}"`);
  };
  for (const key of ['characters', 'abilities', 'statuses', 'upgrades', 'enemies', 'encounters', 'music']) {
    if (!content[key] || typeof content[key] !== 'object') fail(`Missing collection: ${key}`);
  }
  if (errors.length) return errors;
  const releaseIds = new Set();
  for (const actor of Object.values(content.characters)) {
    if (!Number.isSafeInteger(actor.releaseId) || actor.releaseId < 1 || DEPRECATED_CHARACTER_RELEASE_IDS.includes(actor.releaseId) || releaseIds.has(actor.releaseId)) fail(actor.id + ': invalid or reserved character releaseId');
    releaseIds.add(actor.releaseId);
  }
  errors.push(...validateSkillProgression(content));
  for (const [id, actor] of Object.entries({ ...content.characters, ...content.enemies })) {
    if(actor.damageKindMultipliers!==undefined){const m=actor.damageKindMultipliers;if(content.enemies[id]!==actor||!m||Array.isArray(m)||Object.keys(m).length!==2||!['normalDamage','effectDamage'].every(k=>Number.isFinite(m[k])&&m[k]>0&&m[k]<=5))fail(id+': invalid damage kind multipliers');}

    if(content.enemies[id]===actor&&(!Number.isInteger(actor.referenceLevel)||actor.referenceLevel<1||actor.referenceLevel>99))fail(id+': invalid reference level');
    if(content.enemies[id]===actor&&actor.hpReferenceLevel!==undefined&&(!Number.isInteger(actor.hpReferenceLevel)||actor.hpReferenceLevel<1||actor.hpReferenceLevel>99))fail(id+': invalid HP reference level');
    if(actor.basicAttack?.some(e=>e.additionalElements!==undefined&&(!Array.isArray(e.additionalElements)||e.additionalElements.length!==1||e.additionalElements.some(v=>!ELEMENTS.includes(v)||v===e.element))))fail(id+': invalid basic additional element');
    if (!ELEMENTS.includes(actor.element)) fail(`${id}: invalid element`);
    if (actor.basicAttack !== undefined && (!Array.isArray(actor.basicAttack) || !actor.basicAttack.length || actor.basicAttack.some(effect => !effect
      || effect.type !== 'damage' || !['physical', 'magical'].includes(effect.damageType) || !ELEMENTS.includes(effect.element)
      || (effect.scalingStat !== undefined && !['attack','magic','defense','resistance','maxHp'].includes(effect.scalingStat))
      || !Number.isFinite(effect.multiplier) || effect.multiplier <= 0
      || (effect.hits !== undefined && (!Number.isInteger(effect.hits) || effect.hits < 1 || effect.hits > 20))
      || Object.keys(effect).some(key => !['type', 'damageType', 'element', 'multiplier', 'scalingStat', 'hits', 'additionalElements'].includes(key))))) fail(`${id}: invalid basic attack`);
    if(actor.bossClass!==undefined&&actor.bossClass!=='super')fail(id+': invalid boss class');
    if (actor.roleGroup !== undefined && !Object.hasOwn(ROLE_GROUPS, actor.roleGroup)) fail(`${id}: invalid role group`);
    if (actor.tags !== undefined && (!Array.isArray(actor.tags) || new Set(actor.tags).size !== actor.tags.length || actor.tags.some(tag => typeof tag !== 'string' || !tag))) fail(`${id}: invalid tags`);
    if (actor.secondaryRoleGroups !== undefined && (!Array.isArray(actor.secondaryRoleGroups) || actor.secondaryRoleGroups.some(group => !Object.hasOwn(ROLE_GROUPS, group)))) fail(`${id}: invalid secondary role groups`);
    for (const stat of ['maxHp', 'maxMp', 'attack', 'magic', 'defense', 'resistance', 'speed']) {
      if (!Number.isFinite(actor.stats?.[stat]) || actor.stats[stat] < (stat === 'maxHp' ? 1 : 0)) fail(`${id}: invalid ${stat}`);
    }
    for (const skill of actor.abilities ?? []) {
      exists('abilities', skill, id);
      if (content.abilities[skill]?.activation === 'passive') fail(`${id}: passive ability ${skill} cannot be an active command`);
    }
    if (!actor.abilities?.length && actor.northKe4!=='tail_part' && actor.northKe5!=='thicket') fail(`${id}: requires abilities`);
    for (const [resource, definition] of Object.entries(actor.resources ?? {})) {
      if (!Number.isInteger(definition.max) || definition.max < 1) fail(`${id}: invalid resource ${resource}`);
    }
    for (const [element, multiplier] of Object.entries(actor.resistances ?? {})) {
      if (!ELEMENTS.includes(element) || !Number.isFinite(multiplier) || multiplier < 0) fail(`${id}: invalid resistance ${element}`);
    }
    if (actor.weaknesses !== undefined) {
      if (!Array.isArray(actor.weaknesses)) fail(`${id}: weaknesses must be an array`);
      else {
        for (const element of actor.weaknesses) if (!ELEMENTS.includes(element)) fail(`${id}: invalid weakness ${element}`);
        if (new Set(actor.weaknesses).size !== actor.weaknesses.length) fail(`${id}: duplicate weakness`);
      }
    }
    if (actor.damageTypeWeaknesses !== undefined) {
      if (!Array.isArray(actor.damageTypeWeaknesses)) fail(`${id}: damageTypeWeaknesses must be an array`);
      else {
        for (const type of actor.damageTypeWeaknesses) if (typeof type !== 'string' || !Object.hasOwn(DAMAGE_TYPE_NAMES, type)) fail(`${id}: invalid damage type weakness`);
        if (new Set(actor.damageTypeWeaknesses).size !== actor.damageTypeWeaknesses.length) fail(`${id}: duplicate damage type weakness`);
      }
    }
    if (actor.passive?.type && !['true_strike', 'ally_skill_charge_stance', 'team_critical_support', 'damage_reduction', 'shield_break_heal', 'dodge_counter', 'magic_followup_mp', 'stat_boost', 'speed_damage', 'resource_stat_boost', 'shield_break_status', 'shield_break_attack_buff', 'field_growth', 'team_flat_self', 'team_flat_aura', 'guild_leadership', 'end_turn_mp_regen', 'extra_mp_damage', 'marked_ally_magic', 'hp_difference_damage', 'ally_heal_mp', 'stat_conversion', 'end_round_lowest_mp', 'buffed_ally_mp', 'combat_mode', 'later_target_base_stat', 'kill_mp_discount', 'target_debuff_damage', 'end_round_team_mp', 'shield_break_mp', 'shielded_damage_bonus', 'debuff_received_heal', 'formula_scholar', 'dot_potency_bonus', 'attack_status', 'shield_survival_followup', 'low_hp_damage', 'target_buff_damage', 'unbuffed_target_damage', 'ally_skill_counter', 'detonation_base_growth','ally_support_followup','agony_revenant','defend_adjacent_mp','mp_stat_conversion','formation_stance','mode_support_charge','team_resource_growth','spent_resource_followup','spent_resource_team_mp','spent_team_resource_stat','received_damage_counter','valmont_hit_counter','valmont_counter_support','valmont_defensive_support','element_ally_charge','base_speed_physical_guard','altered_defense_damage','vampire_contingency','damage_penetration','element_received_charge','powder_ally_followup','spent_shared_damage','enemy_support_counter','enemy_shield_mode','heal_mp_regen','cover_guard','element_ally_followup','element_ally_weakness_mp','life_mortgage_pact','team_spend_penetration','ally_team_creation','round_team_resource','blessed_team_resource','team_resource_mode','defense_average_conversion','ally_creation_followup','extra_phase_resource_buff','previous_round_team_spend_buff','starting_resource_skill_chance','low_hp_immortality','shielded_ally_magic','vengeful_revive','living_team_flat_guard','boss_hunter_mode','round_category_mp','speed_lock_ally','water_ally_mp','spent_team_resource_buff','element_weakness_skill','element_skill_echo','exposure_attunement','team_stat_aura','self_buff_offense','defend_element_mp','basic_resource','turn_delegate','skill_magic_charge','target_study','performance_stage_amp','support_charge_followup','full_hp_heal_cleanse','shielded_ally_guard','moonlight_guardian','moonlight_team_mp','moonlight_potency','moonlight_activation_mode','moonlight_activation_resource','moonlight_hymn','debuff_witness_resource','debuff_witness_support','team_mp_discount','moonlight_cycle_sage','moonlight_full_sinner','element_skill_observation','team_damage_guard','critical_breaker','round_attack_growth','element_weakness_critical','shielded_round_mp','turn_start_highest_hp_debuff','team_mp_charge_mode','ally_damage_clock'].includes(actor.passive.type)) fail(`${id}: invalid passive`);
    if(actor.controlImmunities!==undefined&&(!Array.isArray(actor.controlImmunities)||actor.controlImmunities.length!==1||actor.controlImmunities[0]!=='stun'||content.enemies[id]!==actor))fail(id+': invalid control immunity');
    if(actor.passive?.type==='element_skill_observation'){
      const p=actor.passive,echo=content.abilities[p.followUpAbility];
      if(!p.name?.trim()||!p.description?.trim()||!Array.isArray(p.elements)||!p.elements.length||p.elements.some(e=>!Object.hasOwn(ELEMENT_NAMES,e))||!Number.isInteger(p.perRound)||p.perRound<1||p.perRound>3||!Number.isFinite(p.teamMpRatio)||p.teamMpRatio<=0||p.teamMpRatio>1||![p.primaryExposureStacks,p.exposureStacks].every(n=>Number.isInteger(n)&&n>0&&n<=3)||!actor.abilities?.includes(p.followUpAbility)||echo?.target!=='enemy_splash'||!echo.effects.some(e=>e.type==='damage'))fail(id+': invalid elemental observation');
    }
    const native = actor.passive;
    if(native?.type==='defense_average_conversion'&&(native.toStat!=='attack'||!Number.isFinite(native.ratio)||native.ratio<=0||!Number.isFinite(native.cap)||native.cap<=0))fail(id+': invalid defense average conversion');
    if(native?.type==='stat_conversion'&&native.cap!==undefined&&(!Number.isFinite(native.cap)||native.cap<=0||!Number.isFinite(native.ratio)||native.ratio<=0||native.fromStat===native.toStat))fail(id+': invalid capped stat conversion');
    if(native?.type==='unbuffed_target_damage'&&(!native.name?.trim()||!native.description?.trim()||!Number.isFinite(native.ratio)||native.ratio<=0||native.ratio>2))fail(id+': invalid unbuffed damage passive');
    if(actor.initialStatuses!==undefined){
      if(!Array.isArray(actor.initialStatuses))fail(id+': invalid initial statuses');
      else for(const initial of actor.initialStatuses){exists('statuses',initial.status,id);const d=content.statuses[initial.status];if(!Number.isInteger(initial.stacks??1)||(initial.stacks??1)<1||(initial.stacks??1)>(d?.maxStacks??1)||(!d?.persistent&&(!Number.isInteger(initial.duration)||initial.duration<1)))fail(id+': invalid initial status');}
    }
    if(native?.type==='defend_adjacent_mp'&&(!native.name||!native.description||!Number.isFinite(native.ratio)||native.ratio<=0||native.ratio>1))fail(id+': invalid adjacent MP passive');
    if(actor.group==='agony'||actor.agony||native?.type==='agony_revenant'){
      const r=actor.agony;
      if(content.enemies[id]!==actor||actor.group!=='agony'||native?.type!=='agony_revenant'||!native.name||!native.description||!r||r.roundsAfterTrigger!==1||r.damageReduction!==.3||r.directMaxHpElement!==undefined||actor.boss)fail(id+': invalid agony enemy');
    }
    validateNorthKe4(actor,content,fail);
    validateNorthKe5(actor,content,fail);
    if(actor.northMechanic!==undefined&&(content.enemies[id]!==actor||!['wind_wolf','runaway_crane','geogre'].includes(actor.northMechanic)))fail(id+': invalid northern mechanic');
    if(actor.northMechanic==='geogre'&&(actor.agony?.returnMaxHpGrowth!==.2||actor.agony?.maxHpCapRatio!==1.5))fail(id+': invalid legendary agony return');
    if(actor.northMechanic!=='geogre'&&(actor.agony?.returnMaxHpGrowth!==undefined||actor.agony?.maxHpCapRatio!==undefined))fail(id+': invalid agony return');
    if(native?.type==='ally_support_followup'){
      const a=content.abilities[native.followUpAbility];
      if(native.excludeDefend!==undefined&&typeof native.excludeDefend!=='boolean')fail(id+': invalid support follow-up exclusion');
      if(!native.name||!native.description||!Number.isInteger(native.perRound)||native.perRound<1||native.perRound>4||!Number.isInteger(native.modePerRound)||native.modePerRound<native.perRound||native.modePerRound>4||!actor.combatModes?.[native.modeId]||a?.activation!=='passive'||a.target!=='all_enemies'||a.cost?.mp||a.cooldown||!a.effects?.length||a.effects.some(e=>e.type!=='damage'))fail(id+': invalid support follow-up');
    }
    if(native?.evasion!==undefined&&(native.type!=="dodge_counter"||!native.counterAbility||!validEvasion(native.evasion)))fail(id+": invalid native evasion");
    if(native?.type==='starting_resource_skill_chance'&&!validReactivePassive(native,content,actor))fail(id+': invalid starting resource passive');
    if (native?.type==='detonation_base_growth' && !validReactivePassive(native,content,actor)) fail(id+': invalid detonation growth');
    if (native?.type==='low_hp_damage' && (!native.name||!native.description||!Number.isFinite(native.ratio)||native.ratio<=0||native.ratio>1)) fail(id+': invalid low HP damage');
    if (native?.type==='target_buff_damage' && (!native.name||!native.description||!Number.isFinite(native.ratio)||native.ratio<=0||!Number.isFinite(native.cap)||native.cap<=0||native.cap>2)) fail(id+': invalid target buff damage');
    if (native?.type==='ally_skill_counter') {const a=content.abilities[native.counterAbility];if(!native.name||!native.description||native.oncePerRound!==true||a?.activation!=='passive'||a.target!=='enemy'||a.cost||a.cooldown||!a.effects?.length||a.effects.some(e=>e.type!=='damage'))fail(id+': invalid ally skill counter');}
    if (native?.type==='enemy_support_counter') {const a=content.abilities[native.counterAbility];if(!native.name||!native.description||!Number.isInteger(native.cooldownRounds)||native.cooldownRounds<1||native.cooldownRounds>10||a?.activation!=='passive'||a.target!=='enemy'||a.cost||a.cooldown||!a.effects?.length||a.effects.some(e=>e.type!=='damage'))fail(id+': invalid support skill counter');}
    if (native?.type === 'formula_scholar' && (!native.name || !native.description || !Number.isInteger(native.amount) || native.amount<1 || native.amount>10 || !Number.isInteger(native.maxSources) || native.maxSources<1 || native.maxSources>3)) fail(id+': invalid formula scholar');
    if (native?.type === 'shielded_damage_bonus' && (!native.name || !native.description || !Number.isFinite(native.ratio) || native.ratio<=0 || native.ratio>1)) fail(id+': invalid shielded damage bonus');
    if(native?.type==='full_hp_heal_cleanse'&&(!native.name||!native.description||!Number.isSafeInteger(native.count)||native.count<1||native.count>5))fail(id+': invalid full HP healing cleanse');
    if (native?.type === 'debuff_received_heal' && (!native.name || !native.description || !Number.isFinite(native.multiplier) || native.multiplier<=0 || native.multiplier>2 || native.oncePerRecipientPerRound!==true)) fail(id+': invalid debuff healing passive');
    if (native?.healGuard && (content.statuses[native.healGuard.status]?.kind!=='buff' || !Number.isInteger(native.healGuard.duration) || native.healGuard.duration<1)) fail(id+': invalid healing protection');
    if (native?.type === 'end_round_team_mp' && (!native.name || !native.description || !Number.isFinite(native.ratio) || native.ratio<=0 || native.ratio>1)) fail(id+': invalid team MP regeneration');
    if (native?.type === 'shield_break_mp' && (!native.name || !native.description || !Number.isFinite(native.multiplier) || native.multiplier<=0 || native.multiplier>1 || native.oncePerRecipientPerRound!==true || !Array.isArray(native.scalingStats) || !native.scalingStats.length || new Set(native.scalingStats).size!==native.scalingStats.length || native.scalingStats.some(key=>!['defense','resistance'].includes(key)))) fail(id+': invalid shield MP passive');
    if (native?.type === 'kill_mp_discount') {
      exists('statuses',native.statusId,id);
      const status=content.statuses[native.statusId];
      if (!native.name || !native.description || !Number.isFinite(native.ratio) || native.ratio<=0 || native.ratio>=1 || !status?.persistent || status.kind!=='buff' || status.mpCostReduction!==native.ratio) fail(id+': invalid kill MP discount');
    }
    if (native?.type === 'target_debuff_damage' && (!native.name || !native.description || !Number.isFinite(native.ratio) || native.ratio<=0 || !Number.isFinite(native.cap) || native.cap<native.ratio || native.cap>3)) fail(id+': invalid debuff damage passive');
    if (native?.type==='dot_potency_bonus' && (!native.name || !native.description || !Number.isFinite(native.ratio) || native.ratio<=0 || native.ratio>1 || !Array.isArray(native.statusIds) || !native.statusIds.length || new Set(native.statusIds).size!==native.statusIds.length || native.statusIds.some(key=>!content.statuses[key]?.damageOverTime))) fail(id+': invalid periodic damage passive');
    if (native?.type==='attack_status' && (!native.name || !native.description || content.statuses[native.statusId]?.kind!=='debuff' || !Number.isInteger(native.duration) || native.duration<1)) fail(id+': invalid attack status passive');
    if (native?.type==='attack_status'&&native.chanceScaling!==undefined&&
        (!content.statuses[native.statusId]?.skipTurn||!validStatusChance(native.chanceScaling)))fail(id+': invalid passive control probability');
    if (native?.debuffGrowth!==undefined) {
      const growth=native.debuffGrowth;
      if(!actor.resources?.[growth?.resource]||!Object.hasOwn(actor.stats,growth.stat)||!Number.isSafeInteger(growth.amount)||growth.amount<1)fail(id+': invalid debuff stat growth');
    }
    if (native?.type==='shield_survival_followup') {
      const follow=content.abilities[native.followUpAbility];
      if (!native.name || !native.description || native.oncePerRound!==true || follow?.activation!=='passive' || follow.target!=='all_enemies' || follow.cost || follow.cooldown || !follow.effects?.length || follow.effects.some(effect=>effect.type!=='damage')) fail(id+': invalid shield survival follow-up');
    }
    if (native?.type === 'later_target_base_stat' && (!native.name || !native.description || !['attack','magic'].includes(native.stat) || !Number.isFinite(native.amount) || native.amount <= 0)) fail(id + ': invalid turn-order passive');
    if(native?.type==='team_critical_support'&&(!native.name?.trim()||!native.description?.trim()||![native.damageBonus,native.mpRatio].every(n=>Number.isFinite(n)&&n>0&&n<=1)||!Number.isInteger(native.perRound)||native.perRound<1||native.perRound>4))fail(id+': invalid team critical support');
    if([native?.appliesToPeriodic,native?.suppressArenaCounters].some(flag=>flag!==undefined&&(native.type!=='damage_reduction'||flag!==true)))fail(id+': invalid damage reduction flags');
    if (native?.type === 'damage_reduction' && (!Number.isFinite(native.amount) || native.amount<0 || native.amount>1 || (native.requiresStatus !== undefined && !Object.hasOwn(content.statuses,native.requiresStatus)))) fail(`${id}: invalid conditional damage reduction`);
    if (native?.type === 'buffed_ally_mp' && !validReactivePassive(native,content,actor)) fail(`${id}: invalid reactive passive`);
    if (native?.type === 'dodge_counter' && native.counterAbility && !validReactivePassive({...native,name:native.name ?? 'Phản kiếm'},content,actor)) fail(`${id}: invalid counter ability`);
    if (['extra_mp_damage','marked_ally_magic','hp_difference_damage','ally_heal_mp','stat_conversion','end_round_lowest_mp'].includes(native?.type)) {
      const ratioKeys = native.type === 'extra_mp_damage' ? ['extraCostRatio','maxDamageBonus'] : [native.type === 'hp_difference_damage' ? 'cap' : 'ratio'];
      if (!native.name || !native.description || ratioKeys.some(key => !Number.isFinite(native[key]) || native[key] <= 0 || native[key] > 1)) fail(id + ': invalid native passive ratios');
      if (native.type === 'marked_ally_magic') exists('statuses',native.statusId,id);
      if (native.type === 'stat_conversion' && (!['maxHp','maxMp','speed'].includes(native.fromStat) || !['attack','magic','defense','resistance','speed'].includes(native.toStat))) fail(id + ': invalid stat conversion');
    }
    if (native?.type==='guild_leadership' && (!Number.isInteger(native.memberThreshold)||native.memberThreshold<1||native.memberThreshold>4||
      !Number.isFinite(native.mpRatio)||native.mpRatio<=0||native.mpRatio>1||!['attack','magic'].every(k=>Number.isInteger(native.modifiers?.[k])&&native.modifiers[k]>0)))fail(id+': invalid guild leadership');
    if (['team_flat_self', 'team_flat_aura'].includes(actor.passive?.type)) {
      const passive = actor.passive;
      if (typeof passive.tag !== 'string' || !passive.tag || !passive.modifiers || typeof passive.modifiers !== 'object' || Array.isArray(passive.modifiers) || !Object.keys(passive.modifiers).length
        || Object.entries(passive.modifiers).some(([key, value]) => !['attack', 'magic', 'defense', 'resistance', 'speed'].includes(key) || !Number.isInteger(value) || value <= 0)
        || (passive.type === 'team_flat_self' ? typeof passive.excludeSelf !== 'boolean' : typeof passive.countSelf !== 'boolean')) fail(`${id}: invalid team flat bonus`);
    }
    if (actor.passive?.type === 'end_turn_mp_regen') {
      const passive = actor.passive;
      if (typeof passive.tag !== 'string' || !passive.tag || !Number.isFinite(passive.ratio) || passive.ratio <= 0 || passive.ratio > 1
        || !Number.isFinite(passive.tagMultiplier) || passive.tagMultiplier < 1 || passive.ratio * passive.tagMultiplier > 1) fail(`${id}: invalid end-turn MP regeneration`);
    }
    if (actor.passive?.type === 'field_growth') {
      const passive = actor.passive;
      exists('statuses', passive.statusId, id);
      if (!content.statuses[passive.statusId]?.turnStartAbility || !['attack', 'magic', 'defense', 'resistance', 'speed'].includes(passive.stat)
        || !Number.isFinite(passive.ratio) || passive.ratio <= 0 || !Number.isInteger(passive.maxStacks) || passive.maxStacks < 1) fail(`${id}: invalid field growth`);
    }
    if (actor.passive?.type === 'shield_break_attack_buff') {
      const statusId = actor.passive.statusId;
      exists('statuses', statusId, id);
      const status = content.statuses[statusId];
      if (!status || status.kind !== 'buff' || !status.persistent || !status.consumeOnAttack || !Number.isFinite(status.modifiers?.attackMultiplier) || status.modifiers.attackMultiplier <= 0) fail(`${id}: invalid shield break attack buff`);
    }
    if (actor.passive?.type === 'shield_break_status') {
      const statuses = actor.passive.statuses;
      if (!Array.isArray(statuses) || !statuses.length || new Set(statuses.map(status => status?.id)).size !== statuses.length) fail(`${id}: invalid shield break statuses`);
      else for (const status of statuses) {
        exists('statuses', status?.id, id);
        if (!content.statuses[status?.id]?.persistent && (!Number.isInteger(status?.duration) || status.duration < 1)) fail(`${id}: invalid shield break status duration`);
      }
    }
    if (actor.ai !== undefined) {
      if (!Array.isArray(actor.ai?.priorities) || !actor.ai.priorities.length&&!actor.ai.rotation?.length) fail(`${id}: invalid AI priorities`);
      if(actor.ai.rotation!==undefined&&(!Array.isArray(actor.ai.rotation)||!actor.ai.rotation.length||actor.ai.rotation.some(key=>!actor.abilities.includes(key)||!content.abilities[key])))fail(id+': invalid AI rotation');
      if(Array.isArray(actor.ai?.priorities)) for (const rule of actor.ai.priorities) {
        const skill = content.abilities[rule?.abilityId];
        const friendly = ['self','ally','all_allies'].includes(skill?.target);
        const valid = rule?.when === 'unshielded' ? skill?.target === 'self' && skill.effects?.some(effect=>effect.type==='shield')
          : rule?.when === 'ally_unshielded' ? friendly && skill.effects?.some(effect=>effect.type==='shield')
          : rule?.when === 'ally_hp_below' ? friendly && Number.isFinite(rule.ratio) && rule.ratio>0 && rule.ratio<=1 && skill.effects?.some(effect=>effect.type==='heal')
          : rule?.when === 'missing_status' ? friendly && content.statuses[rule.statusId] && skill.effects?.some(effect=>effect.type==='status'&&effect.status===rule.statusId)
          : ['enemy_has_status','enemy_missing_status'].includes(rule?.when) ? skill?.target==='enemy' && Boolean(content.statuses[rule.statusId])
          : false;
        if (!actor.abilities?.includes(rule?.abilityId) || !skill || !valid) fail(`${id}: invalid shield AI priority`);
      }
    }
    if (actor.passive?.type === 'resource_stat_boost') {
      const passive = actor.passive;
      if (!actor.resources || typeof passive.resource !== 'string' || !Object.hasOwn(actor.resources, passive.resource)
        || !['attack', 'magic', 'defense', 'resistance', 'speed'].includes(passive.stat)
        || !Number.isFinite(passive.ratio) || passive.ratio <= 0) fail(`${id}: invalid resource stat boost`);
    }
    if (actor.passive?.type === 'speed_damage' && (!Number.isFinite(actor.passive.ratio) || actor.passive.ratio <= 0)) fail(`${id}: invalid speed damage ratio`);
    if (actor.passive?.type === 'stat_boost') {
      const modifiers = actor.passive.modifiers;
      if (!modifiers || typeof modifiers !== 'object' || Array.isArray(modifiers) || !Object.keys(modifiers).length) fail(`${id}: stat boost requires modifiers`);
      else for (const [key, amount] of Object.entries(modifiers)) {
        if (!['attack', 'magic', 'defense', 'resistance', 'speed'].includes(key) || !Number.isFinite(amount)) fail(`${id}: invalid permanent stat modifier ${key}`);
      }
    }
    if (actor.passive?.type === 'magic_followup_mp') {
      const passive = actor.passive;
      exists('abilities', passive.followUpAbility, id);
      const ability = content.abilities[passive.followUpAbility];
      if (ability && (ability.activation !== 'passive' || ability.target !== 'enemy' || ability.effects?.some(effect => effect.type !== 'damage' || effect.damageType !== 'magical'))) fail(`${id}: follow-up must be a passive single-target magical damage ability`);
      if (!actor.resources?.[passive.resource] || !Number.isInteger(passive.threshold) || passive.threshold < 1 || passive.threshold > actor.resources[passive.resource].max) fail(`${id}: invalid passive resource threshold`);
      if (!Number.isFinite(passive.mpRestoreRatio) || passive.mpRestoreRatio <= 0 || passive.mpRestoreRatio > 1) fail(`${id}: invalid passive MP restore ratio`);
    }
    const possibleSkills = [...(actor.abilities ?? []), ...Object.values(content.upgrades).filter(upgrade => upgrade.characterId === id).flatMap(upgrade => upgrade.changes.flatMap(change => change.ability ? [change.ability] : change.to ? [change.to] : []))];
    for (const skillId of possibleSkills) {
      const skill = content.abilities[skillId];
      if (!skill) continue;
      const resourceId = skill.cost?.resource?.id??skill.cost?.preferResource?.id;
      if (skill.cost?.preferResource && skill.cost.preferResource.amount>(actor.resources?.[resourceId]?.max??0)) fail(id+'/'+skillId+': preferred cost exceeds resource cap');
      if (resourceId && !actor.resources?.[resourceId]) fail(`${id}/${skillId}: unknown resource ${resourceId}`);
      for (const effect of skill.effects ?? []) {
        if(effect.type==='restore_team'&&(!actor.resources?.[effect.resource]||effect.minimum>actor.resources[effect.resource].max))fail(id+'/'+skillId+': invalid restoration resource');
        if (effect.type === 'resource' && effect.resource !== 'mp' && (effect.to === 'self' || skill.target === 'self') && !actor.resources?.[effect.resource]) fail(`${id}/${skillId}: unknown resource ${effect.resource}`);
        const attackResource = ['status', 'toggle_status'].includes(effect.type) ? content.statuses[effect.status]?.onAttackResource?.resource : null;
        if (attackResource && (effect.to === 'self' || skill.target === 'self') && !Object.hasOwn(actor.resources ?? {}, attackResource)) fail(`${id}/${skillId}: unknown attack resource ${attackResource}`);
      }
    }
    if (actor.developerOnly !== undefined && typeof actor.developerOnly !== 'boolean') fail(id + ': invalid developer flag');
    validateValmontStaff(content,actor,fail);
    if (actor.passive?.type === 'combat_mode' && !Object.keys(actor.combatModes ?? {}).length) fail(id + ': combat mode passive requires modes');
    const recruitPassive=actor.passive;
    const ratio=n=>Number.isFinite(n)&&n>0&&n<=1;
    if(recruitPassive?.type==='team_damage_guard'){
      const entry=content.abilities[recruitPassive.entryAbility];
      if(!ratio(recruitPassive.ratio)||!entry||!actor.abilities?.includes(entry.id)||entry.target!=='all_allies'||entry.effects.some(e=>!['status','shield'].includes(e.type)))fail(id+': invalid team damage guard');
    }
    if(recruitPassive?.type==='critical_breaker'&&(!(ratio(recruitPassive.damageBonus)||recruitPassive.damageBonus===0&&recruitPassive.criticalScaling==='attack')||!ratio(recruitPassive.penetration)||(recruitPassive.bonusMode&&!actor.combatModes?.[recruitPassive.bonusMode])))fail(id+': invalid critical breaker');
    if(recruitPassive?.allySkillFollowUp!==undefined){
      const rule=recruitPassive.allySkillFollowUp,follow=content.abilities[rule?.abilityId];
      if(recruitPassive.type!=='stat_boost'||!actor.resources?.[rule?.resource]||!Number.isSafeInteger(rule.perRound)||rule.perRound<1||rule.perRound>8||
        follow?.activation!=='passive'||follow.target!=='all_enemies'||!follow.effects.some(e=>e.type==='damage')||
        !follow.effects.some(e=>e.type==='resource'&&e.to==='self'&&e.resource===rule.resource))fail(id+': invalid allied skill follow-up');
    }
    if(recruitPassive?.type==='round_attack_growth'&&(!ratio(recruitPassive.ratio)||!ratio(recruitPassive.cap)||recruitPassive.cap<recruitPassive.ratio))fail(id+': invalid round attack growth');
    if(recruitPassive?.type==='element_weakness_critical'&&!ELEMENTS.includes(recruitPassive.element))fail(id+': invalid critical element');
    if(recruitPassive?.type==='target_study'){
      const mark=content.statuses[recruitPassive.markStatus],buff=content.statuses[recruitPassive.buffStatus];
      if(mark?.kind!=='debuff'||!mark.persistent||!Number.isSafeInteger(mark.maxStacks)||mark.maxStacks<1||
        buff?.kind!=='buff'||buff.durationClock!=='main_turn'||!buff.defaultDuration||!buff.modifiersPerStack||
        !Number.isSafeInteger(buff.maxStacks)||buff.maxStacks<1||!(buff.modifiers?.magic>0)||
        !ratio(recruitPassive.penetrationPerStack)||recruitPassive.penetrationPerStack*mark.maxStacks>1)
        fail(id+': invalid target study');
    }
    validateSummonDefinition(actor,content,fail);
    for (const skillId of actor.abilities ?? []) {
      const skill = content.abilities[skillId];
      if (skill?.requiresMode && !actor.combatModes?.[skill.requiresMode]) fail(id + ': unknown required mode');
      if (skill?.requiresResource && (!actor.resources?.[skill.requiresResource.id] || skill.requiresResource.min > actor.resources[skill.requiresResource.id].max)) fail(id + ': invalid required resource');
      for(const effect of skill?.effects??[]){
        if(effect.type!=='enter_mode')continue;
        if(!actor.combatModes?.[effect.mode])fail(id+': unknown mode');
        if(effect.refreshActiveMode&&actor.combatModes?.[effect.mode]?.lifetime!=='rounds')fail(id+': mode refresh requires round clock');
        if(effect.entryResource&&actor.resources?.[effect.entryResource.id]?.max!==effect.entryResource.amount)fail(id+': invalid mode entry resource');
      }
    }
    validateBossDefinition(actor, content, fail);
  }
  for (const [id, skill] of Object.entries(content.abilities)) {
    if(skill.selectedAllyBuffBonus){const b=skill.selectedAllyBuffBonus;if(skill.target!=='ally'||!skill.excludeSelf||(b.guild!==undefined ? b.guild!=='hunter_guild'||b.elements!==undefined||b.requireForExtraTurn!==true :
      !Array.isArray(b.elements)||!b.elements.length||b.elements.some(e=>!Object.hasOwn(ELEMENT_NAMES,e)))||!Number.isFinite(b.multiplier)||b.multiplier<=1||b.multiplier>3||skill.effects.some(e=>!['status','grant_extra_turn'].includes(e.type)||e.type==='status'&&content.statuses[e.status]?.kind!=='buff'))fail(id+': invalid selected ally buff bonus');}
    if ((skill.effects?.filter(effect=>effect.type==='formula_field').length??0)>1 || (skill.requiresFormula && skill.effects?.some(effect=>effect.type==='formula_field'))) fail(id+': invalid formula opener');
    if(skill.requiresLifeDebt!==undefined&&typeof skill.requiresLifeDebt!=='boolean')fail(id+': invalid life debt requirement');
    if(skill.cost?.preferLifeDebtRatio!==undefined&&(!Number.isFinite(skill.cost.preferLifeDebtRatio)||skill.cost.preferLifeDebtRatio<=0||skill.cost.preferLifeDebtRatio>.5||!(skill.cost.mp>0)||skill.cost.resource||skill.cost.preferResource||skill.cost.teamResource||skill.cost.hpMaxRatio||skill.cost.consumeAllLifeDebt))fail(id+': invalid preferred life debt cost');
    if(skill.cost?.consumeAllLifeDebt!==undefined&&(skill.cost.consumeAllLifeDebt!==true||skill.requiresLifeDebt!==true||skill.cost.preferLifeDebtRatio!==undefined||skill.cost.resource||skill.cost.preferResource||skill.cost.teamResource||skill.cost.hpMaxRatio))fail(id+': invalid all life debt cost');
    if(skill.requiresHpBelow!==undefined&&(!Number.isFinite(skill.requiresHpBelow)||skill.requiresHpBelow<=0||skill.requiresHpBelow>1)) fail(id+': invalid HP gate');
    if (skill.requiresFormula!==undefined && typeof skill.requiresFormula!=='boolean') fail(id+': invalid formula requirement');
    if (skill.minFormulaEntries!==undefined && (skill.requiresFormula!==true || !Number.isInteger(skill.minFormulaEntries) || skill.minFormulaEntries<1 || skill.minFormulaEntries>3)) fail(id+': invalid formula minimum');
    if (skill.formulaTag!==undefined && !['lead','break','strike','none'].includes(skill.formulaTag)) fail(id+': invalid formula tag');
    if (skill.requiresResource && (!skill.requiresResource.id || !Number.isInteger(skill.requiresResource.min) || skill.requiresResource.min < 1)) fail(id + ': invalid resource requirement');
    if (skill.requiresMode !== undefined && (typeof skill.requiresMode !== 'string' || !skill.requiresMode)) fail(id + ': invalid mode requirement');
    if (skill.activation !== undefined && !['active', 'passive'].includes(skill.activation)) fail(`${id}: invalid activation`);
    if(skill.targetTag!==undefined&&(typeof skill.targetTag!=='string'||!['ally','all_allies'].includes(skill.target)||!/^([a-z][a-z0-9_]*)$/.test(skill.targetTag)))fail(id+': invalid ally tag filter');
    if(skill.excludeSelf!==undefined&&(skill.excludeSelf!==true||!['ally','all_allies'].includes(skill.target)))fail(id+': invalid self exclusion');
    if(skill.targetElement!==undefined&&(!ELEMENTS.includes(skill.targetElement)||!['ally','all_allies'].includes(skill.target)))fail(id+': invalid elemental ally filter');
    if (skill.requiresTargetStatus !== undefined) exists('statuses',skill.requiresTargetStatus,id);
    if (!['enemy', 'enemy_splash', 'all_enemies', 'random_enemies', 'adjacent_allies', 'ally', 'all_allies', 'self'].includes(skill.target)) fail(`${id}: invalid target`);
    if (!Number.isInteger(skill.cooldown ?? 0) || (skill.cooldown ?? 0) < 0) fail(`${id}: invalid cooldown`);
    if(skill.modeVariant!==undefined){
      const {mode,abilityId}=skill.modeVariant,variant=content.abilities[abilityId];
      const owner=Object.values(content.characters).find(actor=>actor.abilities?.includes(id)),cost=variant?.cost?.resource;
      if(!owner?.combatModes?.[mode]?.allowedAbilities.includes(id)||!variant||variant.modeVariant||variant.target!==skill.target||variant.cooldown!==skill.cooldown||
        variant.cost?.mp!==skill.cost?.mp||cost&&(!owner.resources?.[cost.id]||cost.amount>owner.resources[cost.id].max)||
        variant.growthProfile!==skill.growthProfile||Object.values(content.characters).some(actor=>actor.abilities?.includes(abilityId)))fail(id+': invalid mode skill variant');
    }
    if(skill.cost?.currentMp!==undefined){
      const payment=skill.cost.currentMp;
      if(!payment||!Number.isFinite(payment.ratio)||payment.ratio<=0||payment.ratio>=1||!Number.isInteger(payment.cap)||payment.cap<1||Object.keys(skill.cost).length!==1||skill.effects.length!==1||skill.effects[0].type!=='damage'||skill.effects[0].paidMpScaling!==true)fail(id+': invalid current-MP damage cost');
    }
    if (!Number.isFinite(skill.cost?.mp ?? 0) || (skill.cost?.mp ?? 0) < 0) fail(`${id}: invalid MP cost`);
    if(skill.cost?.hpMaxRatio!==undefined && (!Number.isFinite(skill.cost.hpMaxRatio)||skill.cost.hpMaxRatio<=0||skill.cost.hpMaxRatio>=1))fail(id+': invalid HP cost');
    if (skill.cost?.preferResource) {
      const preferred=skill.cost.preferResource;
      if (skill.cost.resource || !Number.isFinite(skill.cost.mp) || skill.cost.mp<=0 || typeof preferred.id!=='string' || !preferred.id || !Number.isInteger(preferred.amount) || preferred.amount<1 || !['before','after'].includes(preferred.consumeAt) || Object.keys(preferred).some(key=>!['id','amount','consumeAt'].includes(key))) fail(id+': invalid preferred resource cost');
    }
    if (skill.cost?.resource) {
      const cost = skill.cost.resource;
      if (cost.all ? !Number.isInteger(cost.min) || cost.min < 0 : !Number.isInteger(cost.amount) || cost.amount < 1) fail(`${id}: invalid resource cost`);
      if (cost.consumeAt !== undefined && !['before', 'after'].includes(cost.consumeAt)) fail(`${id}: invalid resource consumption timing`);
    }
    if(skill.rankFromAbility!==undefined&&(skill.activation!=='passive'||!Object.values(content.characters).some(c=>c.abilities.includes(skill.rankFromAbility)&&Object.values(c.combatModes??{}).some(m=>m.roundStartAbility===skill.id||m.roundEndAbility===skill.id||m.resourceEndAbility===skill.id||m.moonlightField?.roundEndAbility===skill.id))))fail(id+': invalid periodic rank source');
    if (skill.target==='random_enemies' && (!skill.effects?.some(effect=>effect.type==='damage') || skill.effects.some(effect=>effect.type!=='damage' && effect.to!=='self'))) fail(id+': random targeting requires damage or self effects');
    if (!skill.effects?.length) fail(`${id}: requires effects`);
    if (skill.bossHeavy !== undefined && typeof skill.bossHeavy !== 'boolean') fail(`${id}: invalid bossHeavy`);
    if (skill.windup !== undefined && (!skill.windup || ![1,2].includes(skill.windup.rounds) || typeof skill.windup.message !== 'string' || !skill.windup.message)) fail(`${id}: invalid windup`);
    for (const effect of skill.effects ?? []) {
      if(effect.refreshActiveMode!==undefined&&(effect.refreshActiveMode!==true||effect.type!=='enter_mode'||!effect.entryTargetStatus||effect.entryResource))fail(id+': invalid mode refresh');
      if(effect.entryTargetStatus!==undefined){
        const rule=effect.entryTargetStatus,mark=content.statuses[rule?.id];
        if(effect.type!=='enter_mode'||effect.to!=='self'||skill.target!=='enemy'||mark?.kind!=='debuff'||
          !Number.isSafeInteger(rule.min)||rule.min<1||rule.min>(mark.maxStacks??1))
          fail(id+': invalid mode entry target status');
      }
      if(effect.consumeStatusAfterCast!==undefined&&(effect.consumeStatusAfterCast!==true||effect.type!=='damage'||skill.target!=='enemy'||!effect.consumeStatus))
        fail(id+': invalid delayed status consumption');
      if(effect.fullStackCriticalChance!==undefined&&(!effect.consumeStatusAfterCast||
        !(content.statuses[effect.consumeStatus]?.maxStacks>0)||!Number.isFinite(effect.fullStackCriticalChance)||
        effect.fullStackCriticalChance<=0||effect.fullStackCriticalChance>1))
        fail(id+': invalid full stack critical chance');
      if(effect.entryResource!==undefined&&(effect.type!=='enter_mode'||effect.to!=='self'||!effect.entryResource?.id||!Number.isSafeInteger(effect.entryResource.amount)||effect.entryResource.amount<1))fail(id+': invalid entry resource requirement');
      if(effect.followUpBonus!==undefined&&(effect.type!=='enter_mode'||!Number.isFinite(effect.followUpBonus)||effect.followUpBonus<=0||effect.followUpBonus>2))fail(id+': invalid mode follow-up coefficient');
      if (!EFFECT_TYPES.includes(effect.type)) fail(`${id}: invalid effect ${effect.type}`);
      if (['status', 'toggle_status'].includes(effect.type)) {
        exists('statuses', effect.status, id);
        if ((!content.statuses[effect.status]?.persistent || effect.duration !== undefined) && (!Number.isInteger(effect.duration) || effect.duration < 1)) fail(`${id}: invalid status duration`);
        if (effect.type === 'toggle_status' && !content.statuses[effect.status]?.persistent) fail(`${id}: toggle requires persistent status`);
      }
      if(effect.selectAlly!==undefined&&(!['grant_extra_turn','status'].includes(effect.type)||skill.target!=='self'||effect.to||effect.selectAlly.excludeSelf!==true||typeof effect.selectAlly.preferTag!=='string'||!/^([a-z][a-z0-9_]*)$/.test(effect.selectAlly.preferTag)))fail(id+': invalid ally priority');
      if(effect.selectAlly?.requireTag!==undefined&&effect.selectAlly.requireTag!==true)fail(id+': invalid strict ally tag');
      if(effect.chanceScaling!==undefined&&(effect.type!=='status'||!content.statuses[effect.status]?.skipTurn||!validStatusChance(effect.chanceScaling)))fail(id+': invalid control probability');
      if(effect.onHitStatus?.chanceScaling!==undefined&&(!content.statuses[effect.onHitStatus.status]?.skipTurn||!validStatusChance(effect.onHitStatus.chanceScaling)))fail(id+': invalid on-hit control probability');
      if(effect.to==='primary'&&(effect.type!=='damage'||!['all_enemies','enemy_splash'].includes(skill.target)))fail(id+': invalid primary-only damage');
      if(effect.hunterBonus!==undefined){
        const bonus=effect.hunterBonus,status=content.statuses[effect.status];
        if(effect.type!=='status'||effect.to!=='all_allies'||status?.kind!=='buff'||!status.damageUses||
          !Number.isFinite(bonus?.multiplier)||bonus.multiplier<=1||!Number.isInteger(bonus.chargeMultiplier)||bonus.chargeMultiplier<1)
          fail(id+': invalid hunter bonus');
      }
      if(effect.requiresDamageHit!==undefined&&(effect.requiresDamageHit!==true||!['status','bound_exposure'].includes(effect.type)||!skill.effects.some(e=>e.type==='damage')))fail(id+': invalid hit condition');
      if(effect.type==='restore_team'&&(!Object.values(content.characters).some(a=>a.resources?.[effect.resource]?.max>=effect.minimum)||!Number.isSafeInteger(effect.minimum)||effect.minimum<1||skill.activation==='passive'||!skill.effects.some(e=>e.type==='damage')))fail(id+': invalid resource recovery');
      if(effect.excludeAbilityIds!==undefined&&(effect.type!=='reduce_cooldowns'||!Array.isArray(effect.excludeAbilityIds)||effect.excludeAbilityIds.some(id=>!content.abilities[id])))fail(id+': invalid cooldown reduction exclusions');
      if(effect.type==='reduce_cooldowns'&&(!Number.isInteger(effect.amount)||effect.amount<1||effect.amount>3||!['ally','all_allies'].includes(skill.target)))fail(id+': invalid cooldown reduction');
    if(effect.type==='increase_cooldowns'&&(!Number.isInteger(effect.amount)||effect.amount<1||effect.amount>3||!Number.isInteger(effect.minCooldown??1)||(effect.minCooldown??1)<1||!['enemy','enemy_splash','all_enemies','random_enemies'].includes(skill.target)))fail(id+': invalid cooldown increase');
      if(effect.onHitStatus?.primaryStacks!==undefined&&(!(content.statuses[effect.onHitStatus.status]?.exposedElement||content.statuses[effect.onHitStatus.status]?.damageTakenUses)||effect.primaryMultiplier===undefined||!Number.isInteger(effect.onHitStatus.primaryStacks)||effect.onHitStatus.primaryStacks<1||effect.onHitStatus.primaryStacks>3))fail(id+': invalid primary exposure stacks');
      if(effect.additionalElements!==undefined&&(effect.type!=='damage'||!Array.isArray(effect.additionalElements)||effect.additionalElements.length!==1||effect.additionalElements.some(e=>!ELEMENTS.includes(e)||e===effect.element)))fail(id+': invalid additional damage element');
      if(effect.type==='extend_debuffs'&&(!Number.isInteger(effect.turns)||effect.turns<1||effect.turns>5))fail(id+': invalid debuff extension');
      if(effect.type==='command_moonlight'&&effect.hits!==undefined&&(!Number.isInteger(effect.hits)||effect.hits<1||effect.hits>6))fail(id+': invalid command hit count');
      if(effect.type==='command_moonlight'&&(!content.moonlightBlessings?.[effect.blessingId]||effect.to!==undefined||Object.keys(effect).some(key=>!['type','blessingId','multiplier','primaryMultiplier','optional','rankScaling','targetMode','spendResource','hits'].includes(key))))fail(id+': invalid moonlight command');
      if(effect.type==='command_moonlight'&&(effect.targetMode!==undefined&&(effect.targetMode!=='selected'||skill.target!=='enemy'||!['anchored_enemies','selected'].includes(content.moonlightBlessings?.[effect.blessingId]?.targetMode))||effect.spendResource!==undefined&&(!effect.spendResource||Object.keys(effect.spendResource).some(k=>!['id','max'].includes(k))||!['enemy','all_enemies'].includes(skill.target)||!Number.isInteger(effect.spendResource.max)||effect.spendResource.max<1||effect.spendResource.max>6||!Object.values(content.characters).some(a=>a.abilities.includes(skill.id)&&a.resources?.[effect.spendResource.id]?.max>=effect.spendResource.max))))fail(id+': invalid targeted moonlight command');
      if(effect.type==='command_moonlight'&&content.moonlightBlessings?.[effect.blessingId]?.targetMode==='selected'&&(effect.targetMode!=='selected'||effect.primaryMultiplier!==undefined))fail(id+': single-target blessing requires a selected enemy');
      if(effect.type==='command_moonlight'&&effect.rankScaling!==undefined&&(typeof effect.rankScaling!=='boolean'||effect.rankScaling&&(!(skill.rankable===true&&skill.growthProfile!=='fixed'||skill.activation==='passive'&&content.abilities[skill.rankFromAbility]?.rankable)||effect.multiplier===undefined)))fail(id+': invalid moonlight command rank scaling');
      if(effect.type==='command_moonlight'&&(effect.optional!==undefined&&typeof effect.optional!=='boolean'||effect.primaryMultiplier!==undefined&&(!Number.isFinite(effect.primaryMultiplier)||effect.primaryMultiplier<=0||effect.primaryMultiplier>10)))fail(id+': invalid moonlight command options');
      if(effect.type==='command_moonlight'&&effect.multiplier!==undefined&&(!Number.isFinite(effect.multiplier)||effect.multiplier<=0||effect.multiplier>10))fail(id+': invalid moonlight command multiplier');
      if(effect.spentLifeDebtRatio!==undefined&&(effect.type!=='heal'||effect.to!=='self'||skill.cost?.consumeAllLifeDebt!==true||!Number.isFinite(effect.spentLifeDebtRatio)||effect.spentLifeDebtRatio<=0||effect.spentLifeDebtRatio>2||effect.multiplier!==undefined||effect.flat!==undefined||effect.scalingStat!==undefined||effect.scalingStats!==undefined))fail(id+': invalid spent life debt heal');
      if(effect.debtMaxHpRatio!==undefined&&(effect.type!=='status'||!content.statuses[effect.status]?.healingDebt||!Number.isFinite(effect.debtMaxHpRatio)||effect.debtMaxHpRatio<=0||effect.debtMaxHpRatio>content.statuses[effect.status].healingDebt.capMaxHpRatio))fail(id+': invalid healing debt ratio');
      if(content.statuses[effect.status]?.healingDebt&&(effect.type!=='status'||effect.duration!==undefined||effect.stacks!==undefined||effect.charges!==undefined||effect.linkedStatuses))fail(id+': healing debt requires an untimed status');
      if (effect.onHitStatus&&content.statuses[effect.onHitStatus.status]?.healingDebt)fail(id+': apply healing debt with a status effect');
      if(effect.linkedStatuses?.some(statusId=>content.statuses[statusId]?.healingDebt))fail(id+': healing debt cannot be linked');
      if (effect.linkedStatuses !== undefined) {
        const primary = content.statuses[effect.status];
        if (effect.type !== 'toggle_status' || !Array.isArray(effect.linkedStatuses) || !effect.linkedStatuses.length
          || new Set(effect.linkedStatuses).size !== effect.linkedStatuses.length
          || effect.linkedStatuses.includes(effect.status) || effect.duration !== undefined || primary?.consumeOnAttack || primary?.expiresOnShieldGain) fail(`${id}: invalid linked statuses`);
        else for (const statusId of effect.linkedStatuses) {
          exists('statuses', statusId, id);
          const linked = content.statuses[statusId];
          if (!linked?.persistent || linked.kind !== 'buff' || !linked.modifiers || linked.modifiers.attackMultiplier !== undefined
            || ['consumeOnAttack', 'expiresOnShieldGain', 'skipTurn', 'regen', 'onDamagedResource', 'onAttackResource', 'damageOverTime', 'cover', 'taunt', 'blockResourceGain', 'effectImmunity'].some(key => linked[key])) fail(`${id}: linked statuses require persistent modifier buffs`);
        }
      }
      if(effect.bonusVsExposure!==undefined&&(effect.type!=='damage'||!Number.isFinite(effect.bonusVsExposure)||effect.bonusVsExposure<=0||effect.bonusVsExposure>2))fail(id+': invalid exposure damage bonus');
      if(effect.onHitDispelCount!==undefined&&(effect.type!=='damage'||!Number.isInteger(effect.onHitDispelCount)||effect.onHitDispelCount<1||effect.onHitDispelCount>10))fail(id+': invalid on-hit dispel');
      if(effect.targetHpAmplification!==undefined){
        const rule=effect.targetHpAmplification;
        if(effect.type!=='damage'||!rule||!Number.isFinite(rule.above)||rule.above<=0||rule.above>=1||
          !Number.isFinite(rule.ratio)||rule.ratio<=0||rule.ratio>2)fail(id+': invalid target HP amplification');
      }
      if (effect.onHitStatus !== undefined) {
        exists('statuses',effect.onHitStatus?.status,id);
        const onHit = content.statuses[effect.onHitStatus?.status];
        if (effect.type !== 'damage' || ((!onHit?.persistent || effect.onHitStatus.duration !== undefined) && (!Number.isInteger(effect.onHitStatus?.duration) || effect.onHitStatus.duration < 1))) fail(id + ': invalid on-hit status');
        if (effect.onHitStatus?.stacks !== undefined && (!(onHit?.exposedElement||onHit?.damageTakenUses) || !Number.isInteger(effect.onHitStatus?.stacks) || effect.onHitStatus?.stacks < 1 || effect.onHitStatus?.stacks > onHit.maxStacks)) fail(id + ': invalid on-hit exposure stacks');
      }
      if(effect.charges!==undefined&&(effect.type!=='status'||!(content.statuses[effect.status]?.buffRejection||content.statuses[effect.status]?.consumeOnPaidSkill||content.statuses[effect.status]?.damageUses)||!Number.isInteger(effect.charges)||effect.charges<1||effect.charges>99))fail(id+': invalid status charges');
      if (effect.stacks !== undefined && !['bound_exposure','selected_ally_exposure'].includes(effect.type) && (effect.type !== 'status' || !content.statuses[effect.status]?.maxStacks || !Number.isInteger(effect.stacks) || effect.stacks < 1 || effect.stacks > content.statuses[effect.status].maxStacks)) fail(id + ': invalid status stacks');
      if (effect.extraStacksIfPresent !== undefined && (effect.type !== 'status' || !Number.isInteger(effect.extraStacksIfPresent) || effect.extraStacksIfPresent < 1 || !content.statuses[effect.status]?.maxStacks)) fail(`${id}: invalid conditional status stacks`);
      if (effect.type === 'formula_field' && (skill.target!=='self' || typeof effect.name!=='string' || !effect.name.trim() || !Number.isInteger(effect.durationRounds) || effect.durationRounds<1 || !Array.isArray(effect.sequence) || effect.sequence.length!==3 || new Set(effect.sequence).size!==3 || effect.sequence.some(tag=>!['lead','break','strike'].includes(tag)) || !/^\/art\/[a-z0-9_-]+\.svg$/.test(effect.background))) fail(id+': invalid formula field');
      if (effect.type === 'edit_formula' && (skill.target!=='self' || skill.requiresFormula!==true || !skill.minFormulaEntries)) fail(id+': invalid formula edit');
      if (effect.type === 'end_formula' && !(skill.target==='self' || effect.to==='self')) fail(id+': formula must end on its owner');
      if (effect.formulaScaling && !skill.effects.some(effect=>effect.type==='end_formula' && (skill.target==='self'||effect.to==='self'))) fail(id+': formula finisher must close its field');
      if (effect.formulaScaling!==undefined && (effect.type!=='damage' || skill.requiresFormula!==true || skill.minFormulaEntries!==3 || !Number.isFinite(effect.formulaScaling.perCorrect) || effect.formulaScaling.perCorrect<=0 || effect.formulaScaling.perCorrect>2 || !Number.isFinite(effect.formulaScaling.perfectPenetration) || effect.formulaScaling.perfectPenetration<0 || effect.formulaScaling.perfectPenetration>1)) fail(id+': invalid formula scaling');
      if (effect.type === 'turn_order_field' && (skill.target !== 'self' || typeof effect.name !== 'string' || !effect.name || !Number.isInteger(effect.durationRounds) || effect.durationRounds < 1)) fail(id + ': invalid turn-order field');
      for(const f of [effect.type==='turn_order_field'&&effect.kind==='speed_shift'?effect:null,effect.arena].filter(Boolean))if(effect.type!=='turn_order_field'||f.kind!=='speed_shift'||!Number.isFinite(f.allySpeed)||!Number.isFinite(f.enemySpeed)||Math.abs(f.allySpeed)>1||Math.abs(f.enemySpeed)>1)fail(id+': invalid speed field');
      if (['enter_mode','prepare_mode'].includes(effect.type) && (typeof effect.mode !== 'string' || !effect.mode || skill.target !== 'self'&&effect.to!=='self')) fail(id + ': invalid enter mode');
      if (effect.type === 'end_mode' && (typeof effect.mode !== 'string' || !effect.mode || !Object.values(content.characters).some(character => character.combatModes?.[effect.mode]))) fail(id + ': unknown end mode');
      if(effect.type==='dispel' && (!['enemy','all_enemies','enemy_splash'].includes(skill.target)||!(effect.all===true&&effect.count===undefined||effect.all===undefined&&Number.isInteger(effect.count)&&effect.count>0))) fail(id+': invalid dispel');
      if(effect.perTargetBuff!==undefined && (effect.type!=='damage'||!Number.isFinite(effect.perTargetBuff)||effect.perTargetBuff<=0||!Number.isInteger(effect.maxTargetBuffs)||effect.maxTargetBuffs<1||effect.maxTargetBuffs>10))fail(id+': invalid target buff scaling');
      if(effect.maxTargetBuffs!==undefined&&effect.perTargetBuff===undefined)fail(id+': missing target buff scaling');
      if (effect.type==='summon_companion' && (typeof effect.companion!=='string' || !effect.companion || skill.target!=='self')) fail(id+': invalid companion summon');
      if (effect.type==='summon_enemy' && (typeof effect.enemyId!=='string' || !content.enemies[effect.enemyId] || !Number.isInteger(effect.count) || effect.count<1 || effect.count>4 || !Number.isInteger(effect.maxAdds) || effect.maxAdds<1 || effect.maxAdds>8 || effect.to!=='self' || (effect.addTag!==undefined&&(typeof effect.addTag!=='string'||!effect.addTag.trim())) || (effect.removeOnDefeat!==undefined&&effect.removeOnDefeat!==true))) fail(id+': invalid enemy summon');
      if (effect.primaryMultiplier !== undefined && (!(['damage','command_moonlight'].includes(effect.type)&&['all_enemies','enemy_splash'].includes(skill.target)||effect.type==='shield'&&skill.target==='all_allies') || !Number.isFinite(effect.primaryMultiplier) || effect.primaryMultiplier < 0)) fail(id + ': invalid primary damage');
      if(effect.type==='revive' && (skill.target!=='all_allies'
        || (effect.hpRatio!==undefined&&(!Number.isFinite(effect.hpRatio)||effect.hpRatio<=0||effect.hpRatio>1))
        || (effect.mpRatio!==undefined&&(!Number.isFinite(effect.mpRatio)||effect.mpRatio<=0||effect.mpRatio>1))
        || Object.keys(effect).some(key=>!['type','hpRatio','mpRatio'].includes(key)))) fail(id+': invalid revive');
      if (effect.type === 'damage') {
        if (!ELEMENTS.includes(effect.element)) fail(`${id}: invalid damage element`);
        if (!['physical', 'magical'].includes(effect.damageType)) fail(`${id}: invalid damage type`);
        if (effect.consumeStatus) exists('statuses', effect.consumeStatus, id);
      }
      for (const key of ['multiplier', 'perResource', 'perStack', 'flat', 'lowHpBonus', 'speedMultiplier']) {
        if (effect[key] !== undefined && (!Number.isFinite(effect[key]) || effect[key] < 0)) fail(`${id}: invalid effect ${key}`);
      }
      if (effect.speedMultiplier !== undefined && (effect.type !== 'damage' || effect.damageType !== 'physical')) fail(`${id}: speedMultiplier requires physical damage`);
      if (effect.scalingStat !== undefined && (!['damage', 'heal', 'shield'].includes(effect.type) || !['attack', 'magic', 'defense', 'resistance', 'maxHp'].includes(effect.scalingStat))) fail(`${id}: invalid support scaling stat`);
      if (effect.scalingStats!==undefined && (!['heal','shield'].includes(effect.type) || effect.scalingStat!==undefined || !Array.isArray(effect.scalingStats) || !effect.scalingStats.length || effect.scalingStats.length>4 || new Set(effect.scalingStats).size!==effect.scalingStats.length || effect.scalingStats.some(key=>!['attack','magic','defense','resistance','speed'].includes(key)))) fail(id+': invalid average scaling stats');
      if (effect.durationRounds!==undefined && (!['shield','turn_order_field','formula_field','performance_stage'].includes(effect.type) || !Number.isInteger(effect.durationRounds) || effect.durationRounds<1)) fail(id+': invalid shield round duration');
      if (effect.type === 'resource') {
        if (!effect.resource || (effect.amount === undefined && effect.maxMpRatio === undefined)
          || (effect.amount !== undefined && (!Number.isInteger(effect.amount) || effect.amount < 1))) fail(`${id}: invalid resource effect`);
      }
      if (effect.maxMpRatio !== undefined && (effect.type !== 'resource' || effect.resource !== 'mp'
        || !Number.isFinite(effect.maxMpRatio) || effect.maxMpRatio <= 0 || effect.maxMpRatio > 1)) fail(`${id}: invalid MP restore ratio`);
      if(effect.paidMpScaling!==undefined&&(effect.paidMpScaling!==true||effect.type!=='damage'||!skill.cost?.currentMp))fail(id+': invalid MP-paid damage effect');
      if (effect.penetration !== undefined && (!Number.isFinite(effect.penetration) || effect.penetration < 0 || effect.penetration > 1)) fail(`${id}: invalid penetration`);
      if(effect.lifeStealRatio!==undefined&&(effect.type!=='damage'||!Number.isFinite(effect.lifeStealRatio)||effect.lifeStealRatio<=0||effect.lifeStealRatio>1))fail(id+': invalid life steal');
      if (effect.hits !== undefined && (!Number.isInteger(effect.hits) || effect.hits < 1 || effect.hits > 20)) fail(`${id}: invalid hits`);
      if (effect.to && !['self', 'targets','primary','all_allies','selected_ally'].includes(effect.to)) fail(`${id}: invalid effect recipient`);
    }
  }
  for (const [id, status] of Object.entries(content.statuses)) {
    if(status.hitDamageGrowth!==undefined&&(status.kind!=='buff'||!Number.isFinite(status.hitDamageGrowth)||status.hitDamageGrowth<=0||status.hitDamageGrowth>0.5))fail(id+': invalid hit damage growth');
    if (!['buff', 'debuff'].includes(status.kind)) fail(`${id}: invalid status kind`);
    if(status.modifiers?.directDamageReduction!==undefined&&(status.kind!=='buff'||!Number.isFinite(status.modifiers.directDamageReduction)||status.modifiers.directDamageReduction<=0||status.modifiers.directDamageReduction>.75))fail(id+': invalid direct damage guard');
    if(status.bypassedByBuffedAttacker!==undefined&&(status.bypassedByBuffedAttacker!==true||status.kind!=='buff'||!Number.isInteger(status.maxStacks)||status.maxStacks<1||!Number.isFinite(status.modifiers?.damageReduction)||status.modifiers.damageReduction<=0||status.modifiers.damageReduction*status.maxStacks>.75))fail(id+': invalid skill-aware barrier');
    for(const key of ['healingReceivedReduction','shieldReceivedReduction'])if(status[key]!==undefined&&(!Number.isFinite(status[key])||status[key]<0||status[key]>1||status.kind!=='debuff'))fail(id+': invalid recipient reduction');
    if(status.healingDebt!==undefined){
      const debt=status.healingDebt;
      if(status.kind!=='debuff'||status.persistent!==true||status.durationClock||status.defaultDuration||status.maxStacks||status.damageOverTime||status.consumeOnAttack||!Number.isFinite(debt?.maxHpRatio)||debt.maxHpRatio<=0||!Number.isFinite(debt?.capMaxHpRatio)||debt.capMaxHpRatio<=0||debt.capMaxHpRatio>.5||debt.maxHpRatio>debt.capMaxHpRatio)fail(id+': invalid healing debt');
    }
    if(status.encounterBound!==undefined&&(status.encounterBound!==true||status.kind!=='debuff'||!status.persistent))fail(id+': invalid encounter-bound debuff');
    if(status.defaultDuration!==undefined&&(!Number.isInteger(status.defaultDuration)||status.defaultDuration<1))fail(id+': invalid default duration');
    if(status.buffRejection!==undefined&&(status.kind!=='debuff'||!Number.isInteger(status.buffRejection?.charges)||status.buffRejection.charges<1||!status.persistent))fail(id+': invalid buff rejection');
    if(status.dispelImmune!==undefined&&status.dispelImmune!==true)fail(id+': invalid dispel immunity');
    if(status.consumeOnPaidSkill!==undefined&&(status.consumeOnPaidSkill!==true||status.kind!=='debuff'||!status.persistent||!Number.isInteger(status.charges)||status.charges<1||!Number.isFinite(status.mpCostIncrease)||status.mpCostIncrease<=0))fail(id+': invalid paid skill interference');
    if(status.bypassEvasion!==undefined&&(status.bypassEvasion!==true||status.kind!=='buff'))fail(id+': invalid evasion bypass');
    if(status.preventDeath!==undefined&&(status.preventDeath!==true||status.kind!=='buff'||status.durationClock!=='round'||status.persistent))fail(id+': invalid prevent death');
    if (status.weaknessMultiplier !== undefined && (status.kind !== 'buff' || !Number.isFinite(status.weaknessMultiplier) || status.weaknessMultiplier <= WEAKNESS_MULTIPLIER || status.weaknessMultiplier > 2 || status.modifiersPerStack || status.consumeOnAttack)) fail(id + ': invalid weakness multiplier');
    if (status.exposedElement !== undefined && (status.kind !== 'debuff' || !ELEMENTS.includes(status.exposedElement) || status.maxStacks !== 3 || status.modifiersPerStack || status.damageOverTime || status.consumeOnAttack)) fail(id + ': invalid elemental exposure');
    if (status.modifiersPerStack !== undefined && (status.modifiersPerStack !== true || !Number.isInteger(status.maxStacks) || status.maxStacks < 1)) fail(id + ': invalid stack modifiers');
    if (status.modifierGroup !== undefined && (typeof status.modifierGroup !== 'string' || !status.modifierGroup)) fail(id + ': invalid modifier group');
    if (status.durationClock !== undefined && !['main_turn','round'].includes(status.durationClock)) fail(id + ': invalid duration clock');
    if (status.durationClock==='round' && (status.persistent || status.damageOverTime || status.turnStartAbility || status.consumeOnAttack || status.skipTurn)) fail(id+': invalid round-clock status');
    if (status.magicRefresh !== undefined && (!Number.isInteger(status.magicRefresh?.duration) || status.magicRefresh.duration < 1 || status.magicRefresh.oncePerRound !== true || status.kind !== 'debuff')) fail(id + ': invalid magic refresh');
    if(status.elementDamageBonus!==undefined&&(status.kind!=='buff'||!ELEMENTS.includes(status.elementDamageBonus?.element)||!Number.isFinite(status.elementDamageBonus?.ratio)||status.elementDamageBonus.ratio<=0||status.elementDamageBonus.ratio>10))fail(id+': invalid elemental damage buff');
    if(status.counterDamageBonus!==undefined&&(!status.damageUses||!Number.isFinite(status.counterDamageBonus)||status.counterDamageBonus<=0||status.counterDamageBonus>1))fail(id+': invalid counter amplification buff');
    if(status.damageUses!==undefined&&(!Number.isInteger(status.damageUses)||status.damageUses<1||status.damageUses>99||status.kind!=='buff'||status.persistent!==true||status.consumeOnAttack||status.effectImmunity||status.maxStacks||status.damageOverTime||status.durationClock||!(status.counterDamageBonus>0||status.flatMagicSkill===true||status.elementDamageBonus?.ratio>0||(status.modifiers?.criticalChanceBonus??0)>0||(status.modifiers?.damageBonus??0)>0||(status.modifiers?.damageBonusPhysical??0)>0||(status.modifiers?.damageBonusMagical??0)>0)))fail(id+': invalid damage-use buff');
    if(status.damageTakenUses!==undefined&&(status.kind!=='debuff'||!status.persistent||!Number.isSafeInteger(status.maxStacks)||status.maxStacks<1||!(status.damageTakenUses>0&&status.damageTakenUses<=1)))fail(id+': invalid damage vulnerability uses');
    if(status.criticalChanceSource!==undefined&&(status.criticalChanceSource!=='gear'||status.kind!=='buff'||!(status.modifiers?.criticalChanceBonus>0)))fail(id+': invalid critical chance source');
    if(status.criticalScaling!==undefined&&(![true,'attack','magic'].includes(status.criticalScaling)||status.kind!=='buff'||status.durationClock!==undefined&&status.durationClock!=='main_turn'||status.consumeOnAttack||status.damageUses))fail(id+': invalid critical scaling buff');
    if(status.suppressCritical!==undefined&&(status.suppressCritical!==true||status.kind!=='debuff'||status.durationClock!=='main_turn'))fail(id+': invalid critical suppression');
    if(status.modifiers?.criticalChanceBonus!==undefined&&(status.kind!=='buff'||!Number.isFinite(status.modifiers.criticalChanceBonus)||status.modifiers.criticalChanceBonus<=0||status.modifiers.criticalChanceBonus>1||status.consumeOnAttack))fail(id+': invalid critical chance buff');
    if(status.modifiers?.criticalDamageBonus!==undefined&&(status.kind!=='buff'||!Number.isFinite(status.modifiers.criticalDamageBonus)||status.modifiers.criticalDamageBonus<=0||status.modifiers.criticalDamageBonus>10||status.consumeOnAttack||status.damageUses))fail(id+': invalid critical damage buff');
    if(status.modifiers?.maxHp!==undefined&&(!Number.isFinite(status.modifiers.maxHp)||status.modifiers.maxHp<=0||status.modifiers.maxHp>2||status.kind!=='buff'||status.consumeOnAttack||status.modifiersPerStack))fail(id+': invalid HP capacity buff');
    if(status.modifiers?.maxMp!==undefined&&(!Number.isFinite(status.modifiers.maxMp)||status.modifiers.maxMp<=0||status.modifiers.maxMp>2||status.kind!=='buff'||status.consumeOnAttack))fail(id+': invalid MP capacity buff');
    if (status.effectImmunity !== undefined) {
      const immunity = status.effectImmunity;
      if (!immunity || status.kind !== 'buff' || !Number.isInteger(immunity.charges) || immunity.charges < 1 || typeof immunity.hostileOnly !== 'boolean') fail(`${id}: invalid effect immunity`);
    }
    if (status.turnStartAbility !== undefined) {
      exists('abilities', status.turnStartAbility, id);
      const skill = content.abilities[status.turnStartAbility];
      if (status.kind !== 'buff' || status.persistent || status.consumeOnAttack || status.damageOverTime
        || !skill || skill.activation !== 'passive' || skill.target !== 'all_enemies' || skill.cost || skill.cooldown || skill.windup
        || skill.effects?.some(effect => effect.type !== 'damage')) fail(`${id}: invalid turn-start attack`);
    }
    for (const key of ['persistent', 'expiresOnShieldGain', 'skipTurn']) {
      if (status[key] !== undefined && typeof status[key] !== 'boolean') fail(`${id}: invalid ${key}`);
    }
    if (status.coverArea !== undefined && (status.coverArea !== true || status.cover !== true)) fail(`${id}: invalid area cover`);
    if (status.coverTeam !== undefined && (status.coverTeam !== true || status.cover !== true)) fail(`${id}: invalid team cover`);
    if (status.coverReactions !== undefined && (status.coverReactions !== true || status.cover !== true)) fail(`${id}: invalid reaction cover`);
    if (status.persistent && (status.skipTurn || status.damageOverTime)) fail(`${id}: persistent status cannot skip turns or deal periodic damage`);
    if (status.mpCostReduction!==undefined && (!Number.isFinite(status.mpCostReduction) || status.mpCostReduction<=0 || status.mpCostReduction>=1 || status.kind!=='buff' || !status.persistent)) fail(id+': invalid MP reduction status');
    if (status.skipMainOnly!==undefined&&(status.skipMainOnly!==true||!status.skipTurn||status.durationClock!=='main_turn'))fail(id+': invalid main-turn stun');
    if (status.skipTurn && status.kind !== 'debuff') fail(`${id}: skipTurn must be a debuff`);
    for (const key of ['damageVsShielded', 'damageTakenBonus', 'directDamageTakenBonus', 'effectDamageTakenBonus']) {
      if (status.modifiers?.[key] !== undefined && (!Number.isFinite(status.modifiers[key]) || status.modifiers[key] < 0)) fail(`${id}: invalid ${key}`);
    }
    if (status.modifiers?.attackMultiplier !== undefined && (!Number.isFinite(status.modifiers.attackMultiplier) || status.modifiers.attackMultiplier <= 0 || status.consumeOnAttack !== true)) fail(`${id}: invalid next attack multiplier`);
    if (status.onAttackResource !== undefined) {
      const trigger = status.onAttackResource;
      if (!trigger || typeof trigger !== 'object' || Array.isArray(trigger)
        || typeof trigger.resource !== 'string' || !trigger.resource
        || !Number.isFinite(trigger.chance) || trigger.chance <= 0 || trigger.chance > 1
        || !Number.isInteger(trigger.amount ?? 1) || (trigger.amount ?? 1) < 1) fail(`${id}: invalid attack resource trigger`);
    }
    if (status.maxStacks!==undefined && (!Number.isInteger(status.maxStacks) || status.maxStacks<1 || status.maxStacks>99)) fail(id+': invalid stack cap');
    if (status.damageOverTime !== undefined) {
      const dot = status.damageOverTime;
      if (!dot || typeof dot !== 'object' || !['attack', 'magic'].includes(dot.scalingStat)
        || !Number.isFinite(dot.flat ?? 0) || (dot.flat ?? 0) < 0
        || !Number.isFinite(dot.multiplier ?? 0) || (dot.multiplier ?? 0) < 0
        || (dot.flat ?? 0) + (dot.multiplier ?? 0) <= 0 || status.kind !== 'debuff') fail(`${id}: invalid damage over time`);
    }
  }
  for (const [id, upgrade] of Object.entries(content.upgrades)) {
    exists('characters', upgrade.characterId, id);
    if (!upgrade.requires?.storyFlag) fail(`${id}: requires story flag`);
    for (const change of upgrade.changes ?? []) {
      if (change.type === 'unlock_ability') exists('abilities', change.ability, id);
      else if (change.type === 'replace_ability') {
        exists('abilities', change.from, id);
        exists('abilities', change.to, id);
      } else if (change.type === 'resource_max') {
        if (!content.characters[upgrade.characterId]?.resources?.[change.resource] || !Number.isInteger(change.max) || change.max < 1) fail(`${id}: invalid resource upgrade`);
      } else if(change.type==='skill_rank_floor'){
        const owned=Object.values(content.abilities).some(skill=>skill.masterySource==='story'&&(skill.skillLineId??skill.id)===change.lineId&&Object.values(content.upgrades).filter(u=>u.characterId===upgrade.characterId).some(u=>u.changes.some(c=>c.ability===skill.id||c.to===skill.id)));
        if(!owned||!Number.isInteger(change.rank)||change.rank<6||change.rank>8||Object.keys(change).some(k=>!['type','lineId','rank'].includes(k)))fail(id+': invalid story skill rank reward');
      } else if (change.type === 'set_passive') {
        if (!validReactivePassive(change.passive,content,content.characters[upgrade.characterId])) fail(`${id}: invalid passive upgrade`);
      } else fail(`${id}: unknown upgrade operation`);
    }
  }
  for (const [id, encounter] of Object.entries(content.encounters)) {
    if(!Number.isInteger(encounter.enemyLevel)||encounter.enemyLevel<1||encounter.enemyLevel>99)fail(id+": invalid encounter level");
    if(encounter.enemyLevel>50&&encounter.hpScalingVersion!==2&&!['east_key','east_hunt'].includes(encounter.category)&&!encounter.superLevels&&encounter.rewardTier!=='super'&&!encounter.travelerStory)fail(id+': invalid encounter level');
    if(encounter.fixedEnemyLevel!==undefined&&(!Number.isInteger(encounter.fixedEnemyLevel)||encounter.fixedEnemyLevel!==encounter.enemyLevel))fail(id+': invalid fixed enemy level');
    if(encounter.allowedDifficulties!==undefined&&(!Array.isArray(encounter.allowedDifficulties)||!encounter.allowedDifficulties.length||new Set(encounter.allowedDifficulties).size!==encounter.allowedDifficulties.length||encounter.allowedDifficulties.some(key=>!content.progressionRules?.default?.questDifficulties[key])))fail(id+': invalid allowed difficulties');
    if(encounter.referenceLevel!==undefined&&(!Number.isInteger(encounter.referenceLevel)||encounter.referenceLevel<1||encounter.referenceLevel>99))fail(id+': invalid encounter reference level');
    if(encounter.hpReferenceLevel!==undefined&&(!Number.isInteger(encounter.hpReferenceLevel)||encounter.hpReferenceLevel<1||encounter.hpReferenceLevel>99))fail(id+': invalid HP reference level');
    try {
      const profile=enemyHpProfile(encounter);
      enemyHpFactor(encounter.enemyLevel,profile,content,encounter.hpScalingVersion);
      for(const enemyId of new Set([...(encounter.enemies??[]),...(encounter.waves??[]).flat()])) {
        const enemy=content.enemies[enemyId];if(enemy)enemyHpFactor(encounter.hpReferenceLevel??enemy.hpReferenceLevel??encounter.referenceLevel??enemy.referenceLevel,profile,content,encounter.hpScalingVersion);
      }
    } catch { fail(id+': invalid encounter HP scaling'); }
    if(encounter.defaultDifficulty!==undefined&&!content.progressionRules?.default?.questDifficulties[encounter.defaultDifficulty])fail(id+": invalid default difficulty");
    if (encounter.requires !== undefined &&
      (!encounter.requires || typeof encounter.requires !== 'object' || Array.isArray(encounter.requires)
        || !(typeof encounter.requires.storyFlag === 'string' && encounter.requires.storyFlag.trim() || typeof encounter.requires.firstClear === 'string' && content.encounters[encounter.requires.firstClear] || Array.isArray(encounter.requires.firstClears) && encounter.requires.firstClears.length>0)
        || (encounter.requires.storyFlag !== undefined && (typeof encounter.requires.storyFlag !== 'string' || !encounter.requires.storyFlag.trim()))
        || (encounter.requires.firstClear !== undefined && (!content.encounters[encounter.requires.firstClear] || encounter.requires.firstClear === id))))
      fail(`${id}: invalid quest unlock requirement`);
    if (encounter.requires?.firstClears!==undefined && (!Array.isArray(encounter.requires.firstClears)||!encounter.requires.firstClears.length||new Set(encounter.requires.firstClears).size!==encounter.requires.firstClears.length||encounter.requires.firstClears.some(key=>key===id||!content.encounters[key]))) fail(id+': invalid prerequisite chapters');
    if (encounter.requiredPartyIds !== undefined && (!Array.isArray(encounter.requiredPartyIds) || !encounter.requiredPartyIds.length || new Set(encounter.requiredPartyIds).size !== encounter.requiredPartyIds.length || encounter.requiredPartyIds.some(characterId=>!content.characters[characterId]))) fail(`${id}: invalid required party`);
    if (encounter.requiredPartyFirstClearOnly !== undefined &&
      (encounter.requiredPartyFirstClearOnly !== true || !encounter.requiredPartyIds?.length || (encounter.category!=='north_key' && !encounter.firstClearRewards?.length)))
      fail(id + ': invalid first-clear party requirement');
    if (encounter.waves !== undefined) {
      if ((!encounter.travelerStory && !['chronicle','east_key','east_hunt','north_key'].includes(encounter.category)) || !Array.isArray(encounter.waves) || encounter.waves.length<2 || encounter.waves.length>20 || JSON.stringify(encounter.enemies)!==JSON.stringify(encounter.waves[0])) fail(id+': invalid story waves');
      else for(const wave of encounter.waves) {
        if (!Array.isArray(wave) || !wave.length || wave.length>4 || wave.some(enemy=>!content.enemies[enemy]) || (wave.length!==1 && wave.some(enemy=>content.enemies[enemy]?.boss))) fail(id+': invalid story wave enemies');
      }
    }
    if(encounter.victoryEnemyId!==undefined&&(!['north_key','north_super'].includes(encounter.category)||encounter.waves||!encounter.enemies?.includes(encounter.victoryEnemyId)))fail(id+': invalid surrender condition');
    if(encounter.victoryLog!==undefined&&(encounter.category!=='north_key'||typeof encounter.victoryLog!=='string'||!encounter.victoryLog.trim()))fail(id+': invalid northern victory text');
    if (!encounter.enemies?.length) fail(`${id}: requires enemies`);
    for (const enemy of encounter.enemies ?? []) exists('enemies', enemy, id);
    validateEncounterBosses(encounter,content,fail);
    const enemies=encounter.enemies?.map(enemy=>content.enemies[enemy]).filter(Boolean)??[];
    if (enemies.some(enemy => enemy.boss) && encounter.enemies.length !== 1 && encounter.bossEncounter?.type!=='linked_bosses' && !northKe4FormationLimit(encounter,enemies) && !northKe5FormationAllowed(encounter,enemies) && !northKe6FormationAllowed(encounter,enemies) && !northKe7FormationAllowed(encounter,enemies)) fail(`${id}: scripted boss requires a solo encounter`);
    if(encounter.rewardTier==='super'&&encounter.enemies?.length===1){const boss=content.enemies[encounter.enemies[0]];if(boss&&!boss.boss&&!boss.controlImmunities?.includes('stun'))fail(id+': superboss requires stun immunity');}
    if (enemies.some(enemy=>enemy.nirvanaPart||enemy.northKe6Role) && !northKe6FormationAllowed(encounter,enemies)) fail(id+': invalid KE6 formation');
    if (enemies.some(enemy=>['wing','paladinos'].includes(enemy.northKe5)) && !northKe5FormationAllowed(encounter,enemies))
      fail(id+': invalid Paladinos formation');
    exists('music', encounter.bgm ?? 'normal', id);
    if(encounter.category!==undefined&&!['bounty','chronicle','east_key','east_hunt','east_super','north_key','north_super','trial','academy_special','mirage','casebook'].includes(encounter.category)) fail(id+': invalid quest category');
    if(encounter.rewardPolicy!==undefined&&!['none'].includes(encounter.rewardPolicy))fail(id+': invalid reward policy');
    if(encounter.superLevels!==undefined&&(encounter.rewardTier!=='super'||!encounter.enemies?.every(key=>content.enemies[key]?.boss||content.enemies[key]?.controlImmunities?.includes('stun'))||JSON.stringify(encounter.superLevels)!=='[60,70,80,90]'))fail(id+': invalid super level selection');
    if(encounter.category==='bounty'&&(encounter.rewardTier!=='boss'||encounter.travelerStory||!encounter.requires?.firstClears?.length)) fail(id+': invalid bounty');
    if (encounter.firstClearRewards !== undefined) {
      if (!Array.isArray(encounter.firstClearRewards) || !encounter.firstClearRewards.length) fail(`${id}: invalid first clear rewards`);
      else for (const reward of encounter.firstClearRewards) {
        if (!reward || !['character', 'duplicate', 'gear_slot', 'upgrade', 'exclusive', 'gear_recipe', 'currency', 'exclusive_recipe'].includes(reward.type)) fail(`${id}: invalid first clear reward type`);
        else if(reward.type==='currency'){if(!FIRST_CLEAR_CURRENCIES.includes(reward.currency)||!Number.isSafeInteger(reward.amount)||reward.amount<=0)fail(id+': invalid first-clear currency');}
        else if(reward.type==='exclusive_recipe'){exists('exclusiveGear',reward.templateId,id);if(content.exclusiveGear?.[reward.templateId]?.requires?.firstClear!==id)fail(id+': exclusive recipe source mismatch');}
        else if (reward.type === 'gear_recipe') {
          exists('gearEffects',reward.recipeId,id);
          if(content.gearEffects?.[reward.recipeId]?.requires?.firstClear!==id) fail(id+': recipe reward source mismatch');
        }
        else if (reward.type === 'exclusive') {
          exists('exclusiveGear',reward.templateId,id);
          if (content.exclusiveGear?.[reward.templateId]?.source?.encounterId !== id) fail(id + ': exclusive reward source mismatch');
        }
        else if (reward.type === 'upgrade') exists('upgrades', reward.upgradeId, id);
        else exists('characters', reward.characterId, id);
      }
    }
  }
  for (const [id, group] of Object.entries(content.music)) {
    if (group.startAt !== undefined && (!Number.isFinite(group.startAt) || group.startAt < 0)) fail(`${id}: invalid music cue`);
    if (group.loop !== undefined && typeof group.loop !== 'boolean') fail(`${id}: invalid music loop`);
    if (!Array.isArray(group.tracks) || !group.tracks.length
      || new Set(group.tracks).size !== group.tracks.length
      || group.tracks.some(track => typeof track !== 'string' || !/^\/bgm\/[a-zA-Z0-9_-]+\.mp3$/.test(track))) fail(`${id}: invalid music tracks`);
  }
  errors.push(...validateLevelRules(content));
  errors.push(...validateEconomyContent(content));
  errors.push(...validateDungeonContent(content));
  errors.push(...validateBlacksmithContent(content));
  errors.push(...validateTravelerStories(content));
  errors.push(...validateChronicleContent(content));
  errors.push(...validateTournamentContent(content));
  errors.push(...validateTrialContent(content));
  validateSkillProcs(content,fail,ELEMENTS);
  validatePerformanceContent(content,fail,ELEMENTS);
  validateShieldGuards(content,fail);
  validateSupportCharges(content,fail,ELEMENTS);
  return errors;
}

function expandFillerCharacters(professions) {
  const characters = [];
  const abilities = [];
  for (const profession of professions) {
    for (const [index, element] of profession.elements.entries()) {
      const id = "filler_" + profession.id + "_" + element;
      const skillIds = [];
      for (const [skillIndex, skill] of profession.skills.entries()) {
        const skillId = id + ".skill_" + (skillIndex + 1);
        const damage = ["physical", "magical"].includes(skill.type);
        const effect = damage ? { type: "damage", damageType: skill.type, element } :
          skill.type === "shield" ? { type: "shield", scalingStat: "defense" } : { type: "heal" };
        const group = damage ? "damage" : skill.type;
        abilities.push({
          id: skillId, skillLineId: skillId, name: skill.name,
          description: damage ? "Gây sát thương hệ " + ELEMENT_NAMES[element] + "." :
            skill.type === "shield" ? "Tạo Khiên dựa trên DEF." : "Hồi HP dựa trên MAG.",
          target: skill.target, cost: { mp: skill.mp }, cooldown: skill.cooldown,
          effects: [{ ...effect, multiplier: skill.multiplier }],
          rankable: true, growthProfile: group, growthGroups: [group],
        });
        skillIds.push(skillId);
      }
      characters.push({
        id, name: profession.name + " · " + ELEMENT_NAMES[element], title: profession.name,
        description: ROLE_GROUPS[profession.roleGroup] + " hệ " + ELEMENT_NAMES[element] + ".",
        element, role: ROLE_GROUPS[profession.roleGroup], roleGroup: profession.roleGroup,
        releaseId: profession.firstId + index, releaseOrder: profession.releaseOrder, filler: true,
        stats: { ...profession.stats }, abilities: skillIds,
        basicDamageType: ["magical_dps", "defensive_support"].includes(profession.roleGroup) ? "magical" : "physical",
      });
    }
  }
  return { characters, abilities };
}

/**
 * @param {{ [collection: string]: any[] }} input
 * @param {{groupId:string, featured:string[]|null}} [promotion]
 */
export function assembleContent({ fillerCharacters = [], ...collections }, promotion) {
  const filler = expandFillerCharacters(fillerCharacters);
  for (const collection of ["characters", "abilities"]) {
    if (filler[collection].length) collections[collection] = [...collections[collection], ...filler[collection]];
  }
  const content = promotion ? {promotion} : {};
  for (const [name, items] of Object.entries(collections)) {
    const ids = new Set();
    for (const item of items) {
      if (!item.id || ids.has(item.id)) throw new Error(`${name}: duplicate or missing id ${item.id}`);
      ids.add(item.id);
    }
    content[name] = indexById(items);
  }
  const errors = validateContent(content);
  if (errors.length) throw new Error(`Invalid content:\n${errors.join('\n')}`);
  return content;
}

export const COLLECTIONS = ['moonlightBlessings','trials', 'characters', 'fillerCharacters', 'abilities', 'statuses', 'upgrades', 'enemies', 'encounters', 'economy', 'gearTypes', 'banners', 'music', 'dungeons', 'blacksmith', 'exclusiveGear', 'items', 'travelerStories', 'gearEffects', 'progressionRules', 'chronicles', 'chronicleEvents', 'pvpRules', 'pvpAiProfiles', ...TOURNAMENT_COLLECTIONS];
