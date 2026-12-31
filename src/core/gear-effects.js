import {gearSupportCooldown} from './guardian-gear.js';
import {lifeDebt,externalHealingBlocked} from './life-debt.js';
import {battleMaxMp} from './stat-values.js';
import {matchingFactionGear} from './faction-gear.js';

import {isAlive} from "./actor-life.js";
import {activeStatuses} from './status-state.js';

const alive=isAlive;
function* recipes(actor,type){const seen=new Set();for(const r of actor.gearEffects??[]){if(seen.has(r.effectGroup)||r.effect.type!==type)continue;seen.add(r.effectGroup);yield r;}}
function ready(b,a,r){return alive(a)&&b.round>=(a.gearEffectReadyRounds?.[r.effectGroup]??0)&&(!r.oncePerRound||a.gearEffectProcRounds?.[r.effectGroup]!==b.round)&&(!r.oncePerEncounter||!a.gearEffectEncounterUses?.[r.effectGroup]);}
function activated(b,a,r,io,targetId=a.id){
 if(r.cooldownRounds)(a.gearEffectReadyRounds??={})[r.effectGroup]=b.round+r.cooldownRounds;
 if(r.oncePerRound)(a.gearEffectProcRounds??={})[r.effectGroup]=b.round;
 if(r.oncePerEncounter)(a.gearEffectEncounterUses??={})[r.effectGroup]=true;
 io.emit(b,{type:'passive',sourceId:a.id,targetId,label:r.name,gearEffectId:r.id});io.write(b,a.name+' kích hoạt '+r.name+'.');
}
const activeSkill=ctx=>Boolean(ctx?.skill&&ctx.skillId&&!ctx.skillId.startsWith('$')&&!ctx.reaction&&!ctx.automatic&&ctx.skill?.activation!=='passive');
const singleSkill=ctx=>activeSkill(ctx)&&ctx.skill?.target==='enemy';
const regain=(b,a,amount,io)=>{const before=a.mp;io.restore(b,a,'mp',amount,a.id);return a.mp>before;};

export function initializeGearEncounter(b,preserve=false){for(const a of b.actors){if(!preserve||a.gearEncounterId!==b.encounterId){a.gearEncounterId=b.encounterId;a.gearEffectEncounterUses={};}}}

function activateTeamGear(b,actor,recipe,io,targetId){
 ((b.gearTeamProcRounds??={})[actor.team]??={})[recipe.effectGroup]=b.round;
 activated(b,actor,recipe,io,targetId);
}

function restoreTeamHpAtRoundStart(b,io){
 const winners=new Map();
 for (const actor of b.actors) for(const recipe of recipes(actor,'round_team_heal')){
   if(!ready(b,actor,recipe)||b.gearTeamProcRounds?.[actor.team]?.[recipe.effectGroup]===b.round)continue;
   const amount=Math.ceil(actor.stats.maxHp*recipe.effect.ratio);
   if(amount>(winners.get(actor.team)?.amount??0))winners.set(actor.team,{actor,recipe,amount});
 }
 for(const {actor,recipe,amount} of winners.values()){
   const allies=b.actors.filter(ally=>ally.team===actor.team&&alive(ally)&&(ally.hp<ally.stats.maxHp||lifeDebt(ally)>0));
   if(!allies.length)continue;
   activateTeamGear(b,actor,recipe,io);
   for(const ally of allies)io.heal(b,ally,amount,actor.id,recipe.name);
 }
}

function restoreFactionGearMp(b,actor,clock,io){
 for(const recipe of matchingFactionGear(actor)){
  const {mpRestore}=recipe.effect;
  if(mpRestore?.clock!==clock||!ready(b,actor,recipe))continue;
  if(regain(b,actor,Math.ceil(battleMaxMp(b.content,actor)*mpRestore.ratio),io))activated(b,actor,recipe,io);
 }
}

export function gearTurnEnd(b,actor,io){
 if(!b.outcome)restoreFactionGearMp(b,actor,'turn',io);
}

export function gearAfterCounter(b,source,io){
 const allies=b.actors.filter(ally=>ally.team===source.team&&alive(ally));
 if(!allies.some(ally=>ally.mp<battleMaxMp(b.content,ally)))return;
 let winner;
 for(const actor of allies){
  for(const recipe of recipes(actor,'counter_team_mp')){
   if(!ready(b,actor,recipe)||b.gearTeamProcRounds?.[actor.team]?.[recipe.effectGroup]===b.round)continue;
   const amount=Math.ceil(battleMaxMp(b.content,actor)*recipe.effect.ratio);
   if(amount>(winner?.amount??0))winner={actor,recipe,amount};
  }
 }
 if(!winner)return;
 activateTeamGear(b,winner.actor,winner.recipe,io);
 for(const ally of allies)io.restore(b,ally,'mp',winner.amount,winner.actor.id);
}

