import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {activeActor,createBattle,executeAction,forecastBattleAction} from '../src/core/battle.js';
import {createGameSave,changePresetSlot,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {claimBattleReward} from '../src/core/economy.js';
import {gearSlotCapacity} from '../src/core/gear-slots.js';
import {battleBaseStat} from '../src/core/stat-values.js';
import {isQuestUnlocked,questCatalog,encounterReturnPath} from '../src/core/quest-catalog.js';
import {northKe6Key,northKe6Hunts,nirvanaEncounter} from '../src/core/north-ke6-campaign.js';
import {nirvanaDisease,nirvanaAftermath,nirvanaRecovery,nirvanaNotices} from '../src/core/nirvana.js';

const definitions=await loadContent();
function save(content,unlocked=false){
  const campaign=createGameSave(content);
  campaign.claimedFirstClearRewards=['north_ke_05',...northKe6Hunts,...(unlocked?[northKe6Key]:[])];
  campaign.unlockedCharacterIds.push('stella');
  campaign.party=['stella','arthur','iris','garrek'];
  campaign.partyPresets[0].slots=[...campaign.party];
  return campaign;
}
function start(id=nirvanaEncounter,level){
  const content=structuredClone(definitions);
  const campaign=save(content,id===nirvanaEncounter);
  const b=createBattle(content,campaign,id,()=>.99,level?{enemyLevel:level}:{});
  return {b,content,campaign};
}
const status=(actor,id)=>actor.statuses.find(s=>s.id===id);
const party=b=>b.actors.filter(a=>a.team==='party');
const body=b=>b.actors.find(a=>a.nirvanaPart==='body');
function aim(b,actor){
  b.queue=[actor.id,...b.actors.filter(a=>a.id!==actor.id&&a.hp>0).map(a=>a.id)];
  b.cursor=0;
}
function use(b,actor,abilityId,target=actor){
  aim(b,actor);
  executeAction(b,{actorId:actor.id,abilityId,targetId:target.id});
  return b.events;
}
function advance(b,round,abilityId='$defend'){
  for(let i=0;b.round<round&&!b.outcome&&i<90;i++){
    const actor=activeActor(b);
    executeAction(b,{actorId:actor.id,abilityId,targetId:actor.id});
  }
  assert.equal(b.round,round);
}
function strike(b,target,power,{moon=false,forecast=false}={}){
  const actor=party(b)[0],id='north6.test_hit';
  b.content.abilities[id]={id,name:'Đòn thử',target:'enemy',effects:[{
    type:'damage',damageType:'physical',element:'plain',...(moon?{additionalElements:['moon']}:{}),
    gearPower:power,multiplier:1,unavoidable:true,
  }]};
  if(!actor.abilities.includes(id))actor.abilities.push(id);
  if(forecast){
    aim(b,actor);
    return forecastBattleAction(b,{actorId:actor.id,abilityId:id,targetId:target.id});
  }
  return use(b,actor,id,target).find(event=>event.type==='damage'&&event.abilityId===id);
}

test('KE6 requires three patrol receipts and Stella until first victory, then grants one slot and reveals Nirvana on the north board',()=>{
  const campaign=save(definitions),encounter=definitions.encounters[northKe6Key],superboss=definitions.encounters[nirvanaEncounter];
  for(const id of northKe6Hunts)assert.equal(isQuestUnlocked(encounter,{...campaign,claimedFirstClearRewards:campaign.claimedFirstClearRewards.filter(clear=>clear!==id)}),false);
  assert.equal(isQuestUnlocked(superboss,campaign),false);
  assert.throws(()=>createBattle(definitions,changePresetSlot(campaign,0,null),northKe6Key),/Stella/);
  const battle=createBattle(definitions,campaign,northKe6Key);
  assert.equal(battle.enemyLevel,55);
  assert.deepEqual(battle.actors.filter(a=>a.team==='enemy').map(a=>a.hp),[35000,30000]);
  const before=gearSlotCapacity(campaign,definitions,'stella');
  battle.outcome='victory';
  const cleared=decodeGameSave(encodeGameSave(claimBattleReward(campaign,battle,definitions,()=>{}),definitions),definitions);
  assert.equal(gearSlotCapacity(cleared,definitions,'stella'),before+1);
  assert.ok(questCatalog(definitions,cleared,{tab:'north'}).some(e=>e.id===nirvanaEncounter));
  assert.ok(!questCatalog(definitions,cleared,{tab:'sinister'}).some(e=>e.id===nirvanaEncounter));
  const replayCampaign=changePresetSlot(cleared,0,null);
  const replay=createBattle(definitions,replayCampaign,northKe6Key);
  assert.ok(!replay.actors.some(actor=>actor.definitionId==='stella'));
  replay.outcome='victory';
  assert.equal(gearSlotCapacity(claimBattleReward(replayCampaign,replay,definitions,()=>{}),definitions,'stella'),before+1);
});

test('Enemies in KE6 actually combine Light and Dark, debuff the party and use the toned-down Nameless Song',()=>{
  const {b}=start(northKe6Key),[phyllis,elsa]=b.actors.filter(a=>a.team==='enemy');
  const t=party(b)[0];
  use(b,phyllis,'north6.phyllis_sweep',t);
  assert.equal(b.moonlight.enemy.active,null);
  assert.ok(status(t,'time_weakened'));
  use(b,elsa,'north6.elsa_lantern',t);
  assert.equal(b.moonlight.enemy.active.id,'nameless_song');
  const events=use(b,phyllis,'north6.phyllis_song',t);
  assert.ok(events.some(e=>e.type==='reaction'&&e.moonlight&&e.commanderId===phyllis.id));
  assert.ok(events.some(e=>e.type==='damage'&&e.sourceId==='moonlight_enemy'&&e.amount>0&&e.effectDamage));
});

test('Nirvana has 80k/35k/35k at Lv60, scales through Lv90 and returns to the right quest level',()=>{
  let previous=0;
  for(const level of [60,70,80,90]){
    const {b,campaign,content}=start(nirvanaEncounter,level);
    if(level===60)assert.deepEqual(b.actors.filter(a=>a.team==='enemy').map(a=>a.hp),[35000,80000,35000]);
    assert.ok(body(b).hp>previous);previous=body(b).hp;
    assert.match(encounterReturnPath(content,nirvanaEncounter,null,level),new RegExp('tab=north.*superLevel='+level));
    assert.throws(()=>createBattle(content,campaign,nirvanaEncounter,Math.random,{enemyLevel:65}),/Cấp thử thách/);
  }
});

test('Dịch Bệnh uses a separate 8% meter, amplifies Nirvana, and breaking it heals and grants base stats',()=>{
  const {b,content}=start(),dragon=body(b),hero=party(b)[0];
  for(const actor of party(b)){actor.hp=100;actor.stats.maxHp=200;actor.mp=0;}
  const attack=()=>use(b,dragon,'nirvana.maul',hero).find(e=>e.type==='damage').amount;
  hero.hp=190;
  const normal=attack();
  strike(b,dragon,100000);
  assert.equal(dragon.hp,68000);
  assert.deepEqual(dragon.nirvanaState.bar,{hp:6400,maxHp:6400,expires:3});
  assert.ok(party(b).every(a=>status(a,nirvanaDisease)));
  hero.hp=190;
  assert.ok(Math.abs(attack()-normal*1.2)<2);
  const bar=dragon.nirvanaState.bar;
  let prior=bar.hp;
  const direct=strike(b,dragon,900);
  assert.equal(prior-bar.hp,direct.amount);
  prior=bar.hp;
  const enhanced=strike(b,dragon,900,{moon:true});
  assert.equal(prior-bar.hp,Math.floor(enhanced.amount*1.25));
  const preview=strike(b,dragon,100000,{forecast:true});
  assert.equal(body(preview).nirvanaState.bar,undefined);
  assert.ok(dragon.nirvanaState.bar);
  hero.hp=100;hero.mp=0;hero.shield=0;
  const base=battleBaseStat(content,hero,'attack');
  strike(b,dragon,100000);
  assert.equal(dragon.nirvanaState.bar,undefined);
  assert.ok(party(b).every(a=>!status(a,nirvanaDisease)));
  assert.equal(hero.hp,160);
  assert.equal(hero.mp,Math.ceil(hero.stats.maxMp*.30));
  assert.equal(battleBaseStat(content,hero,'attack'),base+12);
  assert.equal(status(hero,nirvanaRecovery).expiresAfterRound,3);
  assert.equal(dragon.nirvanaState.pending,true);
  assert.equal(nirvanaNotices(b).length,3);
});

test('Periodic outbreak at round five lasts through round seven and failure drains MP at three round ends',()=>{
  const {b}=start(),dragon=body(b),hero=party(b)[0];
  const maximum=hero.stats.maxMp;
  advance(b,5);
  assert.equal(dragon.nirvanaState.bar.expires,7);
  advance(b,7);
  assert.ok(status(hero,nirvanaDisease));
  advance(b,8);
  assert.equal(dragon.nirvanaState.bar,undefined);
  assert.ok(status(hero,nirvanaAftermath));
  const wait='north6.wait';
  b.content.abilities[wait]={id:wait,name:'Chờ',target:'self',effects:[]};
  for(const actor of b.actors)actor.abilities.push(wait);
  hero.mp=maximum;
  for(let rounds=1;rounds<=3;rounds++){
    advance(b,8+rounds,wait);
    assert.equal(hero.mp,maximum-Math.ceil(maximum*.05)*rounds);
  }
  assert.equal(status(hero,nirvanaAftermath),undefined);
});

test('All five stoppers resolve in sequence, and lowered wings remain alive with weakened attacks',()=>{
  const {b}=start(),dragon=body(b),hero=party(b)[0];
  const left=b.actors.find(a=>a.nirvanaPart==='left'),right=b.actors.find(a=>a.nirvanaPart==='right');
  hero.hp=hero.stats.maxHp=10000;
  const leftHit=()=>use(b,left,'nirvana.left_claw',hero).find(e=>e.type==='damage').amount;
  const rightDrain=()=>{
    hero.mp=hero.stats.maxMp;
    use(b,right,'nirvana.right_spores',hero);
    return hero.stats.maxMp-hero.mp;
  };
  const fullDrain=rightDrain();
  assert.ok(fullDrain>0);
  const normal=leftHit();
  assert.ok(status(hero,'shield_fracture'));
  hero.statuses=[];
  for(const wing of [left,right]){strike(b,wing,100000);assert.equal(wing.hp,1);}
  assert.ok(leftHit()<normal);
  assert.ok(rightDrain()<fullDrain);
  assert.equal(status(hero,'shield_fracture'),undefined);
  strike(b,dragon,100000);
  for(const ratio of [.70,.55,.40,.25]){
    strike(b,dragon,100000);
    assert.equal(dragon.hp,Math.ceil(dragon.stats.maxHp*ratio));
    const round=b.round;
    advance(b,round+1);
    assert.ok(dragon.nirvanaState.bar);
  }
  assert.equal(dragon.nirvanaState.stopper,5);
  strike(b,dragon,100000);
  assert.equal(b.outcome,'victory');
  assert.equal(right.hp,1);
});
