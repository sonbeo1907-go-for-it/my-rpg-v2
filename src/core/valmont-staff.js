import {isAlive} from './actor-life.js';
import {refreshRoundCombatMode} from './combat-modes.js';
import {getActorSkillRank,skillRules,statBuffFactor} from './skill-rules.js';
import {actorSkillRankLimit} from './story-skill-mastery.js';

export function respondToEnemyAction(battle,source,io) {
  if(!source)return;
  for(const owner of battle.actors) {
    const passive=owner.passive;
    if(passive?.type!=='valmont_defensive_support'||owner.team===source.team||!isAlive(owner))continue;
    const {statusId,flatGuard}=passive;
    const limit=battle.content.statuses[statusId].maxStacks;
    io.announce(battle,owner,source.id);
    for(const ally of battle.actors) {
      if(ally.team!==owner.team||!isAlive(ally))continue;
      const stacks=ally.statuses.find(status=>status.id===statusId)?.stacks??0;
      const amount=Math.min(limit,stacks+1)*flatGuard;
      io.status(battle,ally,statusId,undefined,owner.id,{baseStatModifiers:{defense:amount,resistance:amount}});
    }
  }
}

export function healValmontGuards(battle,io) {
  for(const owner of battle.actors) {
    const passive=owner.passive;
    if(passive?.type!=='valmont_defensive_support'||!isAlive(owner))continue;
    const {statusId,healRatio}=passive;
    const limit=battle.content.statuses[statusId].maxStacks;
    const buff=owner.statuses.find(status=>status.id===statusId);
    if(buff?.stacks!==limit||!(buff.remaining>0))continue;
    const amount=Math.round(io.stat(battle,owner,'attack')*healRatio);
    for(const ally of battle.actors) {
      if(ally.team===owner.team&&isAlive(ally))io.heal(battle,ally,amount,owner.id);
    }
  }
}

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

export function rankedCounterBaseAttack(content,actor,rankOverride) {
  const skill=content.abilities[actor.passive.rankAbilityId];
  if(!skill)return actor.passive.baseAttack;
  const rank=Math.min(actorSkillRankLimit(actor,skill),rankOverride??getActorSkillRank(actor,skill));
  return actor.passive.baseAttack*statBuffFactor(rank,actor.skillProgression??skillRules(content));
}

export function counterModeBaseAttack(content,actor) {
  const passive=actor.passive;
  return passive?.type==='valmont_counter_support'&&actor.activeMode===passive.modeId
    ? rankedCounterBaseAttack(content,actor)*(1+(actor.modeCounterStacks??0))
    : 0;
}

export function validateValmontStaff(content,actor,fail) {
  const passive=actor.passive;
  if(!['valmont_hit_counter','valmont_counter_support','valmont_defensive_support'].includes(passive?.type))return;
  const mode=actor.combatModes?.[passive.modeId];
  const status=content.statuses[passive.statusId];
  if(passive.type==='valmont_defensive_support'){
    const counter=content.abilities[passive.counterAbility];
    if(mode?.lifetime!=='rounds'||status?.kind!=='buff'||status.durationClock!=='main_turn'||!status.defaultDuration||
       status.maxStacks!==2||!Number.isFinite(passive.flatGuard)||passive.flatGuard<=0||
       !Number.isFinite(passive.healRatio)||passive.healRatio<=0||!actor.tags?.includes(passive.memberTag)||
       !Number.isSafeInteger(passive.perRound)||passive.perRound<1||counter?.activation!=='passive'||
       counter.target!=='enemy'||counter.effects.length!==2||counter.effects[0]?.type!=='damage'||
       counter.effects[1]?.type!=='shield'||counter.effects[1]?.to!=='all_allies')
      fail(actor.id+': invalid Valmont defensive support');
    return;
  }
  if(mode?.lifetime!=='rounds'||status?.kind!=='buff'||status.durationClock!=='round'||!status.defaultDuration)
    fail(actor.id+': invalid Valmont staff mode or buff');
  if(passive.type==='valmont_hit_counter') {
    const counter=content.abilities[passive.counterAbility];
    const rankSource=content.abilities[passive.rankAbilityId];
    if(!actor.abilities.includes(passive.rankAbilityId)||rankSource?.linkedPassiveGrowth?.abilityId!==passive.counterAbility||
       !Number.isSafeInteger(passive.perRound)||passive.perRound<1||!mode?.boundStatuses?.some(id=>content.statuses[id]?.taunt)||
       counter?.activation!=='passive'||counter.target!=='enemy_splash'||counter.effects.some(effect=>effect.type!=='damage'))
      fail(actor.id+': invalid Valmont counter');
  }else{
    const rankSource=content.abilities[passive.rankAbilityId];
    if(!actor.abilities.includes(passive.rankAbilityId)||rankSource?.growthProfile!=='stat_buff'||
       !rankSource.effects.some(effect=>effect.type==='enter_mode'&&effect.mode===passive.modeId)||
       !Number.isFinite(passive.baseAttack)||passive.baseAttack<=0||!Number.isSafeInteger(passive.maxStacks)||passive.maxStacks<1)
      fail(actor.id+': invalid Valmont counter support');
  }
}
