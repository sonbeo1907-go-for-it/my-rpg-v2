import { seededRandom } from './random.js';
import { studyBonus } from './mirage-studies.js';

const hazards = {
  60:{ interval:4, fog:3, fatigue:0, turns:2, offense:1, defense:1, blood:18, mana:25, description:'Sương che 3 phòng mỗi tầng. Quái nhận một buff và một debuff ngẫu nhiên. Đội chịu một debuff trong 2 lượt.' },
  75:{ interval:3, fog:5, fatigue:6, turns:3, offense:1.05, defense:1.08, blood:24, mana:32, description:'Sương che 5 phòng mỗi tầng. Tinh anh và trùm có 2 buff. Mỗi phe nhận một debuff ngẫu nhiên. Buff và bất lợi của đội kéo dài 3 lượt.' },
  90:{ interval:2, fog:6, fatigue:10, turns:4, offense:1.10, defense:1.15, blood:30, mana:40, description:'Sương che 6 phòng mỗi tầng. Mọi quái có 2 buff. Mỗi phe nhận một debuff ngẫu nhiên. Buff và bất lợi của đội kéo dài 4 lượt.' },
};
export const mirageHazard = level=>hazards[level];
export const DANGERS = {
  ravine:'Vực thủy tinh',
  blizzard:'Bão tinh thể',
  tollgate:'Kẻ thu phí vô diện',
  oath:'Giao ước máu',
};

// Use independent deterministic streams. Neither scouting nor reloading changes an encounter.
function floorRandom(run,index,salt){
  return seededRandom((run.seed ^ Math.imul(index+1,0x9e3779b1) ^ Math.imul(salt,0x85ebca6b))>>>0);
}
function take(pool,rand){
  return pool.splice(Math.floor(rand()*pool.length),1)[0];
}
export function dangerStories(run,index) {
  const rand=floorRandom(run,index,99);
  const pool=Object.keys(DANGERS);
  return [take(pool,rand),take(pool,rand)];
}
export function foggedRooms(run,index){
  const count=(mirageHazard(run.level)?.fog??0)-studyBonus(run,'scout');
  const rand=floorRandom(run,index,77);
  const pool=['1:0','1:1','2:0','2:1','2:2','3:0','3:1'];
  return new Set(Array.from({length:Math.max(0,count)},()=>take(pool,rand)));
}
export function roomConditions(run,index,col,lane,kind){
  const hazard=mirageHazard(run.level);
  if(!hazard)return null;
  const rand=floorRandom(run,index,10*col+lane);
  const buffs=['calibrated','tonic','formation','benard_gale'];
  const weaknesses=['eroded','fractured','starless','alice_chains','shaken'];
  const curses=['alice_withering','alice_chains','starless','eroded','fractured'];
  const count=run.level===90||(run.level===75&&kind!=='fight')?2:1;
  const protectedTeam=kind==='boss' && index<studyBonus(run,'purify');
  return {
    buffs:Array.from({length:count},()=>take(buffs,rand)),
    weakness:take(weaknesses,rand), curse:protectedTeam?null:take(curses,rand),
    interval:hazard.interval, turns:hazard.turns, weaknessTurns:2+Number(index<studyBonus(run,'fracture')),
  };
}
export function conditionText(content,conditions) {
  if(!conditions)return '';
  const name=id=>content.statuses[id].name;
  const {buffs,weakness,turns,weaknessTurns,curse}=conditions;
  return 'Quái được '+buffs.map(name).join(', ')+' ('+turns+' lượt), chịu '+name(weakness)+' ('+weaknessTurns+' lượt). '+
    (curse?'Đội chịu '+name(curse)+' ('+turns+' lượt).':'Nến thanh tẩy bảo vệ đội.');
}


// Reuse the room's original draw on every pulse, including after restoring a checkpoint.
export function mirageEffects(conditions){
  if(!conditions)return null;
  return {
    enemy:[...conditions.buffs.map(status=>({status,duration:conditions.turns})),
      {status:conditions.weakness,duration:conditions.weaknessTurns}],
    party:conditions.curse?[{status:conditions.curse,duration:conditions.turns}]:[],
  };
}

export function applyRoomEffects(battle,effects,applyStatus,living){
  if(!effects)return;
  for(const actor of battle.actors.filter(living)){
    for(const {status,duration} of effects[actor.team]){
      const current=actor.statuses.find(s=>s.id===status);
      if(current && (current.remaining===null || current.remaining>=duration))continue;
      applyStatus(battle,actor,status,duration,actor.id,{silent:true});
    }
  }
}

export function refreshMirageRoom(battle,applyStatus,living,write){
  const info=battle.mirage;
  if(info && battle.encounterId==='mirage_throne'){
    const boss=battle.actors.find(a=>a.definitionId==='mirror_sovereign'&&living(a));
    const stacks=Math.min(5,Math.floor(battle.round/4));
    if(boss && stacks>(info.mirrorStacks??0)){
      info.mirrorStacks=stacks;
      // Encounter power survives dispels and is saved with the actor.
      boss.encounterModifiers={...boss.encounterModifiers,attack:stacks/5,magic:stacks/5};
      write(battle,'Kính Chủ Vô Diện · Gương Dội Sáng '+stacks+'/5 · ATK và MAG +'+stacks*20+'% (không thể xóa).');
    }
  }
  if(!info?.conditions || battle.round<=1)return;
  const {interval}=info.conditions;
  if((battle.round-1)%interval!==0)return;
  applyRoomEffects(battle,mirageEffects(info.conditions),applyStatus,living);
  write(battle,'Ảo Ảnh lặp lại hiệu ứng phòng ở vòng '+battle.round+'.');
}

export function mirageForecast(info,round){
  const interval=info.conditions?.interval;
  const stacks=info.mirrorStacks??0;
  const power=info.sovereign?'Gương Dội Sáng '+stacks+'/5 · ATK/MAG +'+stacks*20+'% · Không thể xóa'+(stacks<5?' · Tầng tiếp ở vòng '+4*(stacks+1):''):'';
  const forecast=[power,info.forecast].filter(Boolean).join(' · ');
  if(!interval)return forecast;
  const next=1+interval*(1+Math.floor((round-1)/interval));
  return forecast+' · Làm mới ở vòng '+next;
}

export function dangerChoices(run,story) {
  const rule=mirageHazard(run.level);
  const fraction=1-studyBonus(run,'ward')/100;
  const hp=Math.round(rule.blood*fraction), mp=Math.round(rule.mana*fraction);
  const cross={id:'cross',title:'Băng qua mảnh kính',hpCost:hp,text:'Mỗi người mất '+hp+'% HP tối đa, còn ít nhất 1 HP. Nhận một di vật.'};
  const drain={id:'drain',title:'Dùng ma lực mở đường',mpCost:mp,text:'Mất '+mp+'% MP tối đa mỗi người. Nhận 35 Mảnh Gương.'};
  const pay={id:'pay',title:'Mua lối đi an toàn',text:'Bảo toàn HP và MP.',price:rule.blood+10};
  const burn={id:'burn',title:'Đốt đuốc máu',hpCost:Math.ceil(hp/2),mpCost:Math.ceil(mp/2),
    text:'Mỗi người mất '+Math.ceil(hp/2)+'% HP và '+Math.ceil(mp/2)+'% MP tối đa. HP còn ít nhất 1. Nhận một di vật.'};
  return {ravine:[cross,drain],blizzard:[burn,pay],tollgate:[drain,pay],oath:[cross,burn,pay]}[story];
}
