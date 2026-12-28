// The paired heels measure common rounds, never actions or bonus turns.
const findBoss=b=>b.actors.find(a=>a.boss?.heatLock);
const lookup=(b,id)=>b.actors.find(a=>a.id===id);
const pips=h=>Math.max(0,8-Math.floor(h.damage/1000));

export function clearHeat(b,owner){
  if(!owner?.heat)return;
  const lock=lookup(b,owner.heat.lock);
  if(lock)lock.hp=0;
  delete owner.heat;
}

export function heatStart(b,io){
  const owner=findBoss(b);
  if(!owner||owner.hp<=0||owner.heat)return;
  const team=b.actors.filter(a=>a.team==='party'&&a.hp>0);
  if(!team.length)return;
  const phase=owner.bossState.phase;
  const index=(owner.markIndex??0)%team.length;
  owner.markIndex=index+1;
  const first=team[index],last=phase===2?team[index+1]??team[index-1]??first:first;
  const h=owner.heat={phase,end:b.round+1,first:first.id,last:last.id,damage:0,charged:false,guarded:false};
  if(phase===2){
    io.spawn(b,owner,{enemyId:owner.boss.heatLock,count:1,maxAdds:1,removeOnDefeat:true});
    h.lock=b.actors.find(a=>a.summonedBy===owner.id&&a.heatRelay&&a.hp>0)?.id;
  }
  if(b.round===1)io.write(b,'Blair · Nhớ sáp của bà Mara chứ? Tì gót phải xuống sàn. Phòng Thủ sẽ dẫn nhiệt đi!');
  io.write(b,heatNotices(b)[0].lines.join(' '));
}

export function heatDefend(b,actor){
  const h=findBoss(b)?.heat;
  if(h&&h.phase<3&&h.last===actor.id)h.guarded=true;
}

export function heatDamage(b,target,lost){
  if(target.heat?.phase===3)target.heat.damage+=lost;
  if(target.hp>0)return;
  const owner=findBoss(b),h=owner?.heat;
  if(!h)return;
  if(target===owner)clearHeat(b,owner);
  else if(h.lock===target.id)h.broken=true;
  else if(h.last===target.id)h.fallen=true;
}

export function heatAuto(b,actor){
  const h=findBoss(b)?.heat;
  if(!h||h.phase===3||h.fallen||h.broken||h.guarded)return;
  if(actor.id===h.last&&h.end===b.round)return {actorId:actor.id,abilityId:'$defend',targetId:actor.id};
}

export function heatEnd(b,io,release){
  const owner=findBoss(b),h=owner?.heat;
  if(!h||b.round<h.end)return false;
  clearHeat(b,owner);
  const target=lookup(b,h.last);
  if(h.phase!==3&&(h.guarded||h.broken)){
    owner.exposedRound=b.round+1;
    io.write(b,'Nhiệt thoát xuống sàn. Giáp nhận thêm 20% sát thương vòng tới.');
  }else if(h.phase===3&&pips(h)){
    release(b,owner,b.actors.filter(a=>a.team==='party'&&a.hp>0),.6*pips(h)/8,'cinder.cinders');
  }else if(h.phase!==3&&h.charged&&!h.fallen&&target?.hp>0){
    release(b,owner,[target],.45,'cinder.heat');
  }else io.write(b,'Đôi gót đã nguội.');
  return true;
}

export function heatNotices(b){
  const owner=findBoss(b),h=owner?.heat;
  if(!h)return [];
  const area=h.phase===3;
  const name=id=>lookup(b,id)?.name;
  const route=h.phase===2?name(h.first)+' → '+name(h.last):name(h.last);
  const lines=[area?'Còn '+pips(h)+'/8 vạch · Mỗi 1.000 sát thương dập một vạch.':'Gót phải · '+route+' · '+(h.charged?'Đã tích nhiệt':'Chưa tích nhiệt')];
  const stopped=area?!pips(h):h.guarded||h.broken||h.fallen;
  lines.push(stopped?'Đã chặn xả nhiệt.':'Xả cuối vòng '+h.end+' · '+(area?'Toàn đội mất '+(7.5*pips(h))+'% HP tối đa.':name(h.last)+' dùng Phòng Thủ'+(h.phase===2?' hoặc phá Khóa dẫn nhiệt':'')+'.'));
  if(owner.exposedRound===b.round)lines.push('Giáp hở · Sát thương nhận +20% đến cuối vòng.');
  return [{id:owner.id,name:owner.boss.phases[h.phase-1].name,lines,...(area?{meter:{hp:Math.max(0,8000-h.damage),maxHp:8000,label:'Nhiệt'}}:{})}];
}
