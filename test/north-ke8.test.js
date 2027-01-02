import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {activeActor,createBattle,executeAction,executeEnemyTurn,forecastBattleAction,targetsFor,selectedTargets} from '../src/core/battle.js';
import {createGameSave} from '../src/core/game-save.js';
import {claimBattleReward} from '../src/core/economy.js';
import {gearSlotCapacity} from '../src/core/gear-slots.js';
import {isQuestUnlocked} from '../src/core/quest-catalog.js';
import {battleStat} from '../src/core/stat-values.js';
import {moonlightStat} from '../src/core/moonlight-blessings.js';
import {combatTimeline} from '../src/ui/combat-timeline.js';
import {isAirborne} from '../src/core/evasion.js';
import {northKe8Hunts,northKe8Key} from '../src/core/north-ke8-campaign.js';

const definitions=await loadContent();
function fixture() {
 const c=structuredClone(definitions),s=createGameSave(c);
 s.unlockedCharacterIds.push('stella');
 s.party=['stella','arthur',null,null];
 s.partyPresets[0].slots=[...s.party];
 s.claimedFirstClearRewards.push('north_ke_07',...northKe8Hunts);
 return {c,s};
}
function open(id){
 const {c,s}=fixture();
 const b=createBattle(c,s,id,()=>.99);
 return {c,s,b,hero:b.actors.find(a=>a.team==='party')};
}
const enemies=b=>b.actors.filter(a=>a.team==='enemy');
function aim(b,a){
 b.queue=[a.id,...b.actors.filter(other=>other.id!==a.id&&other.hp>0).map(other=>other.id)];
 b.cursor=0;
}
function hit(b,actor,target,{power=999999,kind='physical',area=false,lunar=false,forecast=false}={}){
 const id='test.north8';
 b.content.abilities[id]={id,name:'Test',target:area?'all_enemies':'enemy',effects:[
  {type:'damage',damageType:kind,element:'plain',...(lunar?{additionalElements:['moon']}:{}),gearPower:power,multiplier:1}
 ]};
 if(!actor.abilities.includes(id))actor.abilities.push(id);
 aim(b,actor);
 const cmd={actorId:actor.id,targetId:target.id,abilityId:id};
 return forecast?forecastBattleAction(b,cmd):executeAction(b,cmd);
}
function nextRound(b){
 const round=b.round;
 for(let i=0;b.round===round&&!b.outcome&&i<20;i++){
  const a=activeActor(b);
  executeAction(b,{actorId:a.id,abilityId:'$defend',targetId:a.id});
 }
 assert.equal(b.round,round+1);
}

test('KE7 gates the two hunts, then KE8 needs both clears and Stella until the slot is awarded',()=>{
 const {c,s}=fixture();
 for(const id of northKe8Hunts){
  assert.equal(isQuestUnlocked(c.encounters[id],{...s,claimedFirstClearRewards:[]}),false);
  assert.ok(isQuestUnlocked(c.encounters[id],{...s,claimedFirstClearRewards:['north_ke_07']}));
  assert.equal(isQuestUnlocked(c.encounters[northKe8Key],{...s,claimedFirstClearRewards:s.claimedFirstClearRewards.filter(clear=>clear!==id)}),false);
 }
 const noStella={...s,party:['arthur',null,null,null]};
 assert.throws(()=>createBattle(c,noStella,northKe8Key),/Stella/);
 const b=createBattle(c,s,northKe8Key);
 b.outcome='victory';
 const cleared=claimBattleReward(s,b,c);
 assert.equal(gearSlotCapacity(cleared,c,'stella'),gearSlotCapacity(s,c,'stella')+1);
 assert.doesNotThrow(()=>createBattle(c,{...cleared,party:noStella.party},northKe8Key));
});

