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
export const MAX_CRITICAL_MULTIPLIER=2.5;
// Add percentage-point bonuses before applying one global cap to total Crit damage.
export function stackCriticalDamageBonuses(bonuses=[]){
 return Math.min(MAX_CRITICAL_MULTIPLIER,CRITICAL_MULTIPLIER+bonuses.reduce((sum,n)=>sum+(Number.isFinite(n)&&n>0?n:0),0));
}
function missingHpCriticalBonuses(actor,key){
 const ratio=Math.max(0,Math.min(1,1-(actor?.hp??actor?.stats?.maxHp)/actor?.stats?.maxHp))||0;
 return specialPassives(actor,'missing_hp_critical').map(passive=>ratio*passive[key]);
}
const criticalAtStat=(content,actor,stat,atStat)=>Math.min(1,Math.max(0,battleBaseStat(content,actor,stat))/atStat);
const bestStatCritical=(content,actor,atStat)=>Math.max(criticalAtStat(content,actor,'attack',atStat),criticalAtStat(content,actor,'magic',atStat));

export function criticalDamageMultiplier(actor,content,effect,extraBonus=0){
 const bonuses=specialPassives(actor,'critical_damage_bonus').map(p=>p.ratio);
 const mode=actor?.combatModes?.[actor.activeMode];
 bonuses.push(actor?.enhancementEffects?.crit_damage??0,extraBonus,(actor?.modeAppliedModifiers??mode?.statModifiers)?.criticalDamageBonus??0);
 bonuses.push(...specialPassives(actor,'mode_critical_bonus').filter(p=>p.modeId===actor?.activeMode).map(p=>p.damageRatio));
 bonuses.push(actor?.teamCriticalDamageBonus??0,...missingHpCriticalBonuses(actor,'damageRatio'),actor?.passive?.type==='critical_breaker'&&(!actor.passive.bonusMode||actor.activeMode===actor.passive.bonusMode)?actor.passive.damageBonus:0);
 if(effect){
  const elements=damageElements(effect);
  if(mode)for(const {effect:gear} of guardianRecipes(actor,'mode_element_offense'))
   if(elements.includes(gear.element))bonuses.push(gear.criticalDamageBonus);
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

export function criticalChance(actor,weakness=false,content,actionGearBonus=0,actionSkillBonus=0) {
 if(criticalSuppressed(actor,content))return 0;

 const mode=actor?.combatModes?.[actor.activeMode];
 let skillChance=Math.max(actionSkillBonus,(actor?.modeAppliedModifiers??mode?.statModifiers)?.criticalChanceBonus??0);
 const stage=actor?.teamCriticalStage;
 let gearStatusChance=0;
 let statChance=stage?bestStatCritical(content,actor,stage.atStat):0;
 if(actor?.passive?.criticalScaling==='attack')statChance=Math.max(statChance,criticalAtStat(content,actor,'attack',150));
 for(const recipe of actor?.gearEffects??[]){
  const effect=recipe.effect;
  // In-progress battles can carry the old name for the same scaling effect.
  if(['critical_chance','normal_damage_chance'].includes(effect.type)){
   statChance=Math.max(statChance,criticalAtStat(content,actor,effect.stat,effect.atStat));
  }
 }
 for(const status of activeStatuses(actor??{})){
  const definition=content?.statuses?.[status.id];
  if(definition?.kind!=='buff'||status.remaining!=null&&status.remaining<=0||(status.stacks??1)<=0)continue;
  if(definition.damageUses&&(status.charges??0)<=0)continue;
  if(definition.criticalScaling){
   const scaling=definition.criticalScaling===true
    ?bestStatCritical(content,actor,150)
    :criticalAtStat(content,actor,definition.criticalScaling,150);
   statChance=Math.max(statChance,scaling);
  }
  const direct=status.appliedModifiers?.criticalChanceBonus??definition.modifiers?.criticalChanceBonus??0;
  const chance=direct*(definition.modifiersPerStack?status.stacks??1:1);
  if(definition.criticalChanceSource==='gear')gearStatusChance=Math.max(gearStatusChance,chance);
  else skillChance=Math.max(skillChance,chance);
 }

 const gearChance=Math.max(
  actionGearBonus,gearStatusChance,
  ...specialPassives(actor,'mode_critical_bonus').filter(p=>p.modeId===actor?.activeMode).map(p=>p.chanceRatio),
  factionGearCriticalChance(actor),
  ...missingHpCriticalBonuses(actor,'chanceRatio'),
  ...specialPassives(actor,'critical_chance_bonus').map(passive=>passive.ratio),
 );
 const gearPenalty=[...guardianRecipes(actor,'crit_tradeoff')].reduce((sum,recipe)=>sum+recipe.effect.critPenalty,0);
 const weaknessChance=weakness?WEAKNESS_CRITICAL_CHANCE:0;
 const enhancementChance=actor?.enhancementEffects?.crit_chance??0;
 const chance=Math.min(1,skillChance+statChance+gearChance+enhancementChance+weaknessChance-gearPenalty);
 return Math.max(0,chance-(actor.trialSupport?.critChance??0));
}

function exclusiveCriticalBonuses(battle,actor,context){
 const spent=context.teamResourceSpent??{};
 const fullSpend=specialPassives(actor,'full_spend_critical').find(p=>p.abilityIds.includes(context.skillId)&&(spent[p.teamResourceId]??0)>=p.minimum);
 const mode=specialPassives(actor,'mode_guaranteed_critical').some(p=>p.modeId===actor.activeMode);
 let gearChance=0;
 if((context.mortgageDamageBonus??lifeDebt(actor))>0){
  for(const p of specialPassives(actor,'mortgage_critical'))gearChance=Math.max(gearChance,p.ratio);
 }
 for(const p of specialPassives(actor,'spent_resource_critical')){
  gearChance=Math.max(gearChance,p.ratio*(spent[p.teamResourceId]??0));
 }
 if(Object.values(spent).some(n=>n>0)){
  for(const ally of battle.actors??[]){
   if(ally.team!==actor.team||!isAlive(ally))continue;
   for(const p of specialPassives(ally,'team_spent_resource_critical')){
    gearChance=Math.max(gearChance,p.ratio*(spent[p.teamResourceId]??0));
   }
  }
 }
 const damageBonus=specialPassives(actor,'skill_critical_damage').filter(p=>p.abilityIds.includes(context.skillId)).reduce((sum,p)=>sum+p.ratio,fullSpend?.damageBonus??0);
 return {gearChance,guaranteed:mode||Boolean(fullSpend),damageBonus};
}

// Share the roll, not the result: weakness can differ across targets/hits.
// Reactions own a fresh action context. Moon damage never rolls or benefits.
export function resolveCritical(battle,actor,effect,context,weakness=false,suppressed=false,guaranteed=false) {
 if(!actor||suppressed||!damageFlags(effect).normalDamage||criticalSuppressed(actor,battle.content))return {critical:false,multiplier:1};
 const exclusive=exclusiveCriticalBonuses(battle,actor,context);
 if(context.reactionKind==='counter')for(const recipe of guardianRecipes(actor,'counter_critical_damage'))exclusive.damageBonus+=recipe.effect.ratio;
 const chance=guaranteed||exclusive.guaranteed?1:criticalChance(actor,weakness,battle.content,exclusive.gearChance,effect.skillCriticalChanceBonus);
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
