import {isAlive} from './actor-life.js';
import {battleMaxMp} from './stat-values.js';

export function syncCriticalSupportAuras(battle){
 const damageByTeam={},stageByTeam={};
 for(const source of battle.actors){
  if(!isAlive(source))continue;
  if(source.passive?.type==='team_critical_support'){
   damageByTeam[source.team]=(damageByTeam[source.team]??0)+source.passive.damageBonus;
  }
  const stage=source.combatModes?.[source.activeMode]?.teamCriticalSupport;
  if(stage)stageByTeam[source.team]=stage;
 }
 for(const actor of battle.actors){
  if(damageByTeam[actor.team]!==undefined)actor.teamCriticalDamageBonus=damageByTeam[actor.team];
  else delete actor.teamCriticalDamageBonus;
  if(stageByTeam[actor.team])actor.teamCriticalStage=stageByTeam[actor.team];
  else delete actor.teamCriticalStage;
 }
}

export function rewardAlliedCritical(battle,attacker,context,io){
 if(!context.dealtCriticalDamage||context.criticalSupportResolved||!isAlive(attacker))return;
 context.criticalSupportResolved=true;
 for(const owner of battle.actors){
  const passive=owner.passive;
  if(passive?.type!=='team_critical_support'||!isAlive(owner)||owner.team!==attacker.team||owner.id===attacker.id)continue;
  const key=Array.from({length:passive.perRound},(_,i)=>passive.type+':'+i).find(id=>io.procAvailable(battle,owner,id));
  if(!key)continue;
  io.markProc(battle,owner,key);
  io.announce(battle,owner,attacker.id);
  for(const recipient of [attacker,owner])io.restore(battle,recipient,'mp',Math.ceil(battleMaxMp(battle.content,recipient)*passive.mpRatio),owner.id);
 }
}
