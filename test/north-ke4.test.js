import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {changePresetSlot,createGameSave,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {createBattle,activeActor,executeAction,executeEnemyTurn,targetsFor,forecastBattleAction} from '../src/core/battle.js';
import {levelScaledEnemyStats} from '../src/core/enemy-scaling.js';
import {claimBattleReward} from '../src/core/economy.js';
import {questCatalog} from '../src/core/quest-catalog.js';
import {createStoryRun,advanceStoryWave} from '../src/core/story-waves.js';
import {battleDiscoveries} from '../src/core/bestiary.js';
import {battleStat} from '../src/core/stat-values.js';
import {resolveCritical} from '../src/core/critical.js';
import {northKe4Notices} from '../src/core/north-ke4-rules.js';
import {seededRandom} from '../src/core/random.js';
import {snapshotChronicleBattle,restoreChronicleBattle} from '../src/core/chronicle-combat.js';

const content=await loadContent();
const key='north_ke_04';
const hunts=Array.from({length:5},(_,i)=>'north_hunt_'+String(6+i).padStart(2,'0'));
const members=['arthur','iris','elaine','garrek'];
function save(cleared=true){
 const s=createGameSave(content);
 s.party=[...members];s.partyPresets[0].slots=[...members];
 s.claimedFirstClearRewards=['east_ke_08','north_ke_01','north_ke_02','north_ke_03',...(cleared?[key]:[])];
 return s;
}
const enemies=b=>b.actors.filter(actor=>actor.team==='enemy');
const hero=b=>b.actors.find(actor=>actor.id==='arthur');
const boss=b=>enemies(b)[0];
function fixture(id, durable=true){
 const campaign=save();
 if(id==='east_ke_08')campaign.claimedFirstClearRewards.push(...content.encounters[id].requires.firstClears);
 const b=createBattle(structuredClone(content),campaign,id,seededRandom(18));
 if(durable)for(const a of b.actors.filter(a=>a.team==='party'))a.hp=a.stats.maxHp=100000;
 return b;
}
function hitSkill(b, {effect=false,power=1000,hits=1,area=false}={}){
 const id='test.north4_hit';
 const skill={id,name:'Đòn thử',target:area?'all_enemies':'enemy',effects:[
   {type:'damage',damageType:'physical',element:'plain',...(effect?{additionalElements:['moon']}:{}),unavoidable:true,
     multiplier:power/battleStat(b.content,hero(b),'attack'),hits},
 ]};
 b.content.abilities[id]=skill;
 if(!hero(b).abilities.includes(id))hero(b).abilities.push(id);
 return skill;
}
function aim(b,actor){
 b.queue=[actor.id,...b.actors.filter(a=>a!==actor&&a.hp>0&&a.northKe4!=='tail_part').map(a=>a.id)];
 b.cursor=0;
}
function hit(b,target,options){
 const skill=hitSkill(b,options);aim(b,hero(b));
 executeAction(b,{actorId:hero(b).id,abilityId:skill.id,targetId:target.id});
 return b.events.filter(e=>e.type==='damage'&&e.sourceId===hero(b).id);
}
function enemyTurn(b,enemy=boss(b)){aim(b,enemy);executeEnemyTurn(b);}
function advance(b,round,attack=false){
 for(let i=0;b.round<round&&!b.outcome&&i<120;i++){
  const actor=activeActor(b);
  if(attack&&actor.team==='enemy')executeEnemyTurn(b);
  else executeAction(b,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 }
 assert.equal(b.round,round);
}

test('KE4 at Lv55 HP v2 requires KE3 and Arthur, and only claimed victory unlocks the five field hunts',()=>{
 const s=save(false);
 const locked={...s,claimedFirstClearRewards:s.claimedFirstClearRewards.filter(id=>id!=='north_ke_03')};
 assert.throws(()=>createBattle(content,locked,key),/chưa mở khóa/);
 assert.throws(()=>createBattle(content,{...s,party:['iris','elaine','garrek',null]},key),/Arthur/);
 for(const id of hunts)assert.throws(()=>createBattle(content,s,id));
 assert.throws(()=>createBattle(content,s,key,seededRandom(2),{enemyLevel:50}),/Cấp đối thủ/);
 const b=createBattle(content,s,key);
 assert.equal(b.enemyLevel,55);assert.equal(boss(b).hp,62095);
 b.outcome='defeat';assert.equal(claimBattleReward(s,b,content),s);
 b.outcome='victory';
 const cleared=claimBattleReward(s,b,content);
 assert.deepEqual(questCatalog(content,cleared,{tab:'north'}).map(q=>q.id).slice(-5),hunts);
 assert.ok(cleared.unlockedCharacterIds.includes('stella'));
 assert.ok(!s.unlockedCharacterIds.includes('stella'));
 const replay=createBattle(content,cleared,key);
 replay.outcome='victory';
 assert.equal(claimBattleReward(cleared,replay,content).unlockedCharacterIds.filter(id=>id==='stella').length,1);
 for(const id of [key,...hunts]){
  const q=content.encounters[id];assert.equal(createBattle(content,cleared,id).enemyLevel,55);
  assert.equal(q.hpScalingVersion,2);assert.equal(q.referenceLevel,1);
 }
 for(const [id,minimum] of [[hunts[2],45000],[hunts[3],40000],[hunts[4],28000],[hunts[1],30000]]){
  const q=content.encounters[id];assert.ok(levelScaledEnemyStats(content.enemies[q.enemies[0]],55,content,1,q).maxHp>=minimum);
 }
 assert.equal(enemies(fixture(hunts[2]))[1].hp,15057);
});

test('KE3 and KE4 only require Arthur until each first-clear reward is claimed',()=>{
 const initial=save(false);
 initial.claimedFirstClearRewards=initial.claimedFirstClearRewards.filter(id=>id!=='north_ke_03');
 let campaign=initial;
 for(const id of ['north_ke_03',key]){
  const withoutArthur=changePresetSlot(campaign,0,null);
  assert.throws(()=>createBattle(content,withoutArthur,id),/Arthur/);
  const first=createBattle(content,campaign,id);
  first.outcome='defeat';
  assert.equal(claimBattleReward(campaign,first,content),campaign);
  first.outcome='victory';
  const invalidVictor={...first,actors:first.actors.filter(actor=>actor.id!=='arthur')};
  assert.throws(()=>claimBattleReward(campaign,invalidVictor,content),/thiếu nhân vật bắt buộc/);
  campaign=decodeGameSave(encodeGameSave(claimBattleReward(campaign,first,content),content),content);
  const freeParty=changePresetSlot(campaign,0,null);
  const replay=createBattle(content,freeParty,id);
  assert.ok(!replay.actors.some(actor=>actor.id==='arthur'));
  replay.outcome='victory';
  const replayed=claimBattleReward(freeParty,replay,content);
  assert.equal(replayed.victories,freeParty.victories+1);
  assert.equal(replayed.claimedFirstClearRewards.filter(clear=>clear===id).length,1);
 }
});

test('three Lampkeeper waves preserve HP and MP and only pay once on the final wave',()=>{
 const s=save(),run=createStoryRun(content,s,hunts[0],seededRandom(3));
 assert.equal(run.waveCount,3);
 hero(run.battle).hp=111;hero(run.battle).mp=9;
 for(let i=0;i<2;i++){
  assert.ok(enemies(run.battle).every(e=>e.agony&&e.level===55));
  run.battle.outcome='victory';
  assert.equal(claimBattleReward(s,run.battle,content),s);
  advanceStoryWave(content,run);
  assert.equal(hero(run.battle).hp,111);assert.equal(hero(run.battle).mp,9);
 }
 run.battle.outcome='victory';
 assert.ok(claimBattleReward(s,run.battle,content).claimedFirstClearRewards.includes(hunts[0]));
});

test('dragon previews the fight, loses double flight strength to effect damage and cancels the wipe on break',()=>{
 const b=fixture(key),dragon=boss(b);
 assert.equal(dragon.boss.phases.length,3);
 assert.equal(battleStat(b.content,dragon,'resistance'),180);
 advance(b,2);
 const {flight}=dragon.northKe4State;
 assert.equal(flight.readyRound,3);
 assert.match(northKe4Notices(b)[0].lines.join(' '),/Bổ nhào vòng 3/);
 const skill=hitSkill(b,{power:700,effect:true});aim(b,hero(b));
 const forecast=forecastBattleAction(b,{actorId:hero(b).id,abilityId:skill.id,targetId:dragon.id});
 assert.equal(dragon.northKe4State.flight.hp,flight.maxHp);
 assert.ok(boss(forecast).northKe4State.flight.hp<flight.hp);
 const [normal]=hit(b,dragon,{power:700});
 assert.equal(flight.maxHp-flight.hp,normal.amount);
 const prior=flight.hp,[effect]=hit(b,dragon,{power:700,effect:true});
 assert.equal(prior-flight.hp,effect.amount*2);
 hit(b,dragon,{power:3500,effect:true});
 assert.equal(dragon.northKe4State.flight,undefined);
 assert.equal(battleStat(b.content,dragon,'resistance'),90);
 advance(b,3);enemyTurn(b,dragon);
 assert.ok(!b.events.some(e=>e.abilityId==='north4.dragon_wipe'));
 const maximum=dragon.stats.maxHp;
 hit(b,dragon,{power:90000,hits:3});
 assert.equal(dragon.hp,Math.ceil(maximum*.7));
 assert.equal(dragon.bossState.phase,2);
 assert.ok(dragon.northKe4State.nextFlightRound>dragon.northKe4State.groundedUntil);
});

test('an uninterrupted flight wipes an unprotected team at the warned turn',()=>{
 const b=fixture(key,false);
 advance(b,2);
 assert.equal(boss(b).northKe4State.flight.readyRound,3);
 advance(b,3);enemyTurn(b);
 assert.equal(b.outcome,'defeat');
 assert.equal(b.events.filter(e=>e.type==='damage'&&e.abilityId==='north4.dragon_wipe').length,4);
});

test('lizard reforms a one-third-HP shield at 50%, and its critical lock is cleansable',()=>{
 const b=fixture(hunts[1]),lizard=boss(b),a=hero(b);
 const third=Math.floor(lizard.stats.maxHp/3),floor=Math.ceil(lizard.stats.maxHp/2);
 assert.equal(lizard.shield,third);
 hit(b,lizard,{power:third+100});
 assert.equal(lizard.shield,0);
 // Run the real turn entry rather than jumping straight to executeEnemyTurn.
 if(lizard.northKe4State.staggered)advance(b,2);
 const debuff=a.statuses.find(s=>s.id==='north4_crit_lock');
 assert.ok(debuff&&debuff.remaining>=3&&debuff.remaining<=4);
 assert.equal(resolveCritical(b,a,{type:'damage',element:'plain'}, {},true,false,true).critical,false);
 assert.ok(b.log.some(line=>line.includes('mất lượt do vỡ giáp')));
 a.abilities.push('armie.treatment');
 aim(b,a);
 executeAction(b,{actorId:a.id,abilityId:'armie.treatment',targetId:a.id});
 assert.ok(!a.statuses.some(s=>s.id==='north4_crit_lock'));
 assert.equal(resolveCritical(b,a,{type:'damage',element:'plain'}, {},true,false,true).critical,true);
 hit(b,lizard,{power:100000,hits:3});
 assert.equal(lizard.hp,floor);assert.equal(lizard.bossState.phase,2);
 assert.equal(lizard.shield,third);
 hit(b,lizard,{power:third+100});
 assert.equal(lizard.shield,0);
 assert.ok(northKe4Notices(b)[0]?.lines.some(line=>line.includes('Vỡ giáp'))||b.log.filter(line=>line.includes('đứng dậy')).length===2);
});

test('tail is protected outside the two exposure windows and its destruction removes damage reduction',()=>{
 const b=fixture(hunts[2]),body=boss(b),tail=enemies(b)[1],a=hero(b);
 const normal=hitSkill(b);
 assert.ok(!targetsFor(b,a,normal).includes(tail));
 assert.ok(!b.queue.includes(tail.id));
 const [first]=hit(b,body);
 assert.equal(first.amount,Math.floor(Math.floor(1000-body.stats.defense*.55)*.75));
 hit(b,body,{power:100000,hits:3});
 assert.equal(body.bossState.phase,2);
 assert.ok(targetsFor(b,a,normal).includes(tail));
 const saved=restoreChronicleBattle(b.content,snapshotChronicleBattle(b));
 assert.ok(boss(saved).northKe4State.tailWindow);
 const hp=body.hp;
 hit(b,body,{power:100000});assert.equal(body.hp,hp);
 advance(b,body.northKe4State.tailWindow.until+1);
 assert.ok(!targetsFor(b,a,normal).includes(tail));
 assert.ok(body.northKe4State.tailSweep);
 enemyTurn(b,body);assert.ok(b.events.some(e=>e.abilityId==='north4.blade_sweep'));
 hit(b,body,{power:100000,hits:3});
 assert.equal(body.bossState.phase,3);
 assert.ok(targetsFor(b,a,normal).includes(tail));
 hit(b,tail,{power:100000});
 assert.equal(tail.hp,0);
 assert.equal(body.northKe4State.tailWindow,undefined);
 const [after]=hit(b,body);
 assert.equal(after.amount,Math.floor(1000-body.stats.defense*.55));
});

test('burrow evades a multi-hit action, counters once per round, and effect damage forces emergence',()=>{
 const b=fixture(hunts[3]),horn=boss(b);
 advance(b,2);enemyTurn(b);
 assert.equal(horn.northKe4State.burrow.readyRound,4);
 assert.equal(hit(b,horn,{hits:3}).length,0);
 assert.equal(b.events.filter(e=>e.type==='reaction'&&e.abilityId==='north4.ambush').length,1);
 assert.equal(hit(b,horn).length,0);
 assert.equal(b.events.filter(e=>e.type==='reaction'&&e.abilityId==='north4.ambush').length,0);
 assert.ok(hit(b,horn,{effect:true}).length);
 assert.equal(horn.northKe4State.burrow,undefined);
 assert.ok(!horn.statuses.some(s=>s.id==='north4_digging'));
 assert.equal(horn.northKe4State.nextDigRound,5);
});

test('burrow summons at both floors and both bosses release defeated adds from battlefield slots',()=>{
 const b=fixture(hunts[3]),horn=boss(b);
 hit(b,horn,{power:100000,hits:2});
 assert.equal(horn.hp,Math.ceil(horn.stats.maxHp*.7));enemyTurn(b);
 const first=enemies(b).filter(a=>a.addTag==='cave_guard');
 assert.equal(first.length,2);
 assert.deepEqual(first.map(a=>a.formationSlot),[1,2]);
 assert.ok(first.every(a=>a.statuses.some(s=>s.id==='north4_sentry')));
 for(const add of first){
  const legal=targetsFor(b,hero(b),hitSkill(b,{power:100000}));
  hit(b,legal.find(actor=>actor.addTag==='cave_guard')??add,{power:100000});
 }
 assert.ok(first.every(a=>!b.actors.includes(a)&&b.sourceActors.includes(a)));
 assert.ok(battleDiscoveries(b,b.content).some(e=>e.enemyId==='north4_cave_guard'));
 hit(b,horn,{power:100000,hits:2});
 assert.equal(horn.hp,Math.ceil(horn.stats.maxHp*.35));enemyTurn(b);
 const second=enemies(b).filter(a=>a.addTag==='cave_guard');
 assert.deepEqual(second.map(a=>a.formationSlot),[1,2]);assert.ok(second.every(a=>!first.some(o=>o.id===a.id)));
 const east=fixture('east_ke_08');
 aim(east,boss(east));executeAction(east,{actorId:boss(east).id,abilityId:'east.orochi_spawn',targetId:hero(east).id});
 const heads=enemies(east).filter(a=>a.addTag==='orochi_head');assert.equal(heads.length,2);
 hit(east,heads[0],{power:100000});
 assert.ok(!east.actors.includes(heads[0]));
 assert.ok(east.sourceActors.includes(heads[0]));
 assert.ok(boss(east).statuses.some(s=>s.id==='east_head_severed'));
});

test('Anabel heals repeatedly every two guarded actions',()=>{
 const b=fixture(hunts[4]),a=boss(b);assert.equal(enemies(b).length,5);
 const health=a.hp;
 const [normal]=hit(b,a,{power:3000,hits:3});
 assert.equal(a.northKe4State.blocks,1);
 assert.equal(normal.amount,Math.floor(Math.floor(3000-a.stats.defense*.55)*.35));
 const before=a.hp;
 const [next]=hit(b,a,{power:3000});
 assert.equal(a.hp,before-next.amount+Math.floor(health*.08));
 assert.equal(a.northKe4State.blocks,0);
 hit(b,a,{power:3000});
 assert.equal(a.northKe4State.blocks,1);
 hit(b,a,{power:3000});
 assert.equal(a.northKe4State.blocks,0);
});

test('Anabel guards the whole next round after taking over 4000 in two consecutive rounds',()=>{
 const b=fixture(hunts[4]),a=boss(b);
 a.stats.defense=0;
 const [first]=hit(b,a,{effect:true,power:2000});
 assert.equal(first.amount,2000);
 assert.equal(a.northKe4State.nextGuardRound,undefined);
 advance(b,2);enemyTurn(b,a);
 const [second]=hit(b,a,{effect:true,power:2000});
 assert.equal(second.amount,2000);
 assert.equal(a.northKe4State.nextGuardRound,undefined);
 hit(b,a,{effect:true,power:2});
 assert.equal(a.northKe4State.nextGuardRound,3);
 advance(b,3);enemyTurn(b,a);
 hit(b,a,{effect:true,power:2200});
 assert.equal(a.northKe4State.nextGuardRound,4);
 advance(b,4);enemyTurn(b,a);
 const [guarded]=hit(b,a,{power:1000});
 assert.equal(guarded.amount,350);
 assert.equal(a.northKe4State.fullGuard,true);
 b.extraTurnGrants.add(hero(b).id);
 b.extraPhaseRequired=true;
 for(let i=0;b.phase==='main'&&i<20;i++){
  const actor=activeActor(b);
  executeAction(b,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 }
 assert.equal(b.phase,'extra');
 assert.equal(activeActor(b).id,hero(b).id);
 const skill=hitSkill(b,{power:1000});
 // Anabel's ordinary Defend has expired when her next turn begins. Remove it
 // here to isolate persistent guard in the extra phase.
 a.statuses=a.statuses.filter(status=>status.id!=='guard');
 executeAction(b,{actorId:hero(b).id,abilityId:skill.id,targetId:a.id});
 assert.ok(b.events.some(e=>e.type==='damage'&&e.targetId===a.id&&e.amount===350));
 advance(b,6);enemyTurn(b,a);
 assert.equal(a.northKe4State.fullGuard,false);
 const [unguarded]=hit(b,a,{power:1000});
 assert.equal(unguarded.amount,1000);
});
