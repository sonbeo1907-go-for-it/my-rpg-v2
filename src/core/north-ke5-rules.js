import {isAlive} from './actor-life.js';

export const northKe5Hunts = Array.from({length:5},(_,i)=>'north_hunt_'+(6+i).toString().padStart(2,'0'));
export const blastStatusId = 'north5_blast_charge';

const wingSkills = ['north5.wing_sweep','north5.wing_shot'];
const wingEnraged = (battle,actor) => actor.northKe5==='wing' && actor.northKe5EnragedRound<=battle.round;
const wingEnrageOpening = (battle,actor) => actor.northKe5==='wing' && actor.northKe5EnragedRound===battle.round;
const wingMechanicBroken = actor => actor.hp<actor.stats.maxHp*.4;
const thickets = (battle,owner) => battle.actors.filter(plant=>plant.summonedBy===owner.id && plant.northKe5==='thicket' && isAlive(plant));
const announce = (battle,actor,kind,label,io) => {
  io.write(battle,label);
  io.emit(battle,{type:'boss_mechanic',sourceId:actor.id,kind,label});
};

export function initializeNorthKe5(battle) {
  for (const actor of battle.actors)
    if (actor.northKe5==='stalker') actor.northKe5State={nextHideRound:battle.round+3};
}

function hide(battle,actor,io) {
  if (actor.northKe5State.hidden) return;
  const readyRound = battle.round+2;
  actor.northKe5State.hidden={readyRound};
  io.spawn(battle,actor,{enemyId:'north5_thicket',count:5,maxAdds:5,addTag:'north5_thicket',removeOnDefeat:true});
  announce(battle,actor,'warning','Hắc Miêu nấp sau năm bụi gai. Phá hết trước lượt của nó ở vòng '+readyRound+'.',io);
}

function reveal(battle,actor,interrupted,io) {
  delete actor.northKe5State.hidden;
  actor.northKe5State.nextHideRound=battle.round+4;
  if (interrupted) announce(battle,actor,'interrupted','Bụi gai đã tan. Hắc Miêu buộc phải lộ diện.',io);
}

export function northKe5RoundStart(battle,io) {
  for (const actor of battle.actors) {
    const state=actor.northKe5State;
    if (!state || !isAlive(actor)) continue;
    if (actor.northKe5==='paladinos' && state.enragedRound===battle.round) {
      delete state.hpFloor;
      announce(battle,actor,'stance','Paladinos nổi Cuồng Nộ. Cánh chưa bị phá đánh hai lần mỗi vòng đến hết trận.',io);
      for (const wing of battle.actors.filter(member=>member.northKe5==='wing' && member.team===actor.team))
        for (const id of wingSkills) wing.cooldowns[id]=Math.max(0,(wing.cooldowns[id]??0)-1);
    }
    if (actor.northKe5==='stalker' && state.nextHideRound<=battle.round) hide(battle,actor,io);
  }
}

export function northKe5PhaseChanged(battle,actor,io) {
  if (actor.northKe5==='stalker') hide(battle,actor,io);
  if (actor.northKe5!=='paladinos') return;
  const enragedRound=battle.round+1;
  actor.northKe5State={enragedRound,hpFloor:actor.hp};
  for (const wing of battle.actors.filter(member=>member.northKe5==='wing' && member.team===actor.team))
    wing.northKe5EnragedRound=enragedRound;
  announce(battle,actor,'warning','Paladinos dựng cánh. Cuồng Nộ sẽ bắt đầu ở vòng '+enragedRound+'.',io);
}

export const northKe5Heightened = (battle,actor) => actor.northKe5==='paladinos' && actor.northKe5State?.enragedRound<=battle.round;
export const northKe5Targetable = actor => !actor.northKe5State?.hidden;
export const northKe5HealthFloor = actor => actor.northKe5==='wing'?1:actor.northKe5State?.hpFloor??0;
export const northKe5CriticalMultiplier = target => target.northKe5==='wing'?1.25:1;
export const northKe5WingDamage = actor => actor.northKe5==='wing' && actor.hp<actor.stats.maxHp*.7 ? .8 : 1;
export const northKe5MpMultiplier = (battle,actor) => battle && actor && wingEnrageOpening(battle,actor) ? .5 : 1;
export const northKe5CooldownReduction = (battle,actor,id) => wingEnrageOpening(battle,actor) && wingSkills.includes(id)?1:0;
export const northKe5ShieldedRoar = (skillId,target) => skillId==='north5.stun_roar' && target.shield>0;

export function northKe5BossJobs(battle,actor,available) {
  if (battle.phase!=='main') return null;
  const hidden=actor.northKe5State?.hidden;
  if (hidden) return [{abilityId:hidden.readyRound<=battle.round?'north5.ambush':'$wait'}];
  if (!wingEnraged(battle,actor)) return null;
  const count=wingMechanicBroken(actor)?1:2;
  return [...wingSkills.filter(available),'north5.wing_strike','north5.wing_strike']
    .slice(0,count).map(abilityId=>({abilityId}));
}

