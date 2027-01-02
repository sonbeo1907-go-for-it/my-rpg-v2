import {isAlive} from './actor-life.js';
import {damageFlags} from './damage-kind.js';

export const isNorthFoam = actor => actor.northKe8Role==='foam_orb';
export const blocksFoamDamage = (actor,effect) => isNorthFoam(actor) && !damageFlags(effect).effectDamage;

export function northKe8PhaseChanged(battle,actor,io) {
  if(actor.northKe8Role!=='ground_drake') return;
  io.spawn(battle,actor,{enemyId:'north8_sky_drake',count:1,maxAdds:1,addTag:'north8_mate'});
}

export function northKe8BossJob(battle,actor) {
  if(actor.northKe8Role!=='flynn' || !actor.northKe8Returned) return null;
  const active=battle.moonlight?.[actor.team]?.active;
  if(active?.id==='thunder_wrath' && battle.round<=active.expiresAfterRound &&
    !(actor.cooldowns['north8.flynn_verdict']>0)) return 'north8.flynn_verdict';
  return null;
}

export function settleNorthKe8Return(battle,io) {
  for(const actor of battle.actors){
    if(actor.northKe8Role!=='flynn'||actor.hp!==0||actor.northKe8Returned)continue;
    actor.northKe8Returned=true;
    actor.hp=actor.stats.maxHp;
    io.status(battle,actor,'north8_lantern_resolve',undefined,actor.id,{bypassBuffRejection:true});
    io.write(battle,'Flynn dựng kích đứng dậy. Ngọn đèn vẫn chưa tắt.');
    io.emit(battle,{type:'revive',sourceId:actor.id,targetId:actor.id,amount:actor.hp});
    io.activate(battle,actor.team,'thunder_wrath');
  }
}

export function northKe8Notices(battle) {
  return battle.actors.filter(actor=>isAlive(actor)&&
    (isNorthFoam(actor)||actor.northKe8Role==='flynn'||actor.northKe8Role==='ground_drake'&&actor.bossState.phase===1))
    .map(actor=>({id:actor.id,name:actor.name,lines:[isNorthFoam(actor)
      ?'Chỉ nhận sát thương hiệu ứng · Lao tới từ vòng '+actor.northFoamReadyRound
      :actor.northKe8Role==='ground_drake'?'Hỏa Dực nhập trận khi chạm 70% HP'
      :actor.northKe8Returned?'Đèn Chưa Tắt · DEF và RES +50%'
      :'Khi gục lần đầu, hồi đầy HP và gọi Lôi Sấm Thịnh Nộ']}));
}
