import {cancelBossRituals,bossActionCount,validateBossRitual} from './encounter-rituals.js';
import {damageElements} from './elements.js';
import {battleMaxMp} from './stat-values.js';

import {isAlive} from "./actor-life.js";
import {northKe4HealthFloor,northKe4PhaseBlocked,northKe4PhaseChanged} from './north-ke4-rules.js';
import {clearHeat} from './cinderella.js';
import {northKe5HealthFloor,northKe5PhaseChanged} from './north-ke5-rules.js';
import {northKe8PhaseChanged} from './north-ke8-rules.js';
import {northKe7PhaseChanged} from './north-ke7-rules.js';
import {nirvanaHealthFloor} from './nirvana.js';
// Encounter rules are authored on enemy definitions; no character/encounter IDs in the battle engine.
export function initializeBoss(actor) {
  if (!actor.boss) return;
  actor.bossState = { phase: 1, rotationStep: 0, pendingMoves: [] };
}

export function bossPhase(actor) { return actor.boss?.phases[actor.bossState.phase - 1]; }

export function bossHealthFloor(actor) {
  const next = actor.boss?.phases[actor.bossState.phase];
  return Math.max(nirvanaHealthFloor(actor),northKe5HealthFloor(actor),northKe4HealthFloor(actor,next ? Math.ceil(actor.stats.maxHp * next.atHpRatio) : 0));
}

export function bossFireMultiplier(actor, effect) {
  if (!actor.boss?.suppression || actor.bossState.phase !== 3 || !damageElements(effect).includes('fire')) return 1;
  const rule = actor.boss.suppression;
  const stacks = actor.statuses.find(status => status.id === rule.statusId)?.stacks ?? 0;
  return rule.fireMultipliers[stacks];
}

export function suppressOnWeakness(battle, attacker, target, context, write, apply) {
  if (!target.boss?.suppression || context.weaknessTargets.has(target.id)) return;
  context.weaknessTargets.add(target.id);
  const rule = target.boss.suppression;
  const status = apply(rule.statusId, rule.durations[target.bossState.phase - 1]);
  if (!status) return;
  write(battle, `${target.name}: Kìm hãm ${status.stacks} / ${rule.maxStacks} (${status.remaining} lượt của boss).`);
}

export function transitionBossPhases(battle, io) {
  const {write,restoreMp} = io;
  for (const actor of battle.actors) {
    if (!actor.boss || !isAlive(actor)) continue;
    const state = actor.bossState, next = actor.boss.phases[state.phase];
    if (!next || northKe4PhaseBlocked(actor) || actor.hp > Math.ceil(actor.stats.maxHp * next.atHpRatio)) continue;
    cancelBossRituals(battle,actor,{write});
    state.phase++;
    state.rotationStep = 0; state.pendingMoves = [];
    northKe4PhaseChanged(battle,actor,io);
    northKe5PhaseChanged(battle,actor,io);
    northKe7PhaseChanged(battle,actor,io);
    northKe8PhaseChanged(battle,actor,io);
    clearHeat(battle,actor);
    const phase = bossPhase(actor);
    write(battle, `${actor.name} chuyển Giai đoạn ${state.phase}: ${phase.name}!`);
    const suppression = actor.statuses.find(status => status.id === actor.boss.suppression?.statusId);
    if (suppression) suppression.remaining = Math.min(suppression.remaining, actor.boss.suppression.durations[state.phase - 1]);
    if (actor.boss.restorePartyMpOnTransition !== false) {
      for (const ally of battle.actors.filter(item => item.team !== actor.team && isAlive(item))) restoreMp(battle, ally, 'mp', battleMaxMp(battle.content,ally), actor.id);
      write(battle, 'Chuyển giai đoạn: hồi đầy MP cho toàn đội còn sống.');
    }
  }
}

// Due telegraphs take a slot in the next turn, never add a third move.
export function bossTurnJobs(battle, actor, available = () => false) {
  const state = actor.bossState, phase = bossPhase(actor);
  const count=bossActionCount(battle,actor,phase.actionsPerTurn);
  const due=[];let heavyReserved=false;
  for(const move of state.pendingMoves){
    const heavy=!move.ritual?.cancelled&&battle.content.abilities[move.abilityId]?.bossHeavy;
    if(move.readyRound>battle.round||due.length>=count||(heavy&&heavyReserved))continue;
    due.push(move);heavyReserved ||= heavy;
  }
  state.pendingMoves=state.pendingMoves.filter(move=>!due.includes(move));
  // Authored ritual releases do not consume the next rotation step or combine two pressure skills.
  const rotation = due.length&&actor.boss.pendingFiller?[actor.boss.pendingFiller]:phase.rotation[state.rotationStep++ % phase.rotation.length];
  const expanded=Array.from({length:count},(_,i)=>rotation[i%rotation.length]);
  const burst=phase.resourceBurst;
  if (!due.length && burst && available(burst)) return [{abilityId:burst},...expanded.map(abilityId=>({abilityId}))].slice(0,count);
  return [...due, ...expanded.map(abilityId => ({ abilityId }))].slice(0, count);
}