export function activateEndRoundGear(b,io){
 const living=b.actors.filter(alive);
 for(const actor of living)restoreFactionGearMp(b,actor,'round',io);
 // Use lineup order to break ties among eligible wearers.
 for(const actor of [...living].sort((a,z)=>(a.formationSlot??0)-(z.formationSlot??0))){
  const allies=living.filter(ally=>ally.team===actor.team&&ally.id!==actor.id);
  if(allies.some(ally=>ally.hp*actor.stats.maxHp>actor.hp*ally.stats.maxHp))continue;
  for(const recipe of recipes(actor,'vital_mp_share')){
   if(!ready(b,actor,recipe)||b.gearTeamProcRounds?.[actor.team]?.[recipe.effectGroup]===b.round)continue;
   if(!allies.some(ally=>ally.mp<battleMaxMp(b.content,ally)))continue;
   activateTeamGear(b,actor,recipe,io);
   for(const ally of allies)io.restore(b,ally,'mp',Math.ceil(battleMaxMp(b.content,ally)*recipe.effect.ratio),actor.id);
  }
 }
}

export function activateRoundGear(b,io){
 restoreTeamHpAtRoundStart(b,io);
 for(const a of b.actors){if(!alive(a))continue;const seen=new Set();for(const r of a.gearEffects??[]){
  if(r.hook&&r.hook!=='round_start'||seen.has(r.effectGroup)||!ready(b,a,r))continue;seen.add(r.effectGroup);
  const statuses=activeStatuses(a).filter(s=>(s.remaining==null||s.remaining>0)&&(s.stacks??1)>0);
  if(r.condition==='no_ward'&&statuses.some(s=>{const ward=b.content.statuses[s.id]?.effectImmunity;return ward&&(s.charges??ward.charges)>0;}))continue;
  if(r.condition==='missing_hp'&&a.hp>=a.stats.maxHp&&lifeDebt(a)<=0||r.condition==='missing_mp'&&a.mp>=battleMaxMp(b.content,a))continue;
  if(r.condition==='missing_status'&&statuses.some(s=>s.id===r.effect.status))continue;
  const e=r.effect;
  if(e.type==='status')io.status(b,a,e.status,e.duration,a.id);
  else if(e.type==='heal')io.heal(b,a,Math.ceil(a.stats.maxHp*e.ratio),a.id);
  else if(e.type==='mp')io.restore(b,a,'mp',Math.ceil(battleMaxMp(b.content,a)*e.ratio),a.id);
  else continue;
  activated(b,a,r,io);
 }}
}

export function gearFirstMainTurn(battle,actor,io){
 if(battle.outcome||battle.phase!=='main'||battle.firstReadyMainTurnRound===battle.round)return;
 battle.firstReadyMainTurnRound=battle.round;
 for(const recipe of recipes(actor,'first_turn_team_offense')){
  if(!ready(battle,actor,recipe))continue;
  const {status,baseStatModifiers}=recipe.effect;
  activated(battle,actor,recipe,io);
  for(const ally of battle.actors){
   if(ally.team===actor.team&&alive(ally))io.status(battle,ally,status,1,actor.id,{baseStatModifiers});
  }
 }
}

export function gearMainTurn(b,a,io){if(b.phase!=='main')return;gearSupportCooldown(b,a,io);for(const r of recipes(a,'low_mp'))if(ready(b,a,r)&&a.mp/battleMaxMp(b.content,a)<=r.effect.threshold){if(regain(b,a,Math.max(r.effect.minimum,Math.ceil(battleMaxMp(b.content,a)*r.effect.ratio)),io))activated(b,a,r,io);}}
export function gearGuardReduction(a){return activeStatuses(a).some(s=>s.id==='guard'&&(s.remaining==null||s.remaining>0))?[...recipes(a,'guard_reduction')].reduce((n,r)=>n+r.effect.ratio,0):0;}
export function gearIncomingMultiplier(b,target,effect,io){let ratio=1;for(const r of recipes(target,'direct_reduction'))if(r.effect.damageType===effect.damageType&&ready(b,target,r)){ratio*=1-r.effect.ratio;activated(b,target,r,io);}return ratio;}

