import {isAlive} from './actor-life.js';
import {guardianRecipes} from './guardian-gear.js';

export function ownShieldGearDefense(actor){
 return Math.max(0,...[...guardianRecipes(actor,'shield_team_resilience')].map(recipe=>recipe.effect.ratio));
}

// Derived team aura; shield presence is checked again before every hit/stat query.
export function syncShieldGuardAuras(battle){
 const teams={},shieldGear={};
 for(const source of battle.actors){
  if(!isAlive(source)||!(source.shield>0))continue;
  const ratio=ownShieldGearDefense(source);
  if(ratio>0)shieldGear[source.team]=Math.max(shieldGear[source.team]??0,ratio);
 }
 for(const source of battle.actors){const p=source.passive;if(!isAlive(source)||p?.type!=='shielded_ally_guard')continue;
  const team=teams[source.team]??={base:{},magicReduction:0};
  for(const [key,n]of Object.entries(p.baseStatBonuses))team.base[key]=Math.max(team.base[key]??0,n);
  team.magicReduction=Math.max(team.magicReduction,p.magicReduction);
 }
 for(const target of battle.actors){
  if(shieldGear[target.team])target.sharedShieldGearDefense=shieldGear[target.team];
  else delete target.sharedShieldGearDefense;
  if(!teams[target.team]){delete target.shieldGuardBaseBonuses;delete target.shieldGuardMagicReduction;continue;}
  const p=isAlive(target)&&target.shield>0?teams[target.team]:null;
  target.shieldGuardBaseBonuses={...(p?.base??{})};target.shieldGuardMagicReduction=p?.magicReduction??0;
 }
}
export function teamShieldDamageMultiplier(battle,team){
 const protection=Math.max(0,...battle.actors.filter(actor=>actor.team===team&&isAlive(actor))
  .map(actor=>actor.combatModes?.[actor.activeMode]?.teamShieldDamageReduction??0));
 return 1-protection;
}

export function restoreShieldedTeamMp(battle,owner,io){
 const p=owner.passive;
 if(p?.type!=='shielded_round_mp'||!isAlive(owner)||!io.procAvailable(battle,owner,p.type))return;
 const recipients=battle.actors.filter(ally=>ally.team===owner.team&&isAlive(ally)&&ally.shield>0)
  .map(ally=>({ally,maxMp:io.maxMp(battle.content,ally)}))
  .filter(({ally,maxMp})=>ally.mp<maxMp);
 if(!recipients.length)return;
 io.markProc(battle,owner,p.type);
 io.announce(battle,owner);
 for(const {ally,maxMp} of recipients){
  const multiplier=ally.mp<maxMp*p.lowMpThreshold?p.lowMpMultiplier:1;
  io.restore(battle,ally,'mp',Math.ceil(maxMp*p.ratio*multiplier),owner.id);
 }
}

export function takeDebuffs(content,target,count){
 const removed=target.statuses.filter(s=>(count===undefined||s.remaining!==0)&&content.statuses[s.id].kind==='debuff'&&!content.statuses[s.id].encounterBound).slice(0,count??Infinity);
 target.statuses=target.statuses.filter(s=>!removed.includes(s));return removed;
}
export function validateShieldGuards(content,fail){
 for(const actor of [...Object.values(content.characters),...Object.values(content.enemies)]){const p=actor.passive;
  if(p?.type==='shielded_round_mp'&&(!p.name||!p.description||!Number.isFinite(p.ratio)||p.ratio<=0||!Number.isFinite(p.lowMpThreshold)||p.lowMpThreshold<=0||p.lowMpThreshold>=1||!Number.isFinite(p.lowMpMultiplier)||p.lowMpMultiplier<=1||p.ratio*p.lowMpMultiplier>1))fail(actor.id+': invalid shielded MP recovery');
  if(p?.type==='shielded_ally_guard'&&(!p.name||!p.description||!Number.isFinite(p.magicReduction)||p.magicReduction<=0||p.magicReduction>.75||!p.baseStatBonuses||Array.isArray(p.baseStatBonuses)||Object.keys(p.baseStatBonuses).length!==1||!Number.isFinite(p.baseStatBonuses.resistance)||p.baseStatBonuses.resistance<=0||p.baseStatBonuses.resistance>100))fail(actor.id+': invalid shielded ally guard');
 }
 for(const skill of Object.values(content.abilities))for(const effect of skill.effects??[]){
  if(effect.snapshotScaling!==undefined&&(!['shield','heal'].includes(effect.type)||effect.snapshotScaling!==true))fail(skill.id+': invalid support scaling snapshot');
  if(effect.type==='cleanse'&&effect.count!==undefined&&(!Number.isSafeInteger(effect.count)||effect.count<1||effect.count>20))fail(skill.id+': invalid counted cleanse');
 }
}
