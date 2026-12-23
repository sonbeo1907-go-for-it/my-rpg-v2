import {isAlive} from './actor-life.js';
import {refreshRoundCombatMode} from './combat-modes.js';

export function respondToEnemySkill(battle,source,io) {
  if(!source)return;
  for(const owner of battle.actors) {
    const passive=owner.passive;
    if(passive?.type!=='valmont_counter_support'||owner.team===source.team||!isAlive(owner))continue;
    io.announce(battle,owner,source.id);
    for(const ally of battle.actors) {
      if(ally.team===owner.team&&isAlive(ally))io.status(battle,ally,passive.statusId,undefined,owner.id);
    }
  }
}

export function refreshCounterSupport(battle,source,io) {
  for(const owner of battle.actors) {
    const passive=owner.passive;
    if(passive?.type!=='valmont_counter_support'||owner.id===source.id||owner.team!==source.team||
       !isAlive(owner)||owner.activeMode!==passive.modeId)continue;
    owner.modeCounterStacks=Math.min(passive.maxStacks,(owner.modeCounterStacks??0)+1);
    refreshRoundCombatMode(battle,owner,io);
  }
}

export function counterModeBaseAttack(actor) {
  const passive=actor.passive;
  return passive?.type==='valmont_counter_support'&&actor.activeMode===passive.modeId
    ? passive.baseAttack*(1+(actor.modeCounterStacks??0))
    : 0;
}

export function validateValmontStaff(content,actor,fail) {
  const passive=actor.passive;
  if(!['valmont_hit_counter','valmont_counter_support'].includes(passive?.type))return;
  const mode=actor.combatModes?.[passive.modeId];
  const status=content.statuses[passive.statusId];
  if(mode?.lifetime!=='rounds'||status?.kind!=='buff'||status.durationClock!=='round'||!status.defaultDuration)
    fail(actor.id+': invalid Valmont staff mode or buff');
  if(passive.type==='valmont_hit_counter') {
    const counter=content.abilities[passive.counterAbility];
    if(!Number.isSafeInteger(passive.perRound)||passive.perRound<1||!mode?.boundStatuses?.some(id=>content.statuses[id]?.taunt)||
       counter?.activation!=='passive'||counter.target!=='enemy_splash'||counter.effects.some(effect=>effect.type!=='damage'))
      fail(actor.id+': invalid Valmont counter');
  }else if(!Number.isFinite(passive.baseAttack)||passive.baseAttack<=0||!Number.isSafeInteger(passive.maxStacks)||passive.maxStacks<1)
    fail(actor.id+': invalid Valmont counter support');
}