export function gearOutgoingMultiplier(b,a,target,ctx,matchedElements=[]){
 let result=1;
 // Reuse this hit's weakness match, including exposures reserved by the cast.
 if(a.combatModes?.[a.activeMode]&&matchedElements.length)
  for(const {effect} of recipes(a,'mode_element_offense'))
   if(matchedElements.includes(effect.element))result*=1+effect.weaknessAmp;
 if(activeSkill(ctx)&&ctx.paidMp>0)for(const r of recipes(a,'paid_mp_damage'))result*=1+Math.min(r.effect.cap,Math.floor(ctx.paidMp/r.effect.perMp)*r.effect.ratio);
 const spent=ctx.teamResourceSpent?.sword_soul??0;
 if(spent>0)for(const r of recipes(a,'soul_spend_damage'))result*=1+r.effect.perSpent*spent;
 if(!singleSkill(ctx))return result;
 const hp=ctx.gearTargetHpRatios?.get(target.id)??target.hp/target.stats.maxHp;
 for(const r of recipes(a,'healthy_target_bonus'))if(hp>=r.effect.threshold)result*=1+r.effect.ratio;
 for(const r of recipes(a,'execute_bonus'))if(hp<r.effect.threshold)result*=1+r.effect.ratio;
 return result;
}
export function gearShieldExtra(a,baseAbsorbed){return Math.floor(baseAbsorbed*[...recipes(a,'shield_only_bonus')].reduce((n,r)=>n+r.effect.ratio,0));}

export function gearHpLoss(b,a,hpAfterLoss,io){
 if(!alive(a)||hpAfterLoss<=0)return;
 for(const r of recipes(a,'critical_heal'))if(ready(b,a,r)&&hpAfterLoss/a.stats.maxHp<r.effect.threshold&&a.hp<a.stats.maxHp){activated(b,a,r,io);io.heal(b,a,Math.round(a.stats.maxHp*r.effect.ratio),a.id);}
}
export function gearAfterDirectHit(b,target,impact,io){
 if(impact.lostHp>0)gearHpLoss(b,target,impact.hpAfter,io);
 for(const r of recipes(target,'impact_shield'))if(ready(b,target,r)&&impact.lostHp+impact.absorbed>=target.stats.maxHp*r.effect.threshold){const amount=Math.round(target.stats.maxHp*r.effect.ratio);if(amount>target.shield){activated(b,target,r,io);io.shield(b,target,amount);}}
}
export function gearObserveWeakness(b,attacker,io){for(const a of b.actors){if(a.team!==attacker.team)continue;for(const r of recipes(a,'ally_weakness_shield'))if(ready(b,a,r)){const amount=Math.round(a.stats.maxHp*r.effect.ratio);if(amount>a.shield){activated(b,a,r,io);io.shield(b,a,amount);}}}}

export function gearBuffApplied(b,source,target,definition,io){
 if(definition.kind!=='buff'||!source||source.id===target.id||source.team!==target.team)return;
 for(const r of recipes(source,'ally_buff_mp'))if(ready(b,source,r)&&source.mp<battleMaxMp(b.content,source)){activated(b,source,r,io);regain(b,source,r.effect.amount,io);}
}

// Choose once before the heal resolves: AoE order cannot change the lowest-HP recipient.
export function prepareGearHealing(b,actor,targets,skill,ctx){
 if(!activeSkill(ctx)||!skill.effects.some(e=>e.type==='heal'))return;
 const candidates=targets.filter(t=>alive(t)&&t.team===actor.team&&!externalHealingBlocked(t,actor.id)).sort((a,b)=>a.hp/a.stats.maxHp-b.hp/b.stats.maxHp);
 ctx.gearHealRatios=new Map(candidates.map(t=>[t.id,t.hp/t.stats.maxHp]));
 ctx.gearHealTargets=new Map([...recipes(actor,'emergency_heal')].map(r=>[r.effectGroup,candidates.find(t=>t.hp/t.stats.maxHp<r.effect.threshold)?.id]));
}
export function gearSkillHealed(b,source,target,{available,amount},ctx,io){
 if(!activeSkill(ctx)||!(available>0)||!alive(target))return;
 if(source.team===target.team)for(const r of recipes(source,'paid_heal_offense')){
  if(!(ctx.paidMp>=r.effect.minMp))continue;
  ctx.paidHealTargets??=new Set();
  if(ctx.paidHealTargets.has(target.id))continue;
  if(!ctx.paidHealTargets.size)activated(b,source,r,io,target.id);
  ctx.paidHealTargets.add(target.id);
  io.status(b,target,r.effect.status,r.effect.duration,source.id);
  io.status(b,target,r.effect.ampStatus,undefined,source.id);
 }
 // Other healing gear still requires HP actually restored.
 if(!amount)return;
 for(const r of recipes(source,'emergency_heal'))if(ready(b,source,r)&&ctx.gearHealTargets?.get(r.effectGroup)===target.id){activated(b,source,r,io,target.id);io.heal(b,target,Math.round(target.stats.maxHp*r.effect.ratio),source.id);}
 if(source.id===target.id||source.team!==target.team)return;
 for(const r of recipes(target,'healed_mp'))if(ready(b,target,r)&&target.mp<battleMaxMp(b.content,target)){activated(b,target,r,io);regain(b,target,r.effect.amount,io);}
}
export function prepareGearShielding(b,actor,ctx,io){
 if(!activeSkill(ctx)||!ctx.skill.effects.some(effect=>effect.type==='shield'))return;
 for(const recipe of recipes(actor,'shield_precast')){
   if(!ready(b,actor,recipe))continue;
   const {status,duration}=recipe.effect;
   io.status(b,actor,status,duration,actor.id);
   activated(b,actor,recipe,io);
 }
}

