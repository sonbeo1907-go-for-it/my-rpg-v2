import {battleBaseStat} from './stat-values.js';
import {specialPassives} from './exclusive-specials.js';
import {activeStatuses} from './status-state.js';
import {damageFlags} from './damage-kind.js';
import {damageElements} from './elements.js';
import {guardianRecipes} from './guardian-gear.js';
import {isAlive} from './actor-life.js';
import {lifeDebt} from './life-debt.js';
import {factionGearCriticalChance} from './faction-gear.js';

export const CRITICAL_MULTIPLIER=1.5;
export const WEAKNESS_CRITICAL_CHANCE=.15;
export const MAX_CRITICAL_MULTIPLIER=2;
// Add percentage-point bonuses before applying one global cap to total Crit damage.
export function stackCriticalDamageBonuses(bonuses=[]){
 return Math.min(MAX_CRITICAL_MULTIPLIER,CRITICAL_MULTIPLIER+bonuses.reduce((sum,n)=>sum+(Number.isFinite(n)&&n>0?n:0),0));
}
function missingHpCriticalBonus(actor,key){
 const ratio=Math.max(0,Math.min(1,1-(actor?.hp??actor?.stats?.maxHp)/actor?.stats?.maxHp))||0;
 return specialPassives(actor,'missing_hp_critical').reduce((sum,p)=>sum+ratio*p[key],0);
}
const criticalAtStat=(content,actor,stat,atStat)=>Math.min(1,Math.max(0,battleBaseStat(content,actor,stat))/atStat);
const bestStatCritical=(content,actor,atStat)=>Math.max(criticalAtStat(content,actor,'attack',atStat),criticalAtStat(content,actor,'magic',atStat));

export function criticalDamageMultiplier(actor,content,effect,extraBonus=0){
 const bonuses=specialPassives(actor,'critical_damage_bonus').map(p=>p.ratio);
 const mode=actor?.combatModes?.[actor.activeMode];
 bonuses.push(actor?.enhancementEffects?.crit_damage??0,extraBonus,(actor?.modeAppliedModifiers??mode?.statModifiers)?.criticalDamageBonus??0);
 bonuses.push(actor?.teamCriticalDamageBonus??0,missingHpCriticalBonus(actor,'damageRatio'),actor?.passive?.type==='critical_breaker'?actor.passive.damageBonus:0);
 if(effect){
  const elements=damageElements(effect);
  for(const recipe of guardianRecipes(actor,'element_critical_damage'))if(elements.includes(recipe.effect.element))bonuses.push(recipe.effect.ratio);
 }
 for(const status of activeStatuses(actor??{})){
  const definition=content?.statuses?.[status.id];
  if(definition?.kind!=='buff'||status.remaining!=null&&status.remaining<=0||(status.stacks??1)<=0)continue;
  bonuses.push((status.appliedModifiers?.criticalDamageBonus??definition.modifiers?.criticalDamageBonus??0)*(definition.modifiersPerStack?status.stacks??1:1));
 }
 return Math.max(1,stackCriticalDamageBonuses(bonuses)-(actor.trialSupport?.critDamage??0));
}
const criticalSuppressed=(actor,content)=>factionGearCriticalChance(actor)<=-1||activeStatuses(actor??{}).some(status=>content?.statuses?.[status.id]?.suppressCritical);

