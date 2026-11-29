import {isAlive} from './actor-life.js';
import {damageElements} from './elements.js';
import {damageFlags} from './damage-kind.js';
import {anyMoonlight,moonlightAccess} from './lunar-support.js';
import {battleStat} from './stat-values.js';
import {activeStatuses} from './status-state.js';

export const IMPRISONED_BOOK_NAME='Đối Đầu Thần Bị Giam Cầm';
export const isImprisoned=b=>b?.trial?.definition?.family==='imprisoned_god';
export function godRule(b,key,fallback){
 if(!isImprisoned(b))return fallback;
 for(const c of b.trial.definition.conditions){const n=b.trial.selection.conditions[c.id];if(n&&Object.hasOwn(c.tiers[n-1],key))return c.tiers[n-1][key];}
 return fallback;
}
export const godPart=(b,part)=>isImprisoned(b)?b.actors.find(a=>a.team==='enemy'&&(a.definitionId??a.id)===b.trial.definition.parts[part]):null;
export function initializeGod(b){
 if(!isImprisoned(b))return;
 b.trial.god={stacks:0,cap:godRule(b,'gaugeCap',60),readyRound:null,moonHitRound:0,settledRound:0};
 for(const a of b.actors.filter(a=>a.team==='party'))a.trialSupport={heal:1-godRule(b,'healingPenalty',0),shield:1-godRule(b,'shieldPenalty',0),critChance:godRule(b,'critChancePenalty',0),critDamage:godRule(b,'critDamagePenalty',0)};
 syncGodStats(b);
}
export function godHandBonus(b){
 if(!isImprisoned(b))return 0;
 const fraction=['right','left'].reduce((sum,key)=>{const a=godPart(b,key);return sum+(a&&isAlive(a)?Math.max(0,Math.min(1,a.hp/a.stats.maxHp)):0);},0)/2;
 return fraction*godRule(b,'handOffense',1)*(anyMoonlight(b,'party')?.25:1);
}
export function syncGodStats(b){const body=godPart(b,'body');if(body)body.godModifiers={attack:godHandBonus(b),magic:godHandBonus(b)};}
export function godVictory(b){const body=godPart(b,'body');return Boolean(body&&!isAlive(body));}
export function godObserveHit(b,attacker,target,effect,amount){
 if(!isImprisoned(b)||amount<=0||attacker.team!=='party'||target?.team!=='enemy'||attacker.actorKind==='moonlight'||attacker.moonlightSource||!damageElements(effect).includes('moon')||!moonlightAccess(attacker,b.content).length)return;
 b.trial.god.moonHitRound=b.round;
}
// Called after all end-of-round reactions, before blessing expiration.
export function godRoundEnd(b,io){
 if(!isImprisoned(b)||b.outcome||godVictory(b)||!b.actors.some(a=>a.team==='party'&&isAlive(a)))return;
 const state=b.trial.god;if(state.settledRound===b.round)return;state.settledRound=b.round;
 for(const part of ['body','right','left']){const a=godPart(b,part);if(a&&isAlive(a)&&a.hp<a.stats.maxHp)io.heal(b,a,Math.ceil(a.stats.maxHp*godRule(b,part==='body'?'bodyRegen':'handRegen',part==='body'?.02:.1)),a.id,'Thần Thể Tái Sinh');}
 const gain=Math.max(0,2-(anyMoonlight(b,'party')?1:0)-(state.moonHitRound===b.round?1:0));
 state.stacks=Math.min(state.cap,state.stacks+gain);
 io.write(b,'Huyết Nguyệt: '+state.stacks+'/'+state.cap+' (+'+gain+').');
 io.emit?.(b,{type:'god_gauge',stacks:state.stacks,cap:state.cap,gain});
 if(state.stacks===state.cap&&state.readyRound===null){state.readyRound=b.round+2;io.warn(b,io,'warning','Huyết Nguyệt đã đầy','Phán Quyết Huyết Nguyệt sẽ giáng xuống ở lượt Thân trong vòng '+state.readyRound+'. Chuẩn bị phòng thủ trong vòng kế tiếp.');}
 syncGodStats(b);
}
export function godAvailability(b,actor,skill){
 if(!isImprisoned(b)||skill?.id!==b.trial.definition.ultimateAbility)return null;
 const s=b.trial.god;
 return actor===godPart(b,'body')&&s.stacks===s.cap&&s.readyRound!==null&&b.round>=s.readyRound?null:{ok:false,reason:'Huyết Nguyệt phải đầy và hoàn tất vòng chuẩn bị.'};
}
export function godActionStarted(b,actor,skill,io){
 if(!isImprisoned(b)||skill.id!==b.trial.definition.ultimateAbility)return;
 const s=b.trial.god;if(godAvailability(b,actor,skill))throw Error('Huyết Nguyệt chưa sẵn sàng.');
 const spent=s.stacks;s.stacks=0;s.readyRound=null;
 io.warn(b,io,'active','Phán Quyết Huyết Nguyệt','Thần thể tiêu toàn bộ '+spent+' tầng để tung đòn diện rộng.');
}
// Only Protomut's encounter-local skills are adapted; shared content stays immutable.
export function godAbility(b,actor,skill){
 if(!isImprisoned(b)||actor?.team!=='enemy'||!skill)return skill;
 syncGodStats(b);
 const d=b.trial.definition;let effects=skill.rankSource?.effects??skill.effects;
 if(skill.id===d.rightStrike){const echo=godRule(b,'rightEcho',0);effects=effects.map(e=>e.type==='damage'?{...e,penetration:godRule(b,'rightPenetration',0)}:e);if(echo)effects=[...effects,{...effects[0],multiplier:echo,to:godRule(b,'rightEchoArea',0)?'all_enemies':undefined}];}
 if(skill.id===d.leftShield)effects=effects.map(e=>e.type==='shield'?{...e,scalingStat:'maxHp',multiplier:godRule(b,'leftShieldRatio',.05)}:e);
 if(skill.id===d.rightSupport||skill.id===d.leftSupport){const coefficient=godRule(b,'supportRatio',.2),stat=skill.id===d.rightSupport?'attack':'magic',amount=Math.ceil(battleStat(b.content,actor,stat)*coefficient);effects=effects.map(e=>({...e,baseStatModifiers:stat==='attack'?{attack:amount}:{defense:amount,resistance:amount}}));}
 if(skill.id===d.ultimateAbility)effects=effects.map(e=>e.type==='damage'?{...e,penetration:godRule(b,'ultimatePenetration',0)}:e);
 return effects===skill.effects?skill:{...skill,effects};
}
export function godCover(b,target,effect){
 const left=godPart(b,'left');
 return left&&isAlive(left)&&left.team===target.team&&damageFlags(effect).normalDamage&&activeStatuses(left).some(s=>s.id===b.trial.definition.coverStatus)?left:target;
}
export function godCoverReduction(b,target,effect){return target===godPart(b,'left')&&damageFlags(effect).normalDamage&&activeStatuses(target).some(s=>s.id===b.trial.definition.coverStatus)?godRule(b,'leftGuard',0):0;}
export function godEnemyCommand(b,actor){
 if(!isImprisoned(b))return null;
 const d=b.trial.definition,ready=id=>(actor.cooldowns[id]??0)===0&&actor.mp>=(b.content.abilities[id]?.cost?.mp??0),firstEnemy=b.actors.find(a=>a.team!==actor.team&&isAlive(a));
 let abilityId,target=firstEnemy;
 if(actor===godPart(b,'body')){
  if(!godAvailability(b,actor,b.content.abilities[d.ultimateAbility]))abilityId=d.ultimateAbility;
  else {const hands=['right','left'].map(p=>godPart(b,p)).filter(a=>a&&isAlive(a));target=hands[(b.round-1)%Math.max(1,hands.length)];abilityId=target===godPart(b,'right')?d.rightSupport:d.leftSupport;if(!target)return {actorId:actor.id,abilityId:'$defend',targetId:actor.id};}
 }else if(actor===godPart(b,'left')){abilityId=ready(d.coverAbility)?d.coverAbility:ready(d.leftShield)?d.leftShield:'$defend';target=actor;}
 else abilityId=b.round%3===0&&ready(d.rightSweep)?d.rightSweep:d.rightStrike;
 return {actorId:actor.id,abilityId,targetId:target?.id};
}
export function godMechanicText(b){
 const s=b.trial.god;return 'Huyết Nguyệt '+s.stacks+'/'+s.cap+' · Sức mạnh từ hai tay: +'+Math.round(godHandBonus(b)*100)+'% ATK/MAG.'+(s.readyRound!==null?' Phán Quyết ở lượt Thân vòng '+s.readyRound+'.':' Hạ Thân để chiến thắng.');
}