export function previewGearShieldCaster(actor,skill,content){
 if(!skill?.id||skill.id.startsWith('$')||skill.activation==='passive')return actor;
 const sealed=(actor.statuses??[]).reduce((count,status)=>count+(content?.statuses?.[status.id]?.buffRejection&&(status.remaining==null||status.remaining>0)?status.charges??1:0),0);
 const prepared=[...recipes(actor,'shield_precast')].slice(sealed);
 if(!prepared.length)return actor;
 const statuses=(actor.statuses??[]).filter(status=>!prepared.some(recipe=>recipe.effect.status===status.id));
 for(const {effect} of prepared){
  statuses.push({id:effect.status,sourceId:actor.id,remaining:effect.duration,stacks:1});
 }
 return {...actor,statuses};
}

export function gearSupportMultiplier(actor,type,skill){
 if(!skill?.id||skill.id.startsWith('$')||skill.activation==='passive')return 1;
 const ratio=key=>Math.max(0,...[...recipes(actor,key)].map(r=>r.effect.ratio));
 return type==='shield' ? 1+ratio('skill_shield_boost')+ratio('shield_precast') : 1+ratio('skill_heal_boost');
}
export function gearAfterAction(b,actor,skill,io,mpBefore=actor.mp){
 if(skill.id!=='$defend')return;
 if(alive(actor))for(const r of recipes(actor,'defend_critical')){
  if(ready(b,actor,r)&&io.status(b,actor,r.effect.status,r.effect.duration,actor.id))activated(b,actor,r,io);
 }
 for(const r of recipes(actor,'defend_mp'))if(ready(b,actor,r)&&actor.mp<battleMaxMp(b.content,actor)){activated(b,actor,r,io);regain(b,actor,r.effect.amount,io);}
 const amount=Math.max(0,actor.mp-mpBefore);
 if(!alive(actor)||!amount)return;
 for(const r of recipes(actor,'defend_mp_share')){
  const team=b.gearTeamProcRounds?.[actor.team];if(team?.[r.effectGroup]===b.round)continue;
  const allies=b.actors.filter(a=>alive(a)&&a.team===actor.team&&a.id!==actor.id&&a.mp<battleMaxMp(b.content,a));if(!allies.length)continue;
  ((b.gearTeamProcRounds??={})[actor.team]??={})[r.effectGroup]=b.round;
  activated(b,actor,r,io);for(const ally of allies)io.restore(b,ally,'mp',amount,actor.id);
 }
}

export function gearSwordSoulCreated(b,actor,amount,io){
 if(!alive(actor)||amount<=0)return;
 for(const r of recipes(actor,'soul_creation_mp'))if(ready(b,actor,r)){
  activated(b,actor,r,io);
  const ratio=r.effect.ratio;
  for(const ally of b.actors.filter(a=>a.team===actor.team&&alive(a)))io.restore(b,ally,'mp',Math.ceil(battleMaxMp(b.content,ally)*ratio),actor.id);
  io.write(b,actor.name+' kích hoạt '+r.name+': hồi '+Math.round(ratio*100)+'% MP cho cả đội.');
 }
}

