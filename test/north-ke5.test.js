import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {changePresetSlot,createGameSave,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {activeActor,createBattle,executeAction,executeEnemyTurn,forecastBattleAction,targetsFor} from '../src/core/battle.js';
import {claimBattleReward} from '../src/core/economy.js';
import {gearSlotCapacity} from '../src/core/gear-slots.js';
import {requiredEncounterPartyIds} from '../src/core/party.js';
import {northKe5Hunts,blastStatusId,northKe5Notices} from '../src/core/north-ke5-rules.js';

const content=await loadContent(), key='north_ke_05';
const afterKey=['north_hunt_11','north_hunt_12','north_hunt_13'];
function save(definitions=content){
 const campaign=createGameSave(definitions);
 campaign.claimedFirstClearRewards=['east_ke_08','north_ke_01','north_ke_02','north_ke_03','north_ke_04',...northKe5Hunts];
 campaign.unlockedCharacterIds.push('stella');
 campaign.party=['stella','iris','elaine','garrek'];
 campaign.partyPresets[0].slots=[...campaign.party];
 return campaign;
}
function fixture(id){
 const definitions=structuredClone(content), campaign=save(definitions);
 if(id!==key)campaign.claimedFirstClearRewards.push(key);
 const battle=createBattle(definitions,campaign,id,()=>.99);
 for(const member of battle.actors.filter(actor=>actor.team==='party')){
  member.hp=member.stats.maxHp=1000;
  member.stats.defense=0;
  member.stats.resistance=0;
 }
 return battle;
}
const monster=(b,kind)=>b.actors.find(a=>a.northKe5===kind);
const hero=b=>b.actors.find(a=>a.id==='stella');
const party=b=>b.actors.filter(a=>a.team==='party');
const plants=b=>b.actors.filter(a=>a.northKe5==='thicket');
const charge=actor=>actor.statuses.find(s=>s.id===blastStatusId);
function aim(b,actor){
 b.queue=[actor.id,...b.actors.filter(a=>a!==actor&&a.hp>0&&a.northKe5!=='thicket').map(a=>a.id)];
 b.cursor=0;
}
function advance(b,round){
 for(let i=0;b.round<round&&!b.outcome&&i<80;i++){
  const actor=activeActor(b);
  executeAction(b,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 }
 assert.equal(b.round,round);
}
function skillHit(b,power,element='plain',area=false,hits=1){
 const skill={id:'north5.test_hit',name:'Đòn thử',target:area?'all_enemies':'enemy',effects:[
  {type:'damage',damageType:'physical',element,gearPower:power,multiplier:1,unavoidable:true,hits}
 ]};
 b.content.abilities[skill.id]=skill;
 if(!hero(b).abilities.includes(skill.id))hero(b).abilities.push(skill.id);
 return skill;
}
function hit(b,target,power,element='plain',area=false,hits=1){
 const skill=skillHit(b,power,element,area,hits);
 aim(b,hero(b));
 executeAction(b,{actorId:hero(b).id,abilityId:skill.id,targetId:target?.id});
 return b.events.filter(e=>e.type==='damage'&&e.abilityId===skill.id);
}
function use(b,source,abilityId,target=source){
 aim(b,source);
 executeAction(b,{actorId:source.id,abilityId,targetId:target?.id});
 return b.events;
}

test('KE5 needs all five KE4 hunts and Stella once, grants one slot, and opens three independent Lv55 hunts',()=>{
 const campaign=save();
 for(const id of northKe5Hunts){
  const locked={...campaign,claimedFirstClearRewards:campaign.claimedFirstClearRewards.filter(clear=>clear!==id)};
  assert.throws(()=>createBattle(content,locked,key),/chưa mở khóa/);
 }
 for(const id of afterKey)assert.throws(()=>createBattle(content,campaign,id),/chưa mở khóa/);
 const withoutStella=changePresetSlot(campaign,0,null);
 assert.throws(()=>createBattle(content,withoutStella,key),/Stella/);
 const battle=createBattle(content,campaign,key);
 battle.outcome='victory';
 assert.throws(()=>claimBattleReward(campaign,battle,content,()=>{throw Error('disk');}),/disk/);
 assert.equal(gearSlotCapacity(campaign,content,'stella'),3);
 const cleared=claimBattleReward(campaign,battle,content);
 assert.equal(gearSlotCapacity(cleared,content,'stella'),4);
 const replaySave=changePresetSlot(decodeGameSave(encodeGameSave(cleared,content),content),0,null);
 assert.deepEqual(requiredEncounterPartyIds(content.encounters[key],replaySave),[]);
 const replay=createBattle(content,replaySave,key);
 replay.outcome='victory';
 assert.equal(gearSlotCapacity(claimBattleReward(replaySave,replay,content),content,'stella'),4);
 for(const id of afterKey)assert.equal(createBattle(content,replaySave,id).enemyLevel,55);
});

test('Paladinos has a one-time 80% stopper and unbroken wings act twice for the rest of the fight',()=>{
 const b=fixture(key), body=monster(b,'paladinos'), wings=b.actors.filter(a=>a.northKe5==='wing');
 assert.equal(body.hp,60000);
 assert.deepEqual(wings.map(a=>[a.level,a.hp,a.stats.defense,a.stats.resistance]),[[55,20000,300,325],[55,20000,300,325]]);
 hit(b,body,200000,'plain',false,2);
 assert.equal(body.hp,48000);
 assert.equal(body.northKe5State.enragedRound,2);
 hit(b,body,200000);
 assert.equal(body.hp,48000);
 const [left,right]=wings;
 const castWing=wing=>{
  aim(b,wing);
  executeEnemyTurn(b);
  return b.events.filter(e=>e.type==='ability_cast'&&e.sourceId===wing.id).map(e=>e.abilityId);
 };
 assert.equal(castWing(left).length,1);
 assert.equal(castWing(right).length,1);
 advance(b,2);
 assert.match(northKe5Notices(b,b.content).find(n=>n.id===body.id).lines[0],/đến hết trận/);
 const mp=left.mp;
 assert.deepEqual(castWing(left),['north5.wing_sweep','north5.wing_shot']);
 assert.equal(left.mp,mp-16);
 assert.equal(left.cooldowns['north5.wing_sweep'],2);
 assert.equal(left.cooldowns['north5.wing_shot'],0);
 assert.equal(castWing(right).length,2);
 advance(b,3);
 const beforeShot=left.mp;
 assert.deepEqual(castWing(left),['north5.wing_shot','north5.wing_strike']);
 assert.equal(left.mp,beforeShot-12);
 assert.equal(left.cooldowns['north5.wing_shot'],2);
 hit(b,right,999999,'plain',false,2);
 assert.equal(right.hp,1);
 assert.equal(castWing(right).length,1);
 assert.match(northKe5Notices(b,b.content).find(n=>n.id===right.id).lines[0],/Cánh đã bị phá/);
 advance(b,4);
 left.mp=0;
 assert.deepEqual(castWing(left),['north5.wing_strike','north5.wing_strike']);
 assert.equal(castWing(right).length,1);
 hit(b,body,999999);
 assert.equal(b.outcome,'victory');
 assert.ok(wings.every(a=>a.hp>0));
});

test('wing loses attack power below 70% and takes 25% additional damage from critical hits',()=>{
 const b=fixture(key), wing=monster(b,'wing'), actor=hero(b);
 const first=use(b,wing,'north5.wing_strike',actor).find(e=>e.type==='damage');
 wing.hp=13999;
 const weakened=use(b,wing,'north5.wing_strike',actor).find(e=>e.type==='damage');
 assert.equal(weakened.amount,Math.floor(first.amount*.8));
 wing.weaknesses=['plain'];
 const [normal]=hit(b,wing,800,'plain');
 b.random=()=>0;
 const [critical]=hit(b,wing,800,'plain');
 assert.equal(critical.criticalMultiplier,1.875);
 assert.equal(critical.amount,Math.floor(normal.amount*1.5*1.25));
});

test('stalker stops at both phase gates, spawns five targetable thickets and reveals on last break',()=>{
 const b=fixture(afterKey[0]), stalker=monster(b,'stalker');
 assert.equal(stalker.hp,35000);assert.equal(stalker.stats.speed,30);
 const skill=skillHit(b,100000);aim(b,hero(b));
 const forecast=forecastBattleAction(b,{actorId:hero(b).id,abilityId:skill.id,targetId:stalker.id});
 assert.equal(plants(forecast).length,5);
 assert.equal(plants(b).length,0);
 hit(b,stalker,100000);
 assert.equal(stalker.hp,24500);assert.equal(plants(b).length,5);
 assert.ok(plants(b).every(a=>!b.queue.includes(a.id)));
 assert.ok(!targetsFor(b,hero(b),skill).includes(stalker));
 hit(b,plants(b)[0],10000,'fire',true);
 assert.equal(plants(b).length,0);assert.ok(targetsFor(b,hero(b),skill).includes(stalker));
 hit(b,stalker,100000);
 assert.equal(stalker.hp,12250);assert.equal(plants(b).length,5);
});

test('unbroken thickets produce a damaging telegraphed pounce and are removed afterward',()=>{
 const b=fixture(afterKey[0]), stalker=monster(b,'stalker');
 advance(b,3);
 assert.equal(plants(b).length,5);
 const ready=stalker.northKe5State.hidden.readyRound;
 advance(b,ready-1);aim(b,stalker);executeEnemyTurn(b);
 assert.ok(!b.events.some(e=>e.abilityId==='north5.ambush'));
 advance(b,ready);aim(b,stalker);executeEnemyTurn(b);
 assert.equal(plants(b).length,0);
 const damage=b.events.filter(e=>e.type==='damage'&&e.abilityId==='north5.ambush');
 assert.equal(damage.length,4);assert.ok(damage.every(e=>e.amount>=90&&e.amount<250));
});

test('stunning roar doubles damage into pre-hit shield and never stuns that target; the other roar dispels one buff',()=>{
 const b=fixture(afterKey[1]), boss=monster(b,'ravager'), [shielded,unguarded]=party(b);
 assert.equal(boss.hp,44000);assert.equal(boss.stats.speed,25);
 shielded.shield=10;
 aim(b,boss);executeEnemyTurn(b);
 aim(b,boss);executeEnemyTurn(b);
 const prepared=boss.bossState.pendingMoves[0];
 assert.equal(prepared.abilityId,'north5.stun_roar');
 const {content: definitions, ...view}=b;
 assert.deepEqual(northKe5Notices(view,definitions).find(n=>n.id===boss.id).lines,[
  'Gầm Óc Dội · Thi triển vòng '+prepared.readyRound,
 ]);
 advance(b,prepared.readyRound);
 for(const member of party(b))member.statuses=[];
 aim(b,boss);executeEnemyTurn(b);
 const hits=b.events.filter(e=>e.abilityId==='north5.stun_roar'&&e.type==='damage');
 assert.equal(shielded.shield,0);
 const a=hits.find(e=>e.targetId===shielded.id), c=hits.find(e=>e.targetId===unguarded.id);
 assert.equal(a.amount+a.absorbed,2*c.amount);
 assert.ok(!shielded.statuses.some(s=>s.id==='north5_roar_stun'));
 assert.ok(unguarded.statuses.some(s=>s.id==='north5_roar_stun'));
 for(const id of ['guard','stella_res_mark'])unguarded.statuses.push({id,remaining:2,stacks:1,sourceId:unguarded.id});
 const events=use(b,boss,'north5.break_roar',unguarded);
 assert.equal(events.filter(e=>e.type==='dispel'&&e.targetId===unguarded.id).length,1);
 assert.ok(unguarded.statuses.some(s=>s.id==='shield_fracture'));
});

test('Bộc Phá stacks on hits, accelerates at cap, supports Defend and cleanses, then explodes once after the extra phase',()=>{
 const b=fixture(afterKey[2]), boss=monster(b,'blastbeast'), [marked,adjacent,opposite,last]=party(b);
 assert.equal(boss.hp,48000);
 use(b,boss,'north5.knuckle',marked);
 assert.equal(charge(marked).blastRound,3);assert.equal(charge(marked).stacks,1);
 use(b,boss,'north5.pair',marked);
 assert.equal(charge(marked).stacks,3);
 use(b,boss,'north5.knuckle',marked);
 assert.equal(charge(marked).blastRound,2);
 use(b,marked,'$defend');
 assert.equal(charge(marked).stacks,2);
 use(b,boss,'north5.knuckle',opposite);
 use(b,opposite,'$defend');
 assert.equal(charge(opposite).blastRound,4);
 marked.abilities.push('armie.treatment');
 use(b,marked,'armie.treatment',opposite);
 assert.equal(charge(opposite),undefined);
 advance(b,2);
 b.extraTurnGrants.add(last.id);b.extraPhaseRequired=true;
 for(let i=0;b.phase==='main'&&i<20;i++){
  const actor=activeActor(b);
  executeAction(b,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 }
 assert.equal(b.phase,'extra');assert.ok(charge(marked));
 marked.shield=50;
 executeAction(b,{actorId:last.id,abilityId:'$defend',targetId:last.id});
 assert.equal(b.round,3);
 const explosions=b.events.filter(e=>e.type==='damage'&&e.abilityId==='north5.blast_detonation');
 assert.equal(explosions.length,3);
 assert.ok(explosions.every(e=>e.effectDamage&&!e.normalDamage));
 assert.deepEqual(Object.fromEntries(explosions.map(e=>[e.targetId,[e.amount,e.absorbed]])),
   {[marked.id]:[300,50],[adjacent.id]:[150,0],[last.id]:[150,0]});
 assert.equal(charge(marked),undefined);
});