export function validateBossDefinition(actor, content, fail) {
  if (!actor.boss) return;
  const boss = actor.boss, id = actor.id;
  const abilityExists = skill => typeof skill === 'string' && Object.hasOwn(content.abilities, skill);
  validateBossRitual(actor,content,fail);
  const scripted=boss.type==='scripted';
  const generic=boss.type==='phased'||scripted;
  if ((!generic && boss.type!=='three_phase_dragon') || !Array.isArray(boss.phases) || (generic ? boss.phases.length<(scripted?1:2) || boss.phases.length>(actor.northKe7Brood?6:5) : boss.phases.length!==3)) {
    fail(`${id}: invalid boss phases`); return;
  }
  if(actor.northKe7Brood!==undefined && (actor.northKe7Brood!==true || boss.type!=='phased' ||
    boss.phases.length!==6 || !content.enemies.north7_shoal_add))fail(id+': invalid brood boss');
  boss.phases.forEach((phase, index) => {
    if (!phase || typeof phase.name !== 'string' || !phase.name
      || !Number.isFinite(phase.atHpRatio) || phase.atHpRatio <= 0 || phase.atHpRatio > 1
      || (index === 0 ? phase.atHpRatio !== 1 : phase.atHpRatio >= boss.phases[index - 1]?.atHpRatio)
      || (generic ? ![1,2].includes(phase.actionsPerTurn) : phase.actionsPerTurn !== (index === 2 ? 2 : 1))
      || (phase.damageMultiplier!==undefined && (!Number.isFinite(phase.damageMultiplier)||phase.damageMultiplier<1||phase.damageMultiplier>3))
      || !Array.isArray(phase.rotation) || !phase.rotation.length) { fail(`${id}: invalid boss phase ${index + 1}`); return; }
    if (phase.resourceBurst!==undefined) {
      const skill=content.abilities[phase.resourceBurst],cost=skill?.cost?.resource;
      if (!actor.abilities?.includes(phase.resourceBurst) || !skill?.effects?.some(effect=>effect.type==='damage') || !['enemy','all_enemies'].includes(skill.target) || !cost || !actor.resources?.[cost.id] || (cost.amount??cost.min??0)<1 || (cost.amount??cost.min)>actor.resources[cost.id].max) fail(id+': invalid boss resource burst');
    }
    for (const moves of phase.rotation) {
      if (!Array.isArray(moves) || moves.length !== phase.actionsPerTurn
        || moves.some(skill => !abilityExists(skill) || !actor.abilities?.includes(skill)
          || !['enemy', 'all_enemies', 'self', 'ally', 'all_allies'].includes(content.abilities[skill].target)
          || !content.abilities[skill].effects?.some(effect => ['damage','status','shield'].includes(effect.type)))) fail(`${id}: invalid boss rotation`);
    }
  });
  const rule = boss.suppression;
  if ((!generic || rule) && (!rule || !Object.hasOwn(content.statuses, rule.statusId ?? '') || rule.maxStacks !== 2
    || content.statuses[rule.statusId]?.maxStacks !== rule.maxStacks || content.statuses[rule.statusId]?.kind !== 'debuff'
    || JSON.stringify(rule.durations) !== '[3,3,2]'
    || !Array.isArray(rule.fireMultipliers) || rule.fireMultipliers.length !== rule.maxStacks + 1
    || rule.fireMultipliers.some((value, index) => !Number.isFinite(value) || value < 1 || (index > 0 && value > rule.fireMultipliers[index - 1])))) fail(`${id}: invalid boss suppression`);
  if (boss.restorePartyMpOnTransition!==undefined && typeof boss.restorePartyMpOnTransition!=='boolean') fail(id+': invalid phase MP rule');
  if(boss.pendingFiller!==undefined){const s=content.abilities[boss.pendingFiller];if(!actor.abilities?.includes(boss.pendingFiller)||!s||s.cost?.mp||s.cooldown||s.windup||s.target!=='enemy'||!s.effects?.some(e=>e.type==='damage'))fail(id+': invalid pending move filler');}
  const fallback = content.abilities[boss.phases[0]?.rotation?.[0]?.[0]];
  if (!fallback || fallback.cost?.mp || fallback.cost?.resource || fallback.cooldown || fallback.windup) fail(`${id}: boss requires a free fallback attack`);
}
