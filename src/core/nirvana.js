import {isAlive} from './actor-life.js';
import {damageFlags} from './damage-kind.js';
import {battleMaxMp} from './stat-values.js';

export const nirvanaDisease='nirvana_disease';
export const nirvanaAftermath='nirvana_aftermath';
export const nirvanaRecovery='nirvana_recovery';

const stoppers=[.85,.70,.55,.40,.25];
const wingStrength=actor=>.4+.6*actor.hp/actor.stats.maxHp;
const alliesFacing=(battle,body)=>battle.actors.filter(actor=>actor.team!==body.team);
const liveBody=battle=>battle.actors.find(actor=>actor.nirvanaPart==='body'&&isAlive(actor));
function announce(battle,body,kind,label,io){
  io.write(battle,label);
  io.emit(battle,{type:'boss_mechanic',sourceId:body.id,kind,label});
}
function clearStatus(battle,body,statusId,io){
  for(const actor of alliesFacing(battle,body)) {
    if(!actor.statuses.some(status=>status.id===statusId))continue;
    actor.statuses=actor.statuses.filter(status=>status.id!==statusId);
    io.emit(battle,{type:'status_consumed',sourceId:body.id,targetId:actor.id,statusId,amount:1,remaining:0});
  }
}
export function initializeNirvana(battle){
  const body=liveBody(battle);
  if(body)body.nirvanaState={stopper:0,nextOutbreak:battle.round+5};
}
export function nirvanaHealthFloor(actor){
  if(actor.nirvanaPart==='left'||actor.nirvanaPart==='right')return 1;
  const state=actor.nirvanaState;
  if(!state)return 0;
  return state.heldFloor??Math.ceil(actor.stats.maxHp*(stoppers[state.stopper]??0));
}
function outbreak(battle,body,io){
  const state=body.nirvanaState,maxHp=Math.ceil(body.stats.maxHp*.08);
  state.bar={hp:maxHp,maxHp,expires:battle.round+2};
  state.nextOutbreak=battle.round+5;
  delete state.heldFloor;
  delete state.pending;
  for(const actor of alliesFacing(battle,body))
    io.status(battle,actor,nirvanaDisease,undefined,body.id);
  announce(battle,body,'warning','Dịch Bệnh lan ra. Đánh vào thân Nirvana để phá thanh trước hết vòng '+state.bar.expires+'.',io);
}
export function nirvanaRoundStart(battle,io){
  const body=liveBody(battle),state=body?.nirvanaState;
  if(!state||state.bar)return;
  if(state.pending||battle.round>=state.nextOutbreak)outbreak(battle,body,io);
}
function recover(battle,body,io){
  delete body.nirvanaState.bar;
  delete body.nirvanaState.aftermathUntil;
  clearStatus(battle,body,nirvanaDisease,io);
  clearStatus(battle,body,nirvanaAftermath,io);
  for(const actor of alliesFacing(battle,body).filter(isAlive)){
    io.heal(battle,actor,Math.ceil(actor.stats.maxHp*.30),body.id,'Vượt Qua Dịch Bệnh');
    io.restore(battle,actor,'mp',Math.ceil(battleMaxMp(battle.content,actor)*.30),body.id);
    io.status(battle,actor,nirvanaRecovery,3,actor.id,{baseStatModifiers:{attack:12,magic:12},bypassBuffRejection:true});
  }
  announce(battle,body,'interrupted','Dịch Bệnh tan. Cả đội hồi 30% HP và MP, nhận 12 ATK và MAG căn bản.',io);
}
export function nirvanaHit(battle,source,body,effect,power,io){
  const state=body.nirvanaState;
  if(!state||!isAlive(body)||!source||source.team===body.team||power<=0)return;
  const bar=state.bar;
  if(bar){
    const damage=Math.floor(power*(damageFlags(effect).effectDamage?1.25:1));
    bar.hp=Math.max(0,bar.hp-damage);
    if(!bar.hp)recover(battle,body,io);
  }
  const floor=nirvanaHealthFloor(body);
  if(state.heldFloor||!stoppers[state.stopper]||body.hp>floor)return;
  state.stopper++;
  if(bar){
    state.heldFloor=floor;
    state.pending=true;
    announce(battle,body,'warning','Nirvana chạm mốc HP. Đợt Dịch Bệnh tiếp theo chờ thanh hiện tại kết thúc.',io);
  }else outbreak(battle,body,io);
}
export function nirvanaRoundEnd(battle,io){
  const body=liveBody(battle),state=body?.nirvanaState;
  if(!state)return;
  if(state.aftermathUntil>=battle.round){
    for(const actor of alliesFacing(battle,body).filter(isAlive)){
      const loss=Math.min(actor.mp,Math.ceil(battleMaxMp(battle.content,actor)*.05));
      if(!loss)continue;
      io.restore(battle,actor,'mp',-loss,body.id);
      io.write(battle,actor.name+' mất '+loss+' MP do Dịch Bệnh Bùng Phát.');
    }
    if(battle.round===state.aftermathUntil){
      delete state.aftermathUntil;
      clearStatus(battle,body,nirvanaAftermath,io);
    }
  }
  if(state.bar?.expires!==battle.round)return;
  delete state.bar;
  clearStatus(battle,body,nirvanaDisease,io);
  state.aftermathUntil=battle.round+3;
  for(const actor of alliesFacing(battle,body))
    io.status(battle,actor,nirvanaAftermath,undefined,body.id);
  announce(battle,body,'warning','Dịch Bệnh bùng phát. Cả đội chịu thêm 50% sát thương từ Nirvana và mất MP cuối vòng trong 3 vòng.',io);
}
export function nirvanaDamageMultiplier(source,target){
  if(!source?.nirvanaPart||source.team===target.team)return 1;
  const strength=source.nirvanaPart==='body'?1:wingStrength(source);
  const amplification=target.statuses.some(status=>status.id===nirvanaAftermath)?1.50:
    target.statuses.some(status=>status.id===nirvanaDisease)?1.20:1;
  return strength*amplification;
}
export function nirvanaWingEffect(source,effect){
  if(source.nirvanaPart==='left'&&source.hp>=source.stats.maxHp*.4)
    return {...effect,onHitStatus:{status:'shield_fracture',duration:2}};
  if(source.nirvanaPart==='right'&&effect.mpDrainRatio)
    return {...effect,mpDrainRatio:effect.mpDrainRatio*wingStrength(source)};
  return effect;
}
export function nirvanaNotices(battle){
  if(battle.outcome)return [];
  return battle.actors.filter(actor=>actor.nirvanaPart&&isAlive(actor)).map(actor=>{
    const state=actor.nirvanaState,lines=[];
    let meter;
    if(state){
      if(state.bar){
        meter={...state.bar,label:'Thanh Dịch Bệnh của Nirvana'};
        lines.push('Dịch Bệnh · Phá thanh trước hết vòng '+state.bar.expires+' · Sát thương hiệu ứng bào thanh +25%.');
      }else lines.push('Đợt Dịch Bệnh tiếp theo từ vòng '+(state.pending?battle.round+1:state.nextOutbreak)+' hoặc khi chạm mốc HP.');
      if(state.aftermathUntil>=battle.round)lines.push('Dịch Bệnh Bùng Phát · Đến hết vòng '+state.aftermathUntil+'.');
      if(state.stopper<stoppers.length)lines.push('Mốc HP '+(state.stopper+1)+'/5 · '+Math.round(stoppers[state.stopper]*100)+'%');
    }else{
      lines.push('Còn '+Math.round(wingStrength(actor)*100)+'% sức đánh · '+(actor.nirvanaPart==='left'
        ? actor.hp>=actor.stats.maxHp*.4?'Gắn Rạn Khiên':'Rạn Khiên đã bị vô hiệu'
        : 'Rút '+(4*wingStrength(actor)).toFixed(1).replace('.',',')+'% MP tối đa của mỗi mục tiêu trúng đòn'));
    }
    return {id:actor.id,name:actor.name,lines,meter};
  });
}
