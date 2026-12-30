import {conditionalGearBaseBonus} from './guardian-gear.js';
import {ownShieldGearDefense} from './shield-guard.js';
import {activeStatuses} from './status-state.js';
import {mpConversionBonus,formationStance} from './advanced-combat.js';
import {specialPassives} from './exclusive-specials.js';
export const EMERGENCY_HP_THRESHOLD = 0.35;
export const EMERGENCY_HEAL_MULTIPLIER = 1.6;

export function mpRestoreAmount(effect, maxMp) {
  return (effect.amount ?? 0) + Math.ceil(maxMp * (effect.maxMpRatio ?? 0));
}

export function baseStatValue(actor,key){
  const growth=actor.passive?.debuffGrowth;
  const bonus=growth?.stat===key?(actor.resourceValues?.[growth.resource]??0)*growth.amount:0;
  return bonus+(actor.baseStats?.[key]??actor.stats[key])-(actor.factionGearPercentBonuses?.[key]??0)+(actor.teamStanceBaseBonuses?.[key]??0)+(key==='attack'?(actor.teamCounterBaseAttack??0):0)+signatureBaseGuard(actor,key)+(key==='magic'?(actor.waterSupportBaseMagic??0):0)+(actor.shieldGuardBaseBonuses?.[key]??0)+(actor.lunarBaseBonuses?.[key]??0)+(actor.teamCriticalStage?.baseBonuses?.[key]??0)+(actor.moonlightBaseBonuses?.[key]??0)+(actor.passive?.type==='self_buff_offense'?(actor.passive.baseStatBonuses?.[key]??0):0)+(actor.combatModes?.[actor.activeMode]?.baseStatBonuses?.[key]??0)+activeStatuses({...actor,statuses:actor.statuses??[]}).reduce((sum,s)=>sum+(s.baseStatModifiers?.[key]??0),0);
}
function signatureBaseGuard(actor,key){
 if(key!=='defense'&&key!=='resistance')return 0;
 return specialPassives(actor,'round_base_guard_growth').reduce((total,rule)=>total+rule.initial+Math.min(rule.maxStacks,actor.signatureGuardRounds??0)*rule.amount,0);
}
export function defenseAverageBonus(actor, defense=effectiveStat(actor,'defense'), resistance=effectiveStat(actor,'resistance')) {const p=actor.passive;return p?.type==='defense_average_conversion'?Math.min(p.cap,Math.max(0,(defense+resistance)/2)*p.ratio):0;}
export function effectiveStat(actor, key, temporaryModifier = 0, baseBonus = 0) {
  if(key==='maxHp')return actor.stats.maxHp;
  // Equipment percent bonuses stay in effective stats, outside base-stat uses such as Crit.
  let base = Math.max(0,baseStatValue(actor,key)) + (actor.factionGearPercentBonuses?.[key]??0) + baseBonus + conditionalGearBaseBonus(actor,key);
  const conversion = actor.passive;
  if (conversion?.type === 'stat_conversion' && conversion.toStat === key) {
    const {fromStat, ratio, cap} = conversion;
    const sourceStat = cap === undefined || fromStat === 'maxHp'
      ? actor.baseStats?.[fromStat] ?? actor.stats[fromStat]
      : baseStatValue(actor,fromStat);
    base += Math.min(cap ?? Infinity, Math.max(0,sourceStat) * ratio);
  }
  if(actor.passive?.type==='defense_average_conversion'&&actor.passive.toStat===key)base+=defenseAverageBonus(actor);
  if(actor.passive?.type==='mp_stat_conversion'&&actor.passive.toStat===key)base+=mpConversionBonus(actor);
  const shieldGear=key==='defense'||key==='resistance'?Math.max(ownShieldGearDefense(actor),actor.sharedShieldGearDefense??0):0;
  const stance=formationStance(actor)?.modifiers?.[key]??0;
  const permanent = actor.passive?.type === 'stat_boost' ? actor.passive.modifiers[key] ?? 0 : key==='attack' ? actor.roundAttackBonus??0 : 0;
  const resourceBonus = actor.passive?.type === 'resource_stat_boost' && actor.passive.stat === key
    ? (actor.resourceValues?.[actor.passive.resource] ?? 0) * actor.passive.ratio : 0;
  const field = actor.passive?.type === 'field_growth' && actor.passive.stat === key
    ? actor.statuses?.find(status => status.id === actor.passive.statusId) : null;
  const fieldBonus = field ? Math.min(actor.passive.maxStacks, field.growth ?? 0) * actor.passive.ratio : 0;
  const exclusiveModeBonus = specialPassives(actor,'mode_stat_boost').reduce((sum,p)=>sum+(p.stat===key&&p.modeId===actor.activeMode?p.ratio:0),0);
  const enemyCountBonus=specialPassives(actor,'enemy_count_stat_boost').reduce((sum,p)=>sum+(p.stat===key?p.ratio*(actor.livingEnemyCount>=2?2:1):0),0);
  return base * Math.max(0.1, 1 + (actor.lunarModifiers?.[key]??0)+(actor.lampkeeperModifiers?.[key]??0) + (actor.moonlightModifiers?.[key]??0) + (actor.teamAuraModifiers?.[key]??0) + shieldGear + (actor.encounterModifiers?.[key]??0) + (actor.godModifiers?.[key]??0) + (actor.turnFieldModifiers?.[key]??0) + (actor.performanceModifiers?.[key]??0) + (actor.enhancementModifiers?.[key]??0) + permanent + stance + (actor.exclusiveModifiers?.[key] ?? 0) + (actor.exclusiveTeamModifiers?.[key]??0) + resourceBonus + fieldBonus + exclusiveModeBonus + enemyCountBonus + (actor.combatModes?.[actor.activeMode]?.teamAuraElements?0:(actor.modeAppliedModifiers?.[key]??actor.combatModes?.[actor.activeMode]?.statModifiers?.[key]??0)) + temporaryModifier);
}

