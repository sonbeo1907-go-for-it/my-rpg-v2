import {mpConversionBonus} from './advanced-combat.js';
import {northKe4ResistanceMultiplier} from './north-ke4-rules.js';
import { activeStatuses } from './status-state.js';
import { baseStatValue, effectiveStat, defenseAverageBonus } from './combat-math.js';
import { guardianRecipes, mpGearStatBonus } from './guardian-gear.js';

// Stack-scaled modifiers and mutually exclusive modifier groups are shared by UI and engine.
export function statusModifier(content, actor, key, ignoreConsumables = false) {
  let sum = 0,largestAmp=0;
  const groups = new Map();
  for (const status of activeStatuses(actor)) {
    const definition = content.statuses[status.id];
    if (ignoreConsumables && definition.consumeOnAttack) continue;
    const value = (status.appliedModifiers?.[key] ?? definition.modifiers?.[key] ?? 0) * (definition.modifiersPerStack ? status.stacks ?? 1 : 1);
    if(definition.kind==='buff'&&['damageBonus','damageVsShielded'].includes(key)&&value>0){largestAmp=Math.max(largestAmp,value);continue;}
    if (definition.modifierGroup) {
      const old = groups.get(definition.modifierGroup) ?? 0;
      if (Math.abs(value) > Math.abs(old)) groups.set(definition.modifierGroup,value);
    } else sum += value;
  }
  return sum + largestAmp + (actor.exclusiveFieldModifiers?.[key]??0) + [...groups.values()].reduce((a,b) => a+b,0);
}
function dynamicMpGearAdjustment(content,actor,key){
  if(!content||!actor.gearEffects?.length||!['attack','magic'].includes(key))return 0;
  const gear=[...guardianRecipes(actor,'mp_stat_conversion')].filter(({effect})=>effect.stat===key);
  if(!gear.length)return 0;
  const maxMp=battleMaxMp(content,actor);
  const total=(mp)=>gear.reduce((n,{effect})=>n+mpGearStatBonus(effect,mp),0);
  // Legacy encounter snapshots already include the starting conversion in their prepared stats.
  const prepared=actor.mpGearBaseBonuses?.[key]??(actor.gearEffectBonuses?total(actor.stats.maxMp):0);
  return total(maxMp)-prepared;
}

export function battleBaseStat(content,actor,key){
  return baseStatValue(actor,key)+dynamicMpGearAdjustment(content,actor,key);
}

export function battleStat(content, actor, key, ignoreConsumables = false, additionalModifier = 0, baseBonus = 0) {
  baseBonus+=dynamicMpGearAdjustment(content,actor,key);
  if(actor.passive?.type==='defense_average_conversion'&&actor.passive.toStat===key)baseBonus+=defenseAverageBonus(actor,battleStat(content,actor,'defense'),battleStat(content,actor,'resistance'))-defenseAverageBonus(actor);
  if(actor.passive?.type==='mp_stat_conversion'&&actor.passive.toStat===key)baseBonus+=mpConversionBonus(actor,battleMaxMp(content,actor))-mpConversionBonus(actor);
  return effectiveStat(actor,key,statusModifier(content,actor,key,ignoreConsumables) + additionalModifier,baseBonus)*(key==='resistance'?northKe4ResistanceMultiplier(actor):1);
}

// Prepared stats remain immutable; temporary capacity is derived for every MP consumer.
export function battleMaxMp(content,actor){
 const prepared=actor.stats.maxMp,base=(actor.baseStats?.maxMp??prepared)-(actor.factionGearPercentBonuses?.maxMp??0);
 return Math.max(0,Math.floor(prepared+base*statusModifier(content,actor,'maxMp')));
}
// Cache effective HP capacity for legacy consumers of actor.stats.maxHp. The prepared
// baseline is captured only for units receiving a capacity buff; ordinary Agony is untouched.
export function syncBattleHpCapacity(content,actor){
 const modifier=statusModifier(content,actor,'maxHp'),gearBonus=actor.moonlightHpBonus??0;
 if(actor.hpCapacityBase===undefined&&modifier===0&&gearBonus===0)return;
 actor.hpCapacityBase??=actor.stats.maxHp;
 actor.stats.maxHp=Math.max(1,Math.floor((actor.hpCapacityBase+gearBonus)*(1+modifier)));
 if(actor.hp!==undefined)actor.hp=Math.min(actor.hp,actor.stats.maxHp);
}
export function clampBattleMp(content,actor){syncBattleHpCapacity(content,actor);if(actor.mp!==undefined)actor.mp=Math.max(0,Math.min(actor.mp,battleMaxMp(content,actor)));}