export function gearSoulVigil(b,actor,resource,io){
 if(resource!=='sword_soul'||!alive(actor))return;
 for(const recipe of recipes(actor,'soul_creation_guard')){
  if(ready(b,actor,recipe)&&io.status(b,actor,recipe.effect.status,recipe.effect.duration,actor.id))activated(b,actor,recipe,io);
 }
}

function rollTeamAttackGear(b,actor,ctx,io){
 if(ctx.reaction||ctx.automatic||(!activeSkill(ctx)&&ctx.skillId!=='$attack'))return;
 const hits=ctx.gearImpacts??[];
 const target=hits.find(hit=>hit.target.id===ctx.primaryTargetId&&alive(hit.target))?.target
   ??hits.find(hit=>alive(hit.target))?.target;
 if(!target)return;
 for(const recipe of recipes(actor,'attack_team_ruse')){
  if(!ready(b,actor,recipe)||b.gearTeamProcRounds?.[actor.team]?.[recipe.effectGroup]===b.round)continue;
  const effect=recipe.effect,roll=b.random(),both=roll>=effect.dispelChance+effect.dampenChance;
  if(!Number.isFinite(roll)||roll<0||roll>=1)throw Error('Nguồn ngẫu nhiên hiệu ứng gear không hợp lệ.');
  activateTeamGear(b,actor,recipe,io,target.id);
  if(roll<effect.dispelChance||both)io.dispel(b,actor,target,1);
  if(roll>=effect.dispelChance)io.status(b,target,effect.status,effect.duration,actor.id);
 }
}

function gearAfterMoonlightFollowUp(b,actor,ctx,io){
 if(ctx.reactionKind!=='follow_up'||!ctx.gearImpacts?.some(hit=>hit.elements.includes('moon')))return;
 for(const recipe of recipes(actor,'moonlight_follow_up')){
  const {status,duration}=recipe.effect;
  const buff=io.status(b,actor,status,duration,actor.id);
  let removed=0;
  if(b.gearTeamProcRounds?.[actor.team]?.[recipe.effectGroup]!==b.round){
   for(const enemy of b.actors)if(enemy.team!==actor.team&&alive(enemy))removed+=io.dispel(b,actor,enemy,1,false,true);
  }
  if(removed>0)activateTeamGear(b,actor,recipe,io);
  else if(buff)activated(b,actor,recipe,io);
 }
}

function applyEffectDamageVulnerability(battle,actor,context,io){
 if(!activeSkill(context)&&context.reactionKind!=='follow_up')return;
 const targets=new Set(context.gearImpacts?.filter(hit=>hit.effectDamage&&alive(hit.target)).map(hit=>hit.target));
 if(!targets.size)return;
 for(const recipe of recipes(actor,'effect_damage_vulnerability')){
  if(!ready(battle,actor,recipe))continue;
  const {status,duration}=recipe.effect;
  let applied=false;
  for(const target of targets)if(io.status(battle,target,status,duration,actor.id))applied=true;
  if(applied)activated(battle,actor,recipe,io);
 }
}

export function gearAfterAttack(b,actor,ctx,io){
 if(!alive(actor))return;
 applyEffectDamageVulnerability(b,actor,ctx,io);
 gearAfterMoonlightFollowUp(b,actor,ctx,io);
 rollTeamAttackGear(b,actor,ctx,io);
 if(!activeSkill(ctx))return;
 const hits=ctx.gearImpacts??[];
 for(const r of actor.gearEffects??[]){if(!ready(b,actor,r))continue;const e=r.effect;
  if(e.type==='weakness_mp'&&hits.some(h=>h.weakness)&&actor.mp<battleMaxMp(b.content,actor)){activated(b,actor,r,io);regain(b,actor,e.amount,io);}
  if(e.type==='damage_status'){
   const valid=hits.filter(h=>h.lostHp>0&&h.damageType===e.damageType&&alive(h.target));const hit=valid.find(h=>h.target.id===ctx.primaryTargetId)??valid[0];
   if(hit){activated(b,actor,r,io,hit.target.id);io.status(b,hit.target,e.status,e.duration,actor.id);}
  }
  if(e.type==='exposure_on_hit'&&singleSkill(ctx)){
   const hit=hits.find(h=>!h.elementWeakness&&alive(h.target));if(!hit)continue;
   const n=b.random();if(!Number.isFinite(n)||n<0||n>=1)throw Error('Nguồn ngẫu nhiên hiệu ứng gear không hợp lệ.');
   if(n<e.chance){const applied=io.status(b,hit.target,'exposure_'+hit.element,undefined,actor.id);if(applied)activated(b,actor,r,io,hit.target.id);}
  }
 }
}
