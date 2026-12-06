
import {isAlive} from "./actor-life.js";
import {specialPassives,hasLiveStatus} from './exclusive-specials.js';
import {procAvailable,markProc} from './exclusive-hooks.js';
import {exclusiveShieldAmount} from './exclusive-shield.js';
import {battleMaxMp} from './stat-values.js';
const alive=isAlive;
function announce(b,a,p,io,targetId=a.id){io.emit(b,{type:'passive',sourceId:a.id,targetId,label:p.name,exclusive:true});io.write(b,a.name+' kích hoạt '+p.name+'.');}
export function exclusiveResourceChanged(b,a,id,delta,io){
 if(!delta||!alive(a))return;
 for(const p of specialPassives(a,'resource_stat_status')){
  if(p.resourceId!==id||p.baseStatPerStack&&delta<0)continue;
  let options;
  if(p.baseStatPerStack){
   const previous=a.statuses.find(s=>s.id===p.statusId)?.stacks??0;
   const stacks=Math.min(b.content.statuses[p.statusId].maxStacks,previous+delta);
   options={stacks:delta,baseStatModifiers:Object.fromEntries(Object.entries(p.baseStatPerStack).map(([key,n])=>[key,n*stacks]))};
  }
  announce(b,a,p,io);
  io.status(b,a,p.statusId,p.duration,a.id,options);
 }
}
export function exclusiveMpSpent(battle,actor,amount,io){
 if(amount<=0||!alive(actor))return;
 const [p]=specialPassives(actor,'low_mp_refill');
 if(!p)return;
 const maxMp=battleMaxMp(battle.content,actor);
 const key='exclusive:low_mp_refill';
 if(actor.mp>=maxMp*p.threshold||battle.round-(actor.procRounds?.[key]??-Infinity)<p.cooldownRounds)return;
 markProc(battle,actor,key);
 announce(battle,actor,p,io);
 io.restore(battle,actor,'mp',maxMp-actor.mp);
}
export function exclusiveAttackResourceChance(a,statusId,trigger,readStat){const p=specialPassives(a,'brace_chance').find(p=>p.statusId===statusId&&p.resourceId===trigger.resource);return p?Math.min(1,trigger.chance+p.bonusChance*Math.max(0,readStat(p.stat))/p.atStat):trigger.chance;}
export function exclusiveHealBonus(b,a,target,skill,io){
 let bonus=0;for(const p of specialPassives(a)){
  if(p.type==='heal_threshold'&&target.team===a.team&&target.hp/target.stats.maxHp<p.threshold)bonus+=io.stat(b,a,p.stat)*p.ratio;
  if(p.type==='heal_buff_count'&&p.abilityIds.includes(skill?.id))bonus+=io.stat(b,a,p.stat)*p.ratio*b.actors.filter(t=>alive(t)&&t.team===a.team&&hasLiveStatus(t,p.statusId)).length;
 }return Math.round(bonus);
}
export function exclusiveAfterSkill(b,a,skill,context,io){
 if(!alive(a))return;const team=b.actors.filter(t=>alive(t)&&t.team===a.team);
 for(const p of specialPassives(a)){
  if(p.type==='defend_recovery'&&skill.id==='$defend'){announce(b,a,p,io);io.restore(b,a,p.resourceId,p.amount);io.heal(b,a,a.stats.maxHp*p.hpRatio,a.id,p.name);}
  if(p.abilityIds&&!p.abilityIds.includes(skill.id))continue;
  if(p.type==='mode_skill_resource'&&a.activeMode===p.modeId)io.restore(b,a,p.resourceId,p.amount);
  if(p.type==='after_skill_shield'){
   const targets=p.target==='all_allies'?team:p.target==='self'?[a]:[[...team].sort((x,y)=>x.hp/x.stats.maxHp-y.hp/y.stats.maxHp)[0]].filter(Boolean);
   if(targets.length){
    announce(b,a,p,io,targets[0].id);
    const amount=exclusiveShieldAmount(b.content,p,skill,key=>io.stat(b,a,key));
    for(const t of targets)io.shield(b,t,amount,a.id);
   }
  }
  if(p.type==='after_skill_mp'&&(!p.requiresStatus||context.startStatusIds?.has(p.requiresStatus))){const amount=p.amount*(p.perAlly?team.filter(t=>t.tags?.includes(p.tag)).length:1);if(amount){announce(b,a,p,io);io.restore(b,a,'mp',amount);}}
 }
}
export function exclusiveShieldBreak(b,a,io){for(const p of specialPassives(a,'shield_break_mp'))if(alive(a)&&procAvailable(b,a,'exclusive_shield_mp')){markProc(b,a,'exclusive_shield_mp');announce(b,a,p,io);io.restore(b,a,'mp',p.amount);}}
export function exclusiveAutomaticHit(b,a,skillId,landed,io){if(!landed||!alive(a))return;for(const p of specialPassives(a,'automatic_damage_mp'))if(p.abilityIds.includes(skillId)&&procAvailable(b,a,'exclusive_auto_mp')){markProc(b,a,'exclusive_auto_mp');announce(b,a,p,io);io.restore(b,a,'mp',p.amount);}}
export function exclusiveWardBlocked(b,owner,target,io){if(!owner||owner.team!==target.team)return;for(const p of specialPassives(owner,'ward_shield')){announce(b,owner,p,io,target.id);io.shield(b,target,Math.round(io.stat(b,owner,p.stat)*p.ratio),owner.id);}}

