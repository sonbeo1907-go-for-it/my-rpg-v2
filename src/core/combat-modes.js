import {supportFollowupLimit} from './support-followup.js';
import {teamResourceValue} from './team-resources.js';
import {battleMaxMp} from './stat-values.js';

import {isAlive} from "./actor-life.js";
// Modes and their timers live on the owning actor and travel between dungeon rooms.
export function activeCombatMode(actor) { return actor?.combatModes?.[actor.activeMode] ?? null; }
export function modeLifetime(mode) { return mode?.lifetime ?? 'resource'; }
export function commandAbilityIds(actor) {
  const mode=activeCombatMode(actor);
  if (mode?.commandAbilities) return mode.commandAbilities;
  if (!mode && actor.preModeAbility) return [actor.preModeAbility,'$defend'];
  return ['$attack',...(actor.normalAbilities && !mode ? actor.normalAbilities : actor.abilities),'$defend'];
}
export function enterCombatMode(battle,actor,id,io,appliedModifiers,followUpBonus) {
  const mode=actor.combatModes?.[id];
  const refresh=actor.activeMode===id && mode?.renewal;
  if (!mode || (actor.activeMode && !refresh)) throw new Error('Không thể chuyển dạng.');
  if (mode.renewal) {
    const {attackFactor,maxStacks}=mode.renewal;
    const tier=refresh ? Math.min(maxStacks,(actor.modeRenewalTier??1)+1) : 1;
    actor.modeRenewalTier=tier;
    // Recompute from the ranked cast, never from an already multiplied buff.
    const base=appliedModifiers??mode.statModifiers;
    appliedModifiers={...base,attack:base.attack*attackFactor**(tier-1)};
    if(refresh){
      actor.modeAppliedModifiers=appliedModifiers;
      refreshRoundCombatMode(battle,actor,io,mode.durationRounds+tier-1);
      return;
    }
  }
  actor.activeMode=id;
  if(mode.initialResource!==undefined)actor.resourceValues[mode.resource]=mode.initialResource;
  if(mode.resetResourceOnEnter)actor.resourceValues[mode.resetResourceOnEnter]=0;
  if(followUpBonus!==undefined)actor.modeFollowUpBonus=followUpBonus;else delete actor.modeFollowUpBonus;
  if(appliedModifiers)actor.modeAppliedModifiers={...appliedModifiers};else delete actor.modeAppliedModifiers;
  if (modeLifetime(mode)==='rounds') actor.modeExpiresAfterRound=battle.round+mode.durationRounds-1;
  if (modeLifetime(mode)==='turns') actor.modeTurnsRemaining=mode.durationTurns;
  io.write(battle,actor.name+' triển khai '+mode.name+'.');
  io.emit(battle,{type:'mode_enter',sourceId:actor.id,mode:id});
  if (mode.entryEffects) io.apply(battle,actor,mode.entryEffects);
}
export function refreshRoundCombatMode(battle, actor, io, duration = activeCombatMode(actor).durationRounds) {
  const mode = activeCombatMode(actor);
  actor.modeExpiresAfterRound = Math.max(actor.modeExpiresAfterRound ?? 0, battle.round + duration - 1);
  io.emit(battle, {type:'mode_refresh', sourceId:actor.id, mode:actor.activeMode});
  io.write(battle, actor.name+' làm mới '+mode.name+' trong '+duration+' vòng.');
}
export function leaveCombatMode(battle,actor,reason,io) {
  const mode=activeCombatMode(actor);
  if (!mode) return false;
  const id=actor.activeMode;
  if(mode.clearResourceOnExit)actor.resourceValues[mode.clearResourceOnExit]=0;
  delete actor.activeMode;delete actor.modeExpiresAfterRound;delete actor.modeTurnsRemaining;delete actor.modeAppliedModifiers;delete actor.modeFollowUpBonus;delete actor.modeCounterStacks;delete actor.modeRenewalTier;
  if(mode.exitCooldown){
    const {abilityId,rounds}=mode.exitCooldown;
    // Match ordinary skill cooldowns: skip the next N round starts, available at R+N+1.
    actor.cooldowns??={};actor.cooldowns[abilityId]=Math.max(actor.cooldowns[abilityId]??0,rounds+1);
    io.emit(battle,{type:'cooldown_started',sourceId:actor.id,abilityId,rounds,reason:'mode_exit',mode:id});
    io.write(battle,actor.name+': '+battle.content.abilities[abilityId].name+' bắt đầu hồi chiêu '+rounds+' vòng sau khi rời '+mode.name+'.');
  }
  if(mode.reentryCooldownRounds){actor.modeReentryAfterRound??={};actor.modeReentryAfterRound[id]=battle.round+mode.reentryCooldownRounds;io.write(battle,actor.name+': '+mode.name+' nghỉ '+mode.reentryCooldownRounds+' vòng.');io.emit(battle,{type:'mode_reentry_cooldown',sourceId:actor.id,mode:id,readyRound:battle.round+mode.reentryCooldownRounds+1});}
  for (const [key,state] of Object.entries(actor.companionStates??{})) {
    if (actor.companions[key].requiresMode===id) {delete actor.companionStates[key];io.emit(battle,{type:'companion_exit',sourceId:actor.id,companionId:key,reason});}
  }
  io.emit(battle,{type:'mode_exit',sourceId:actor.id,mode:id,reason});
  io.write(battle,mode.name+' rời sân.');
  if (mode.exitMpRatio>0) io.restore(battle,actor,'mp',Math.ceil(battleMaxMp(battle.content,actor)*mode.exitMpRatio),actor.id);
  return true;
}
export function isContinuingVictory(battle) { return battle?.outcome==='victory' && battle.continuesOnVictory===true; }
export function recordPaidMpForModes(battle,actor,paidMp,io) {
  if(paidMp<=0||battle.outcome&&!isContinuingVictory(battle))return;
  for(const owner of battle.actors){
    const passive=owner.passive;
    if(owner.team!==actor.team||!isAlive(owner)||owner.activeMode||passive?.type!=='team_mp_charge_mode')continue;
    const resource=passive.chargeResource;
    const threshold=owner.resources[resource].max;
    owner.resourceValues[resource]=Math.min(threshold,(owner.resourceValues[resource]??0)+paidMp);
    if(owner.resourceValues[resource]===threshold){
      io.announce?.(battle,owner,actor.id);
      enterCombatMode(battle,owner,passive.modeId,io);
    }
  }
}
export function checkCombatMode(battle,actor,reason,io) {
  const ended=!isAlive(actor) || (battle.outcome && !isContinuingVictory(battle));
  if (ended) {delete actor.pendingMode;delete actor.companionStates;}
  const mode=activeCombatMode(actor);
  const expired=modeLifetime(mode)==='rounds' ? (reason==='round_end' ? battle.round>=actor.modeExpiresAfterRound : battle.round>actor.modeExpiresAfterRound)
    : modeLifetime(mode)==='turns' ? (actor.modeTurnsRemaining??0)<=0 : false;
  if(actor.modeResourceEnding&&!ended)return false;
  const personalExit=reason==='turn_start'||reason==='round_end'||
    (reason==='action_end'&&mode?.emptyExit==='action_end_or_turn_start');
  const empty=modeLifetime(mode)==='team_resource'
    ? ['turn_start','round_end','action_end'].includes(reason)&&teamResourceValue(battle,actor,mode.resource)<=0
    : modeLifetime(mode)==='resource'&&personalExit&&(actor.resourceValues?.[mode?.resource]??0)<=0;
  const bossGone=mode?.exitCondition==='no_boss'&&!battle.actors.some(other=>other.team!==actor.team&&isAlive(other)&&(other.boss||other.bossClass==='super'));
  if(empty&&!ended&&!bossGone&&mode?.resourceEndAbility){
    actor.modeResourceEnding=true;
    try{io.pulse(battle,actor,mode.resourceEndAbility,mode.name,'resource_end');}
    finally{delete actor.modeResourceEnding;}
  }
  const exited=mode&&(ended||expired||empty||bossGone)?leaveCombatMode(battle,actor,reason,io):false;
  const p=actor.passive;
  if(!ended&&!actor.activeMode&&p?.alternatingModes&&['round_start','turn_start'].includes(reason)){
    enterCombatMode(battle,actor,p.alternatingModes[(battle.round-1)%p.alternatingModes.length],io);
    return true;
  }
  if(!ended&&!actor.activeMode&&p?.type==='ally_skill_charge_stance'){
    enterCombatMode(battle,actor,p.defaultMode,io);
    return true;
  }
  if(!exited&&!actor.activeMode&&!ended&&['turn_start','team_resource_changed'].includes(reason)&&p?.type==='team_resource_mode'&&teamResourceValue(battle,actor,p.resource)>=p.threshold){io.announce?.(battle,actor,actor.id);enterCombatMode(battle,actor,p.modeId,io);return true;}
  return exited;
}
export function switchDefenseStance(battle,actor,io){
 const passive=actor.passive;
 if(passive?.type!=='ally_skill_charge_stance'||!isAlive(actor))return;
 const attacking=actor.activeMode===passive.alternateMode;
 if(!attacking&&(actor.resourceValues[passive.resource]??0)<passive.threshold)return;
 leaveCombatMode(battle,actor,'defend',io);
 enterCombatMode(battle,actor,attacking?passive.defaultMode:passive.alternateMode,io);
}
// Turn-based modes count the owner's own turns, including the turn that entered the mode.
export function spendModeTurn(actor,phase) {
  const mode=activeCombatMode(actor);
  if (!mode || modeLifetime(mode)!=='turns' || actor.modeTurnsRemaining===undefined) return false;
  if(mode.durationClock==='main_turn'&&phase==='extra')return false;
  actor.modeTurnsRemaining -= 1;
  return true;
}
export function modeAvailability(actor,skill) {
  const mode=activeCombatMode(actor);
  const allowed=mode?.commandAbilities??mode?.allowedAbilities;
  if (mode && !allowed.includes(skill.id)) return {ok:false,reason:'Không thể sử dụng khi '+mode.name+' đang hiện diện.'};
  if (!mode && actor.preModeAbility && ![actor.preModeAbility,'$defend'].includes(skill.id)) return {ok:false,reason:'Cần triển khai Thổ Địa Vũ Trang.'};
  if (!mode && actor.normalAbilities && ![...actor.normalAbilities,'$attack','$defend'].includes(skill.id)) return {ok:false,reason:'Kỹ năng chỉ dùng trong dạng chiến đấu tương ứng.'};
  if (skill.requiresMode && actor.activeMode!==skill.requiresMode) return {ok:false,reason:'Cần '+(actor.combatModes?.[skill.requiresMode]?.name??skill.requiresMode)+'.'};
  if (skill.effects.some(effect=>effect.type==='prepare_mode') && (actor.activeMode||actor.pendingMode)) return {ok:false,reason:actor.pendingMode?'Đang chuẩn bị lên giáp vào đầu vòng sau.':'Đã triển khai giáp.'};
  const summon=skill.effects.find(effect=>effect.type==='summon_companion');
  if (summon && actor.companionStates?.[summon.companion]) return {ok:false,reason:'Golem đang được triệu hồi hoặc còn hiện diện.'};
  const required=skill.requiresResource;
  if (required && (actor.resourceValues?.[required.id]??0)<required.min) return {ok:false,reason:'Cần '+required.min+' '+(actor.resources?.[required.id]?.name??required.id)+'.'};
  return null;
}
// Each scene retains its own source. One audio override wins; silent modes never mute Magnamut.
export function battlePresentation(actors) {
  const scenes=[];
  for (const actor of actors.filter(actor=>isAlive(actor))) {
    const mode=activeCombatMode(actor);
    if (mode && !['actor','none'].includes(mode.presentationScope)) scenes.push({ownerId:actor.id,mode:actor.activeMode,name:mode.name,music:mode.music,background:mode.background,summary:actor.modeFollowUpBonus!==undefined?('+'+Number(((actor.modeAppliedModifiers?.magic??mode.statModifiers?.magic??0)*100).toFixed(2))+'% MAG · Liên kích '+supportFollowupLimit(actor)+' lần/vòng · thêm '+Number((actor.modeFollowUpBonus*100).toFixed(2))+'% MAG hệ số'):mode.summary??'+15 MAG căn bản · Mệnh lệnh hủy diệt'});
    for (const [id,state] of Object.entries(actor.companionStates??{})) {
      if (!state.active) continue;
      const companion=actor.companions[id];
      scenes.push({ownerId:actor.id,mode:id,name:companion.name,background:companion.background,summary:companion.summary});
    }
  }
  if (!scenes.length) return null;
  const primary=scenes.find(scene=>scene.music)??scenes[0];
  return {...primary,scenes,music:scenes.find(scene=>scene.music)?.music??null};
}