export function validateGodTrial(content,d){
 const errors=[],bad=label=>errors.push(d.id+': '+label);
 if(d.family!=='imprisoned_god'||d.mechanic!=='imprisoned_god')bad('invalid imprisoned family');
 const parts=d.parts,encounter=content.encounters[d.encounterId];
 if(!parts||Object.keys(parts).length!==3||['right','body','left'].some(p=>!content.enemies[parts[p]])||new Set(Object.values(parts??{})).size!==3||['right','body','left'].some((p,i)=>encounter?.enemies?.[i]!==parts?.[p]))bad('invalid god anatomy');
 const ids=['ultimateAbility','rightStrike','rightSweep','coverAbility','leftShield','rightSupport','leftSupport'];
 for(const key of ids)if(!content.abilities[d[key]])bad('unknown god ability '+key);
 if(!content.statuses[d.coverStatus]||content.statuses[d.coverStatus].durationClock!=='round')bad('invalid god cover clock');
 for(const [part,keys]of [['body',['ultimateAbility','rightSupport','leftSupport']],['left',['coverAbility','leftShield']],['right',['rightStrike','rightSweep']]])for(const key of keys)if(!content.enemies[parts?.[part]]?.abilities?.includes(d[key]))bad('god part missing ability '+key);
 if(d.conditions?.filter(c=>c.group==='common').length!==9||d.conditions?.filter(c=>c.group==='specific').length!==9)bad('invalid god condition groups');
 for(const c of d.conditions??[])for(const t of c.tiers??[])if(t.gaugeCap!==undefined&&![30,40,50,60].includes(t.gaugeCap))bad('invalid full-gauge cap');
 return errors;
}