// Reactive stat buffs cannot recursively trigger another status-observer Trấn.
export function exclusiveEnemyStatusApplied(b,target,definition,io){
 for(const owner of b.actors.filter(a=>alive(a)&&a.team!==target.team))for(const p of specialPassives(owner,'enemy_status_self_buff'))if(p.statusKind===definition.kind){announce(b,owner,p,io,target.id);io.status(b,owner,p.statusId,p.duration,owner.id,{exclusiveReaction:true});}
}
// Called only after a native resource grant actually increased the pool.
export function exclusiveResourceBonus(b,actor,resourceId,io){
 for(const p of specialPassives(actor,'resource_chance_bonus').filter(p=>p.resourceId===resourceId)){
  if(!alive(actor)||(actor.resourceValues[resourceId]??0)>=actor.resources[resourceId].max)continue;
  const failures=actor.exclusiveResourceFailures?.[resourceId]??0,chance=Math.min(1,p.chance+failures*p.failureStep),success=b.random()<chance;
  (actor.exclusiveResourceFailures??={})[resourceId]=success?0:failures+1;
  io.emit(b,{type:'resource_bonus_roll',sourceId:actor.id,resource:resourceId,chance,success});
  if(success){announce(b,actor,p,io);io.restore(b,actor,resourceId,p.amount);}
 }
}

// Called at fresh actor creation only; carried actors already own their pool.
export function initializeExclusiveResources(b,actor,io){
 for(const p of specialPassives(actor,'starting_basic_resource_chance'))if(alive(actor))io.restore(b,actor,p.resourceId,p.initial);
}
// Called once after an actual basic cast, after its native resource grant.
export function exclusiveBasicResourceChance(b,actor,readBase,io){
 for(const p of specialPassives(actor,'starting_basic_resource_chance')){
  if(!alive(actor)||(actor.resourceValues[p.resourceId]??0)>=actor.resources[p.resourceId].max)continue;
  const chance=Math.min(p.cap,Math.max(0,readBase(p.stat))/p.atStat*p.cap),success=b.random()<chance;
  io.emit(b,{type:'resource_bonus_roll',sourceId:actor.id,resource:p.resourceId,chance,success});
  if(success){announce(b,actor,p,io);io.restore(b,actor,p.resourceId,p.amount);}
 }
}