export function criticalChance(actor,weakness=false,content,actionBonus=0) {
 if(criticalSuppressed(actor,content))return 0;
 const stage=actor?.teamCriticalStage;
 let gearChance=stage?bestStatCritical(content,actor,stage.atStat):0;
 for(const recipe of actor?.gearEffects??[]){const e=recipe.effect;if(!['critical_chance','normal_damage_chance'].includes(e.type))continue; // Legacy encounter snapshots.
  gearChance=Math.max(gearChance,criticalAtStat(content,actor,e.stat,e.atStat));
 }
 const exclusiveChance=specialPassives(actor,'critical_chance_bonus').reduce((sum,p)=>sum+p.ratio,missingHpCriticalBonus(actor,'chanceRatio'));
 let statusChance=0;
 for(const status of activeStatuses(actor??{})){
  const definition=content?.statuses?.[status.id];
  if(definition?.kind!=='buff'||status.remaining!=null&&status.remaining<=0||(status.stacks??1)<=0)continue;
  if(definition.damageUses&&(status.charges??0)<=0)continue;
  if(definition.criticalScaling)gearChance=Math.max(gearChance,definition.criticalScaling===true?bestStatCritical(content,actor,150):criticalAtStat(content,actor,definition.criticalScaling,150));
  statusChance+=(status.appliedModifiers?.criticalChanceBonus??definition.modifiers?.criticalChanceBonus??0)*(definition.modifiersPerStack?status.stacks??1:1);
 }
 const mode=actor?.combatModes?.[actor.activeMode];
 const modeChance=(actor?.modeAppliedModifiers??mode?.statModifiers)?.criticalChanceBonus??0;
 const gearPenalty=[...guardianRecipes(actor,'crit_tradeoff')].reduce((sum,recipe)=>sum+recipe.effect.critPenalty,0);
 return Math.max(0,Math.min(1,gearChance+exclusiveChance+statusChance+modeChance+(actor?.enhancementEffects?.crit_chance??0)+actionBonus+factionGearCriticalChance(actor)+(weakness?WEAKNESS_CRITICAL_CHANCE:0)-gearPenalty)-(actor.trialSupport?.critChance??0));
}

function exclusiveCriticalBonuses(battle,actor,context){
 const spent=context.teamResourceSpent??{};
 const fullSpend=specialPassives(actor,'full_spend_critical').find(p=>p.abilityIds.includes(context.skillId)&&(spent[p.teamResourceId]??0)>=p.minimum);
 const mode=specialPassives(actor,'mode_guaranteed_critical').some(p=>p.modeId===actor.activeMode);
 let chance=0;
 if((context.mortgageDamageBonus??lifeDebt(actor))>0)
  for(const p of specialPassives(actor,'mortgage_critical'))chance+=p.ratio;
 for(const p of specialPassives(actor,'spent_resource_critical'))chance+=p.ratio*(spent[p.teamResourceId]??0);
 if(Object.values(spent).some(n=>n>0)){
  const boosts=new Map();
  for(const ally of battle.actors??[]){
   if(ally.team!==actor.team||!isAlive(ally))continue;
   for(const p of specialPassives(ally,'team_spent_resource_critical'))
    boosts.set(p.teamResourceId,Math.max(boosts.get(p.teamResourceId)??0,p.ratio));
  }
  for(const [key,ratio] of boosts)chance+=ratio*(spent[key]??0);
 }
 return {chance,guaranteed:mode||Boolean(fullSpend),damageBonus:fullSpend?.damageBonus??0};
}

// Share the roll, not the result: weakness can differ across targets/hits.
// Reactions own a fresh action context. Moon damage never rolls or benefits.
export function resolveCritical(battle,actor,effect,context,weakness=false,suppressed=false,guaranteed=false) {
 if(!actor||suppressed||!damageFlags(effect).normalDamage||criticalSuppressed(actor,battle.content))return {critical:false,multiplier:1};
 const exclusive=exclusiveCriticalBonuses(battle,actor,context);
 const chance=guaranteed||exclusive.guaranteed?1:criticalChance(actor,weakness,battle.content,exclusive.chance);
 if(chance===0)return {critical:false,multiplier:1};
 if(chance===1)return {critical:true,multiplier:criticalDamageMultiplier(actor,battle.content,effect,exclusive.damageBonus)};
 const rolls=context.criticalRolls??=new Map();
 if(!rolls.has(actor.id)){
  const roll=battle.random();
  if(!Number.isFinite(roll)||roll<0||roll>=1)throw Error('Nguồn ngẫu nhiên Bạo Kích không hợp lệ.');
  rolls.set(actor.id,roll);
 }
 const critical=rolls.get(actor.id)<chance;
 return {critical,multiplier:critical?criticalDamageMultiplier(actor,battle.content,effect,exclusive.damageBonus):1};
}

export function criticalMultiplier(battle,actor,effect,context,weakness=false) {return resolveCritical(battle,actor,effect,context,weakness).multiplier;}
