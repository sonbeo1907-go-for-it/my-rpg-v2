import {isAlive} from './actor-life.js';

const guardPerAdd = 49;
const maxAdds = 2;
const addTag = 'north7_shoal';

function guardingAdds(battle, boss) {
  return Math.min(maxAdds,battle.actors.filter(actor=>
    actor.summonedBy===boss.id && actor.addTag===addTag && isAlive(actor)).length);
}

export function northKe7Incoming(battle,target) {
  return target.northKe7Brood ? (100-guardPerAdd*guardingAdds(battle,target))/100 : 1;
}

export function northKe7PhaseChanged(battle,boss,io) {
  if(!boss.northKe7Brood) return;
  io.spawn(battle,boss,{enemyId:'north7_shoal_add',count:maxAdds,maxAdds,addTag,removeOnDefeat:true});
  const count=guardingAdds(battle,boss);
  const label='Hộ Bầy · '+count+'/'+maxAdds+' đệ · Giảm '+(guardPerAdd*count)+'% sát thương nhận vào';
  io.write(battle,boss.name+': '+label);
  io.emit(battle,{type:'boss_mechanic',sourceId:boss.id,kind:'warning',label});
}

export function northKe7Notices(battle) {
  return battle.actors.filter(actor=>actor.northKe7Brood && isAlive(actor)).map(actor=>{
    const count=guardingAdds(battle,actor);
    const next=actor.boss.phases[actor.bossState.phase];
    return {id:actor.id,name:actor.name,lines:[
      'Hộ Bầy '+count+'/'+maxAdds+' · Giảm '+(guardPerAdd*count)+'% sát thương nhận vào',
      next?'Gọi đệ khi chạm '+Math.round(next.atHpRatio*100)+'% HP':'Đã qua mốc gọi đệ cuối',
    ]};
  });
}