export function northKe5Cast(battle,actor,skill,io) {
  if (skill.id!=='north5.ambush' || !actor.northKe5State?.hidden) return;
  for (const plant of thickets(battle,actor)) plant.hp=0;
  reveal(battle,actor,false,io);
}

export function northKe5Defeat(battle,actor,io) {
  if (actor.statuses.some(status=>status.id===blastStatusId)) actor.statuses=actor.statuses.filter(status=>status.id!==blastStatusId);
  if (actor.northKe5!=='thicket') return;
  const owner=battle.actors.find(other=>other.id===actor.summonedBy);
  if (owner?.northKe5State?.hidden && !thickets(battle,owner).length) reveal(battle,owner,true,io);
}

export function northKe5AfterHit(battle,source,target,skillId,shieldedRoar,io) {
  if (skillId==='north5.stun_roar' && !shieldedRoar)
    io.status(battle,target,'north5_roar_stun',1,source.id);
  if (source.northKe5!=='blastbeast' || skillId==='north5.blast_detonation') return;
  const previous=target.statuses.find(status=>status.id===blastStatusId);
  const charge=io.status(battle,target,blastStatusId,undefined,source.id);
  if (!charge) return;
  charge.blastRound=previous
    ? Math.max(battle.round,previous.blastRound-(previous.stacks>=3?1:0))
    : battle.round+2;
  io.write(battle,target.name+' mang '+charge.stacks+'/3 Bộc Phá, nổ cuối vòng '+charge.blastRound+'.');
}

export function northKe5Defend(battle,actor,io) {
  const charge=actor.statuses.find(status=>status.id===blastStatusId);
  if (!charge) return;
  if (charge.stacks>1) {
    charge.stacks--;
    io.write(battle,actor.name+' gỡ một tầng Bộc Phá bằng Phòng Thủ.');
  } else {
    charge.blastRound++;
    io.write(battle,actor.name+' hoãn Bộc Phá đến cuối vòng '+charge.blastRound+'.');
  }
}

export function northKe5RoundEnd(battle,io) {
  let detonated=false;
  for (const target of battle.actors) {
    const charge=target.statuses.find(status=>status.id===blastStatusId);
    if (!charge || charge.blastRound>battle.round) continue;
    target.statuses=target.statuses.filter(status=>status!==charge);
    const source=battle.actors.find(actor=>actor.id===charge.sourceId);
    if (!isAlive(target) || !isAlive(source)) continue;
    announce(battle,source,'detonate','Bộc Phá trên '+target.name+' phát nổ.',io);
    io.detonate(battle,source,target);
    detonated=true;
  }
  return detonated;
}

export function northKe5Notices(battle, content) {
  return battle.actors.flatMap(actor=>{
    if (!isAlive(actor)) return [];
    const state=actor.northKe5State, lines=[];
    if (northKe5Heightened(battle,actor)) lines.push('Cuồng Nộ đến hết trận · Cánh chưa bị phá đánh hai lần mỗi vòng');
    else if (state?.enragedRound>battle.round) lines.push('Cuồng Nộ vào vòng '+state.enragedRound);
    if (state?.hidden) lines.push('Còn '+thickets(battle,actor).length+'/5 bụi · Vồ ở vòng '+state.hidden.readyRound);
    if (actor.northKe5==='ravager') for (const move of actor.bossState.pendingMoves)
      lines.push(content.abilities[move.abilityId].name+' · Thi triển vòng '+move.readyRound);
    if (actor.northKe5==='wing' && actor.hp<actor.stats.maxHp*.7)
      lines.push('Còn 80% sức đánh'+(wingMechanicBroken(actor)?' · Cánh đã bị phá, chỉ đánh một lần mỗi vòng':''));
    return lines.length?[{id:actor.id,name:actor.name,lines}]:[];
  });
}

export function validateNorthKe5(actor,content,fail) {
  if (actor.northKe5===undefined) return;
  const counts={paladinos:2,wing:1,stalker:3,ravager:1,blastbeast:1};
  const valid=actor.northKe5==='thicket'
    ? !actor.boss && actor.abilities?.length===0
    : Object.hasOwn(counts,actor.northKe5) && actor.boss?.phases.length===counts[actor.northKe5];
  if (content.enemies[actor.id]!==actor || !valid) fail(actor.id+': invalid KE5 enemy mechanic');
}

export function northKe5FormationAllowed(encounter,enemies) {
  const body=enemies.find(enemy=>enemy.northKe5==='paladinos');
  return Boolean(body && encounter.category==='north_key' && encounter.victoryEnemyId===body.id &&
    enemies.length===3 && new Set(enemies.map(enemy=>enemy.id)).size===3 &&
    enemies.filter(enemy=>enemy.northKe5==='wing').length===2);
}
