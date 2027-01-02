import test from 'node:test';
import assert from 'node:assert/strict';
import {splashEnemies} from '../src/core/scaling.js';
import {loadContent} from '../scripts/load-content.mjs';
import {activeActor,createBattle,executeAction,executeEnemyTurn,forecastBattleAction} from '../src/core/battle.js';
import {createGameSave,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {claimBattleReward} from '../src/core/economy.js';
import {isQuestUnlocked} from '../src/core/quest-catalog.js';
import {northKe7Key,northKe7Hunts} from '../src/core/north-ke7-campaign.js';
import {northKe7Notices} from '../src/core/north-ke7-rules.js';
import {northKe4Notices} from '../src/core/north-ke4-rules.js';

const definitions=await loadContent();
function campaignFor(content) {
  const save=createGameSave(content);
  save.unlockedCharacterIds.push('stella');
  save.claimedFirstClearRewards.push('north_ke_06',...northKe7Hunts);
  return save;
}
const foes=battle=>battle.actors.filter(actor=>actor.team==='enemy');
const aim=(battle,...actors)=>{
  battle.queue=[...actors.map(actor=>actor.id),...battle.actors.filter(actor=>!actors.includes(actor)&&actor.hp>0).map(actor=>actor.id)];
  battle.cursor=0;
};
function battleFor(id) {
  const content=structuredClone(definitions);
  const save=campaignFor(content);
  const battle=createBattle(content,save,id,()=>.99);
  return {battle,content};
}

test('KE6 opens all three hunts, KE7 requires their receipts and Arthur only until first victory',()=>{
  const save=campaignFor(definitions);
  save.claimedFirstClearRewards=['north_ke_06'];
  for(const id of northKe7Hunts) {
    assert.equal(isQuestUnlocked(definitions.encounters[id],{...save,claimedFirstClearRewards:[]}),false);
    assert.ok(isQuestUnlocked(definitions.encounters[id],save));
  }
  assert.equal(isQuestUnlocked(definitions.encounters[northKe7Key],save),false);
  let progress=save;
  for(const id of northKe7Hunts){
    const clear=createBattle(definitions,progress,id);
    clear.outcome='victory';
    progress=claimBattleReward(progress,clear,definitions);
  }
  const withoutArthur={...progress,party:progress.party.map(id=>id==='arthur'?null:id)};
  assert.throws(()=>createBattle(definitions,withoutArthur,northKe7Key),/Arthur/);
  const duel=createBattle(definitions,progress,northKe7Key);
  duel.outcome='victory';
  const after=decodeGameSave(encodeGameSave(claimBattleReward(progress,duel,definitions),definitions),definitions);
  after.party=withoutArthur.party;
  assert.doesNotThrow(()=>createBattle(definitions,after,northKe7Key));
});

test('Brood boss hits five separate floors, replaces defeated adds, and guards based on the live count',()=>{
  const {battle,content}=battleFor(northKe7Hunts[0]);
  const [boss]=foes(battle);
  const hero=battle.actors.find(actor=>actor.team==='party');
  hero.abilities.push('test.brood_hit');
  function command(target,power){
    content.abilities['test.brood_hit']={id:'test.brood_hit',name:'Đòn thử',target:'enemy',effects:[
      {type:'damage',damageType:'physical',element:'plain',multiplier:1,gearPower:power,unavoidable:true},
    ]};
    aim(battle,hero);
    return {actorId:hero.id,abilityId:'test.brood_hit',targetId:target.id};
  }
  const hit=(target,n)=>executeAction(battle,command(target,n));
  const damage=(context)=>context.events.find(event=>event.abilityId==='test.brood_hit'&&event.type==='damage').amount;
  const adds=()=>foes(battle).filter(actor=>actor.summonedBy===boss.id);
  assert.equal(boss.hp,22400);
  assert.equal(adds().length,0);
  const unguarded=damage(forecastBattleAction(battle,command(boss,1000)));
  for(const [index,ratio] of [.85,.70,.55,.40,.25].entries()){
    if(index!==0)assert.equal(adds().length,1);
    hit(boss,100000);
    assert.equal(boss.hp,Math.ceil(boss.stats.maxHp*ratio));
    assert.equal(boss.bossState.phase,index+2);
    assert.equal(adds().length,2);
    assert.ok(adds().every(add=>add.stats.maxHp===1900));
    assert.equal(new Set(foes(battle).map(actor=>actor.formationSlot)).size,3);
    assert.match(northKe7Notices(battle)[0].lines[0],/98%/);
    if(index===0)assert.equal(damage(forecastBattleAction(battle,command(boss,1000))),Math.floor(unguarded*.02));
    hit(adds()[0],100000);
    assert.equal(adds().length,1);
    assert.match(northKe7Notices(battle)[0].lines[0],/49%/);
    if(index===0)assert.equal(damage(forecastBattleAction(battle,command(boss,1000))),Math.floor(unguarded*.51));
  }
  hit(adds()[0],100000);
  hit(boss,100000);
  assert.equal(battle.outcome,'victory');
});

test('Bầy Hỏa Vũ has three distinct enemies at 30,000 HP each',()=>{
  const {battle}=battleFor(northKe7Hunts[1]);
  assert.equal(battle.enemyLevel,55);
  assert.deepEqual(foes(battle).map(actor=>actor.hp),[30000,30000,30000]);
  assert.equal(new Set(foes(battle).map(actor=>actor.definitionId)).size,3);
});

test('U Linh spends its opening turn putting one target to sleep for the next main action',()=>{
  const {battle}=battleFor(northKe7Hunts[2]);
  const [dreamer]=foes(battle);
  const party=battle.actors.filter(actor=>actor.team==='party');
  aim(battle,dreamer,...party);
  executeEnemyTurn(battle);
  const status=battle.events.find(event=>event.statusId==='north7_sleep');
  assert.ok(status);
  const sleeping=party.find(actor=>actor.id===status.targetId);
  assert.ok(sleeping);
  // If not immediately next, advance the intervening party turns.
  for(let i=0;i<party.length&&!battle.log.some(line=>line.includes('ngủ quên'));i++){
    const actor=activeActor(battle);
    executeAction(battle,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
  }
  assert.ok(battle.log.some(line=>line.includes(sleeping.name+' ngủ quên')));
  assert.ok(!sleeping.statuses.some(status=>status.id==='north7_sleep'));
});

test('KE7 reuses Anabel guard and Patricia shields the team while all three must be defeated',()=>{
  const {battle}=battleFor(northKe7Key);
  const [vilgard,anabel,patricia]=foes(battle);
  assert.match(northKe4Notices(battle).find(notice=>notice.id===anabel.id).lines[0],/Đang đỡ đòn/);
  for(let i=0;i<2;i++){
    aim(battle,patricia);
    executeEnemyTurn(battle);
  }
  assert.ok(foes(battle).every(actor=>actor.shield>0));
  assert.ok(vilgard.abilities.includes('north7.vilgard_sweep'));
  assert.ok(vilgard.abilities.includes('north7.vilgard_burst'));
  assert.equal(battle.content.encounters[northKe7Key].victoryEnemyId,undefined);
});

test('AoE that defeats both adds and crosses a boss floor reuses the two adjacent formation slots',()=>{
  const {battle,content}=battleFor(northKe7Hunts[0]);
  const [boss]=foes(battle);
  const hero=battle.actors.find(actor=>actor.team==='party');
  const id='test.brood_aoe';
  hero.abilities.push(id);
  content.abilities[id]={id,name:'Test AoE',target:'all_enemies',effects:[
    {type:'damage',damageType:'physical',element:'plain',multiplier:1,gearPower:1000000,unavoidable:true},
  ]};
  const cast={actorId:hero.id,abilityId:id,targetId:boss.id};
  aim(battle,hero);
  executeAction(battle,cast);
  assert.equal(boss.bossState.phase,2);
  assert.deepEqual(foes(battle).map(actor=>actor.formationSlot),[0,1,2]);
  const defeatedIds=foes(battle).slice(1).map(actor=>actor.id);

  aim(battle,hero);
  executeAction(battle,cast);
  assert.equal(boss.bossState.phase,3);
  assert.deepEqual(foes(battle).map(actor=>actor.formationSlot),[0,1,2]);
  assert.ok(defeatedIds.every(oldId=>battle.sourceActors.some(actor=>actor.id===oldId)));
  assert.deepEqual(splashEnemies(battle,hero,boss.id).map(actor=>actor.formationSlot),[0,1]);
});