export function primaryDamageEffect(effect, primary) {
  return effect.primaryMultiplier===undefined?effect:{...effect,multiplier:primary?effect.primaryMultiplier:effect.multiplier,perResource:primary?(effect.primaryPerResource??effect.perResource):effect.perResource};
}

export function damageMultiplier(effect, { spent = 0, stacks = 0, hpRatio = 1, buffs = 0 } = {}) {
  return (effect.multiplier ?? 1)
    + spent * (effect.perResource ?? 0)
    + stacks * (effect.perStack ?? 0)
    + (effect.lowHpBonus ?? 0) * (1 - hpRatio)
    + (effect.perTargetBuff??0)*Math.min(effect.maxTargetBuffs??0,buffs);
}

export function shieldedDamageMultiplier(shield, bonus = 0) {
  return shield > 0 ? Math.max(0.1, 1 + bonus) : 1;
}

export function incomingDamageMultiplier(bonus = 0) {
  return Math.max(0.1, 1 + bonus);
}

export function speedDamageRatio(actor, damageType, skillRatio = 0) {
  return damageType === 'physical' ? skillRatio + (actor.passive?.type === 'speed_damage' ? actor.passive.ratio : 0) : 0;
}

export function speedDamageBonus(actor, damageType, speed = effectiveStat(actor, 'speed'), skillRatio = 0) {
  return speed * speedDamageRatio(actor, damageType, skillRatio);
}

// Keep rounding identical in combat and the preparation preview.
export function supportAmount(effect, scalingValue, emergency = false) {
  const base = Math.round((effect.flat ?? 0) + scalingValue * (effect.multiplier ?? 0));
  return Math.round(base * (effect.emergency && emergency ? EMERGENCY_HEAL_MULTIPLIER : 1));
}
