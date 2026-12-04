import {activeStatuses} from './status-state.js';
// HP zero is a living combat state only for authored Agony enemies.
export function isInAgony(actor){return actor?.group==='agony'&&Boolean(actor.agony)&&actor.agonyState?.active===true&&actor.hp===0&&actor.stats.maxHp>0;}
export function isAlive(actor){return Boolean(actor&&(actor.hp>0||isInAgony(actor)));}
export function routesToMaxHp(actor,elements=[]){const list=Array.isArray(elements)?elements:[elements];return isInAgony(actor)||actor?.group==='agony'&&Boolean(actor.agony)&&list.includes('moon');}
export function agonyReduction(actor){return isInAgony(actor)?actor.agony.damageReduction:0;}
function applyLowHpImmortality(battle,target,hpAfter,io){
 const p=target.passive;
 if(p?.type!=='low_hp_immortality'||target.battleProcs?.lowHpImmortality||!Number.isFinite(p.threshold)||target.hp<=0)return;
 const definition=battle.content.statuses[p.immortalityStatus];
 if(!definition?.preventDeath)return;
 if(activeStatuses(target).some(status=>battle.content.statuses[status.id]?.preventDeath))return;
 if(hpAfter>target.stats.maxHp*p.threshold)return;
 target.battleProcs={...(target.battleProcs??{}),lowHpImmortality:true};
 target.statuses.push({id:p.immortalityStatus,remaining:1,sourceId:target.id,stacks:1,expiresAfterRound:battle.round});
 io?.write?.(battle,target.name+': '+p.name+' — Bất Tử đến hết vòng.');
 io?.emit?.(battle,{type:'status',sourceId:target.id,targetId:target.id,statusId:p.immortalityStatus,beneficial:true});
}
export function maybeGrantLowHpImmortality(battle,target,hpAfter,io){applyLowHpImmortality(battle,target,hpAfter,io);}
export function applyLifeDamage(battle,target,amount,{element,elements=[],healthFloor=0}={},io){
 const result={hpLost:0,maxHpLost:0,entered:false};if(!isAlive(target)||!Number.isFinite(amount)||amount<=0)return result;
 amount=Math.max(0,Math.floor(amount));
 if(battle.training&&target.trainingDummy&&target.trainingInfiniteHp){result.hpLost=amount;return result;}
 if(target.agony?.returnMaxHpGrowth!==undefined)target.agonyState??={initialMaxHp:target.stats.maxHp};
 if(routesToMaxHp(target,[element,...elements])){
  if(target.northMechanic==='geogre'&&[element,...elements].includes('moon'))amount=Math.max(1,Math.floor(amount*.5));
  result.maxHpLost=Math.min(target.stats.maxHp,amount);target.stats.maxHp-=result.maxHpLost;
  if(target.baseStats?.maxHp!==undefined)target.baseStats.maxHp=target.stats.maxHp;
  target.hp=Math.min(target.hp,target.stats.maxHp);
  if(target.stats.maxHp===0){target.hp=0;if(target.agonyState)target.agonyState.active=false;}
  return result;
 }
 applyLowHpImmortality(battle,target,Math.max(healthFloor,target.hp-Math.min(target.hp,amount)),io);
 if(activeStatuses(target).some(s=>battle.content.statuses[s.id]?.preventDeath))healthFloor=Math.max(healthFloor,1);
 result.hpLost=Math.min(Math.max(0,target.hp-healthFloor),amount);target.hp-=result.hpLost;
 if(target.hp===0&&target.stats.maxHp>0&&target.group==='agony'&&target.agony){
  const previous = target.agonyState;
  target.agonyState = {
    active: true,
    expiresAfterRound: battle.round + target.agony.roundsAfterTrigger,
    initialMaxHp: previous?.initialMaxHp ?? target.stats.maxHp,
    entryMaxHp: target.stats.maxHp,
    cycles: (previous?.cycles ?? 0) + 1,
  };
  // Losing an old shield is a state change, never a shield-break proc.
  target.shield=0;target.shieldSourceId=null;delete target.shieldExpiresAfterRound;
  result.entered=true;io?.write(battle,target.name+' hóa Oán Hận đến hết vòng '+target.agonyState.expiresAfterRound+'.');
  io?.emit(battle,{type:'agony_enter',sourceId:target.id,targetId:target.id,label:'Oán Hận · còn đứng vững ở 0 HP'});
 }
 return result;
}
export function expireAgony(battle,io){
 for(const actor of battle.actors){if(!isInAgony(actor)||battle.round<actor.agonyState.expiresAfterRound)continue;
  actor.agonyState.active = false;
  const growth = actor.agony.returnMaxHpGrowth;
  if (growth !== undefined) {
    const cap = Math.floor(actor.agonyState.initialMaxHp * actor.agony.maxHpCapRatio);
    const maxHpGain = Math.floor(actor.agonyState.entryMaxHp * growth);
    actor.stats.maxHp = Math.min(cap, actor.stats.maxHp + maxHpGain);
    if (actor.baseStats?.maxHp !== undefined) actor.baseStats.maxHp = actor.stats.maxHp;
  }
  actor.hp = actor.stats.maxHp;
  io.write(battle,actor.name+' trở lại từ Oán Hận: '+actor.hp+' / '+actor.stats.maxHp+' HP.');
  io.emit(battle,{type:'agony_return',sourceId:actor.id,targetId:actor.id,label:'Oán Hận kết thúc · trở lại với '+actor.hp+' HP',amount:actor.hp});
 }
}