test('At 70% HP the second drake enters flying, dodges area attacks of either damage type and can land',()=>{
 const {b,hero}=open(northKe8Hunts[0]);
 const [ground]=enemies(b);
 assert.equal(ground.hp,48000);
 hit(b,hero,ground);
 const sky=enemies(b).find(a=>a!==ground);
 assert.equal(ground.hp,33600);
 assert.equal(sky.hp,45000);
 assert.ok(sky.bossState);
 assert.ok(isAirborne(sky));
 assert.ok(!targetsFor(b,hero,{target:'enemy'}).includes(sky));
 assert.ok(targetsFor(b,hero,{target:'all_enemies'}).includes(sky));
 assert.ok(!targetsFor(b,hero,{target:'enemy_splash'}).includes(sky));
 assert.ok(selectedTargets(b,hero,{target:'enemy_splash'},ground.id).includes(sky));
 for(const kind of ['physical','magical']){
  b.random=()=>.49;
  hit(b,hero,ground,{power:100,kind,area:true});
  assert.ok(b.events.some(e=>e.type==='dodge'&&e.targetId===sky.id));
 }
 b.random=()=>.51;
 hit(b,hero,ground,{power:100,area:true});
 assert.ok(b.events.some(e=>e.type==='damage'&&e.targetId===sky.id&&e.amount>0));
 while(b.round<=sky.statuses.find(s=>s.id==='airborne')?.expiresAfterRound)nextRound(b);
 assert.ok(targetsFor(b,hero,{target:'enemy'}).includes(sky));
});

test('Bubbles wait until next round, only take effect damage, hit once and leave the field',()=>{
 const {b,hero}=open(northKe8Hunts[1]);
 const [boss]=enemies(b);
 assert.equal(boss.hp,55000);
 aim(b,boss);
 executeAction(b,{actorId:boss.id,targetId:hero.id,abilityId:'north8.foam'});
 const [one,two]=enemies(b).filter(a=>a.summonedBy===boss.id);
 assert.equal(one.northFoamReadyRound,b.round+1);
 assert.ok(!b.queue.includes(one.id));
 const power=one.hp;
 hit(b,hero,one);
 assert.equal(one.hp,power);
 hit(b,hero,one,{lunar:true});
 assert.ok(!b.actors.includes(one));
 nextRound(b);
 assert.equal(b.queue.at(-1),two.id);
 aim(b,two);
 executeEnemyTurn(b);
 assert.ok(b.events.some(e=>e.abilityId==='north8.foam_crash'&&e.type==='damage'&&e.amount>=90));
 assert.ok(!b.actors.includes(two));
});

test('Flynn returns once with defense through Buff Seal, a live blessing and playable VFX, then loses on the second KO',()=>{
 const {b,c,hero}=open(northKe8Key);
 const [boss]=enemies(b);
 const before=battleStat(c,boss,'defense');
 assert.equal(boss.hp,28000);
 boss.statuses.push({id:'buff_seal',sourceId:hero.id,stacks:1,charges:1,remaining:null});
 const preview=hit(b,hero,boss,{forecast:true});
 assert.ok(preview.moonlight.enemy.active);
 assert.equal(boss.northKe8Returned,undefined);
 hit(b,hero,boss);
 assert.equal(boss.hp,28000);
 assert.equal(battleStat(c,boss,'defense'),before*1.5);
 assert.equal(battleStat(c,boss,'resistance'),boss.stats.resistance*1.5);
 assert.equal(boss.statuses.find(status=>status.id==='buff_seal')?.charges,1);
 assert.equal(b.moonlight.enemy.active.id,'thunder_wrath');
 assert.equal(b.moonlight.enemy.active.expiresAfterRound,b.round+2);
 assert.ok(moonlightStat(b,'enemy',(a,key)=>battleStat(c,a,key))>0);
 assert.equal(b.outcome,null);
 aim(b,boss);
 executeEnemyTurn(b);
 assert.ok(b.events.some(e=>e.abilityId==='north8.flynn_verdict'&&e.type==='ability_cast'&&e.presentation==='moonlight_flynn'));
 assert.ok(b.events.some(e=>e.type==='damage'&&e.sourceId==='moonlight_enemy'));
 const visuals=combatTimeline(b.events,c).frames;
 assert.ok(visuals.some(frame=>frame.presentation==='moonlight_flynn_right'));
 assert.ok(visuals.some(frame=>frame.presentation==='moonlight_flynn_command'));
 hit(b,hero,boss);
 assert.equal(b.outcome,'victory');
});
