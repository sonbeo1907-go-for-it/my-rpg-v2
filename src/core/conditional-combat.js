import {moonlightCyclePhase} from './moonlight-cycle.js';
import {teamMpDiscount} from './merchant-support.js';
import {resourceVariantAbility} from './resource-variants.js';
import {selectedTeamCost} from './team-resources.js';
import {preferredLifeDebtCost} from './life-debt.js';
import {specialMpMultiplier} from './exclusive-specials.js';
import {getActorSkillRank,outputMpFactor} from './skill-rules.js';
import {activeStatuses} from './status-state.js';
import {northKe5MpMultiplier} from './north-ke5-rules.js';

// Preferred resource replaces MP only when the full authored amount is available.
export function resourceCost(skill,actor) {
  skill=resourceVariantAbility(actor,skill);
  const preferred=skill.cost?.preferResource;
  return preferred && (actor?.resourceValues?.[preferred.id]??0)>=preferred.amount ? preferred : skill.cost?.resource??null;
}
function rankMpCostFactor(skill,actor) {
  const rankedMp=skill.growthGroups?.includes('output_buff_mp')||skill.growthProfile==='output_buff_mp';
  return skill.rankMpMultiplier??(rankedMp&&actor?.team!=='enemy'?outputMpFactor(getActorSkillRank(actor,skill),actor?.skillProgression):1);
}

export function mpPaymentCap(skill,actor) {
  const payment=skill.cost?.currentMp;
  return payment?.cap!==undefined ? Math.ceil(payment.cap*rankMpCostFactor(skill,actor)) : null;
}

export function mpPaymentRatio(skill,actor) {
  return skill.cost.currentMp.ratio*rankMpCostFactor(skill,actor);
}

export function paidMpDamageEffect(skill,actor,effect,paidMp) {
  if(!effect.paidMpScaling)return effect;
  const cap=mpPaymentCap(skill,actor);
  return {...effect,multiplier:effect.multiplier*Math.min(1,paidMp/cap)};
}

export function mpCost(skill,actor,battle) {
  skill=resourceVariantAbility(actor,skill);
  if(battle&&skill.cost?.preferTeamResource&&selectedTeamCost(battle,actor,skill)===skill.cost.preferTeamResource)return 0;
  if(preferredLifeDebtCost(skill,actor))return 0;
  const payment=skill.cost?.currentMp;
  const cap=mpPaymentCap(skill,actor);
  const base=payment ? Math.min(payment.cap??Infinity,(actor?.mp??actor?.stats?.maxMp??0)*payment.ratio) : skill.cost?.preferResource && resourceCost(skill,actor)===skill.cost.preferResource ? 0 : skill.cost?.mp??0;
  if(!payment&&base<=0)return base;
  const p=actor?.passive,mode=actor?.combatModes?.[actor.activeMode];
  const native=p?.type==='kill_mp_discount' && (actor.statuses??[]).some(s=>s.id===p.statusId && (s.remaining==null||s.remaining>0)) ? 1-p.ratio : 1;
  const discount=mode?.mpCostReduction && mode.discountAbilityIds.includes(skill.id) ? 1-mode.mpCostReduction : 1;
  const normal=Math.max(1,Math.ceil(base*native*discount*northKe5MpMultiplier(battle,actor)*(1-(battle?teamMpDiscount(battle,actor.team):actor.teamMpCostReduction??0))*specialMpMultiplier(actor,skill.id)*rankMpCostFactor(skill,actor)));
  const increase=Math.max(0,...activeStatuses({...actor,statuses:actor?.statuses??[]}).filter(s=>(s.remaining==null||s.remaining>0)&&(s.charges??1)>0).map(s=>s.mpCostIncrease??0));
  const fullMoon=p?.type==='moonlight_full_sinner'&&(battle?moonlightCyclePhase(battle,actor.team)?.id:actor.lunarCyclePhase)==='full';
  return Math.min(cap??Infinity,Math.ceil(normal*(1+increase)*(fullMoon?p.fullMoonMpMultiplier:1)));
}
export function hpCost(skill,actor) {return skill.cost?.hpMaxRatio ? Math.ceil(actor.stats.maxHp*skill.cost.hpMaxRatio) : 0;}
export function buffTypeCount(content,target) {
  if(!target)return 0;
  return new Set(activeStatuses({...target,statuses:target.statuses??[]}).filter(s=>content.statuses[s.id]?.kind==='buff'&&(s.remaining==null||s.remaining>0)&&(s.stacks??1)>0).map(s=>s.id)).size;
}
export function buffDamageBonus(passive,count) {return passive?.type==='unbuffed_target_damage' ? count===0?passive.ratio:0 : passive?.type==='target_buff_damage' ? Math.min(passive.cap,Math.max(0,count)*passive.ratio) : 0;}
export function lowHpDamageBonus(passive,hpRatio) {return ['low_hp_damage','low_hp_immortality'].includes(passive?.type) ? (passive.ratio??0)*(1-Math.max(0,Math.min(1,hpRatio))) : 0;}
export function debuffTypeCount(content,target) {
  if (!target) return 0;
  return new Set(activeStatuses({...target,statuses:target.statuses??[]}).filter(status=>
    content.statuses[status.id]?.kind==='debuff' && (status.remaining==null || status.remaining>0) && (status.stacks??1)>0
  ).map(status=>status.id)).size;
}
export function debuffDamageBonus(passive,count) {
  if (passive?.type!=='target_debuff_damage') return 0;
  return count>=Math.ceil(passive.cap/passive.ratio) ? passive.cap : Math.max(0,count)*passive.ratio;
}
export function targetsAsGroup(skill) {
  return Boolean(skill?.target?.startsWith('all_') || ['random_enemies','adjacent_allies','enemy_splash'].includes(skill?.target));
}
export function randomTargetLabel(skill) {
  const hits=skill.effects.filter(effect=>effect.type==='damage').reduce((sum,effect)=>sum+(effect.hits??1),0);
  return `Ngẫu nhiên · ${hits} đòn`;
}
