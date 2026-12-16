import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {createBattle,executeAction,activeActor,executeEnemyTurn,planAutoBattleTurn} from '../src/core/battle.js';
import {createArenaBattle} from '../src/core/arena.js';
import {farmLimit,createFarmSession,recordFarmResult,stopFarmSession,validateFarmTarget} from '../src/core/farm-session.js';
import {claimBattleReward} from '../src/core/economy.js';
import {seededRandom} from '../src/core/random.js';
const content=await loadContent();
test('farm accepts only 1–9999 integer runs and excludes Arena/session/story targets',()=>{
 for(const v of [1,10,999,1000,9999])assert.equal(farmLimit(v),v);for(const v of [0,-1,10000,1.5,NaN,Infinity,'10',null])assert.throws(()=>farmLimit(v));
 assert.throws(()=>validateFarmTarget(content,{kind:'arena'}));assert.throws(()=>validateFarmTarget(content,{kind:'dungeon',id:'unknown'}));
 const story=Object.values(content.encounters).find(e=>e.travelerStory);assert.throws(()=>validateFarmTarget(content,{kind:'quest',id:story.id}));
 validateFarmTarget(content,{kind:'quest',id:'forest_patrol'});validateFarmTarget(content,{kind:'dungeon',id:'gold_mine'});
});
test('farm counts rewards only after a committed victory, exactly once per owned battle',()=>{
 const s=createFarmSession({kind:'quest',id:'forest_patrol'},2,1),win={outcome:'victory',rewardClaimed:false,xpAwards:[{characterId:'arthur',accepted:40}]},before={coins:10,prismaFragments:0};
 assert.equal(recordFarmResult(s,1,win,before,{coins:60}),s);win.rewardClaimed=true;
 const once=recordFarmResult(s,1,win,before,{coins:60});assert.equal(once.completed,1);assert.equal(once.totals.coins,50);assert.equal(once.xp.arthur,40);assert.equal(once.enabled,true);assert.equal(recordFarmResult(once,1,win,before,{coins:999}),once);
 assert.equal(recordFarmResult(once,2,win,before,{coins:999}),once);
 const second=recordFarmResult({...once,sessionId:2},2,win,{coins:60,prismaFragments:0},{coins:60,prismaFragments:5});assert.equal(second.completed,2);assert.equal(second.wins,2);assert.equal(second.enabled,false);assert.deepEqual(second.totals,{coins:50,prismaFragments:5});assert.equal(second.xp.arthur,80);
});
test('a max-length farm accepts its last win exactly once and stops at 9999',()=>{
 const s={...createFarmSession({kind:'quest',id:'forest_patrol'},9999,10000),completed:9998,wins:9998};
 const win={outcome:'victory',rewardClaimed:true};
 const result=recordFarmResult(s,10000,win,{coins:0},{coins:50});
 assert.equal(result.completed,9999);
 assert.equal(result.wins,9999);
 assert.equal(result.enabled,false);
 assert.equal(result.totals.coins,50);
 assert.equal(recordFarmResult(result,10000,win,{coins:0},{coins:50}),result);
});
test('loss/draw stops repeat and awards no currency or XP; stop does not rewrite campaign',()=>{
 const s=createFarmSession({kind:'dungeon',id:'gold_mine'},999,3);
 for(const outcome of ['defeat','draw']){const n=recordFarmResult(s,3,{outcome}, {coins:10},{coins:999});assert.equal(n.enabled,false);assert.equal(n.completed,1);assert.deepEqual(n.totals,{});assert.deepEqual(n.xp,{});}
 const stopped=stopFarmSession(s);assert.equal(stopped.enabled,false);assert.equal(s.enabled,true);
});
test('PvE AI uses legal player commands without touching live RNG/state or adding PvP rules',()=>{
 const c=createGameSave(content),b=createBattle(content,c,'forest_patrol',seededRandom(7));
 while(activeActor(b)?.team==='enemy')executeEnemyTurn(b);
 let calls=0;const rng=b.random;b.random=()=>{calls++;return rng();};const before=JSON.stringify({...b,content:null,random:null});
 const cmd=planAutoBattleTurn(b);assert.ok(cmd);assert.equal(calls,0);assert.equal(JSON.stringify({...b,content:null,random:null}),before);assert.equal(b.arena,null);assert.equal(b.pvpRules,undefined);executeAction(b,cmd);assert.equal(b.events.some(e=>e.type==='pvp_soft_cap'),false);
 assert.equal(planAutoBattleTurn(createArenaBattle(content,c,'mirror',1)),null);
});
test('basic F2P auto battle finishes a real PvE quest and claims its normal rewards',()=>{
 const c=createGameSave(content);let b=createBattle(content,c,'goblin_forest_ambush',seededRandom(7));
 for(let i=0;i<300&&!b.outcome;i++){if(activeActor(b)?.team==='party')executeAction(b,planAutoBattleTurn(b));else executeEnemyTurn(b);}
 assert.equal(b.outcome,'victory');const next=claimBattleReward(c,b,content);assert.equal(b.rewardClaimed,true);assert.equal(next.victories,c.victories+1);assert.ok(next.unlockedCharacterIds.includes('kai'));
});

function selfBuffBattle(characterId){
 const campaign=createGameSave(content);
 campaign.unlockedCharacterIds.push(characterId);
 campaign.party=[characterId];
 campaign.partyPresets[0].slots=[characterId,null,null,null];
 const battle=createBattle(content,campaign,'forest_patrol',seededRandom(7));
 const enemies=battle.actors.filter(a=>a.team==='enemy');
 for(const enemy of enemies){
  enemy.hp=enemy.stats.maxHp=9000;
  enemy.stats.attack=enemy.stats.magic=0;
 }
 while(activeActor(battle)?.team==='enemy')executeEnemyTurn(battle);
 return {battle,actor:activeActor(battle),enemies};
}

test('Auto PvE sets up self buffs and modes before attacking durable enemies',()=>{
 for(const [characterId,setup,attack] of [
  ['siesta','siesta.howl','siesta.ravage'],
  ['skadi','skadi.preparation','skadi.deluge'],
  ['qilin','qilin.stance','qilin.seven'],
 ]){
  const {battle,actor}=selfBuffBattle(characterId);
  const rng=battle.random.getState();
  const before=structuredClone(battle.actors);
  const first=planAutoBattleTurn(battle);
  assert.equal(first.abilityId,setup);
  assert.equal(first.targetId,actor.id);
  assert.equal(battle.random.getState(),rng);
  assert.deepEqual(battle.actors,before);
  executeAction(battle,first);
  while(activeActor(battle)?.team==='enemy')executeEnemyTurn(battle);
  const second=planAutoBattleTurn(battle);
  assert.equal(second.abilityId,attack);
  executeAction(battle,second);
  assert.ok(battle.events.some(e=>e.type==='damage'&&e.sourceId===actor.id&&e.abilityId===attack));
 }
});

test('Auto PvE takes a finishing blow and respects a self buff’s MP cost and cooldown',()=>{
 const finish=selfBuffBattle('siesta');
 for(const enemy of finish.enemies)enemy.hp=1;
 executeAction(finish.battle,planAutoBattleTurn(finish.battle));
 assert.equal(finish.battle.outcome,'victory');

 const {battle,actor}=selfBuffBattle('siesta');
 actor.mp=0;
 assert.ok(planAutoBattleTurn(battle).abilityId.startsWith('$'));
 actor.mp=actor.stats.maxMp;
 actor.cooldowns['siesta.howl']=2;
 assert.equal(planAutoBattleTurn(battle).abilityId,'siesta.ravage');
});

function supportBattle(party){
 const save=createGameSave(content);
 save.party=[...party];
 save.partyPresets[0].slots=[...party];
 save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];
 const battle=createBattle(content,save,'forest_patrol',seededRandom(7));
 const unit=id=>battle.actors.find(a=>a.id===id);
 const enemies=battle.actors.filter(a=>a.team==='enemy');
 for(const enemy of enemies){
  enemy.hp=enemy.stats.maxHp=9000;
  enemy.stats.attack=enemy.stats.magic=45;
 }
 battle.queue=[...party,...enemies.map(a=>a.id)];
 battle.cursor=0;
 return {battle,unit};
}

test('offensive support gives Clara’s buff and Extra Turn to the damaging ally',()=>{
 const {battle,unit}=supportBattle(['clara','phyllis','iris','elaine']);
 unit('phyllis').stats.attack=120;
 const before=structuredClone(battle.actors);
 const plan=planAutoBattleTurn(battle,'balanced');
 assert.equal(plan.abilityId,'clara.expedition');
 assert.equal(plan.targetId,'phyllis');
 assert.deepEqual(battle.actors,before);
 executeAction(battle,plan);
 assert.ok(battle.extraTurnGrants.has('phyllis'));
 assert.ok(unit('phyllis').statuses.some(s=>s.id==='clara_expedition_stats'));
});

test('safe and all-in choose different legal actions for a defensive support on the same board',()=>{
 const {battle,unit}=supportBattle(['ruby','arthur','iris','garrek']);
 unit('ruby').stats.magic=45;
 unit('arthur').hp=65;
 const rng=battle.random.getState();
 const before=structuredClone(battle.actors);
 const safe=planAutoBattleTurn(battle,'safe'), balanced=planAutoBattleTurn(battle,'balanced');
 const allIn=planAutoBattleTurn(battle,'all_in');
 assert.equal(safe.abilityId,'ruby.inscription');
 assert.equal(balanced.abilityId,'ruby.inscription');
 assert.equal(allIn.abilityId,'ruby.silence');
 assert.deepEqual(planAutoBattleTurn(battle,'invalid'),balanced);
 assert.deepEqual(battle.actors,before);
 assert.equal(battle.random.getState(),rng);
 executeAction(battle,safe);
 assert.ok(unit('arthur').shield>0);
});

test('offensive support values a damaging mode that raises allies’ attack',()=>{
 const {battle,unit}=supportBattle(['aisha','noelle','flynn','iris']);
 const plan=planAutoBattleTurn(battle,'all_in');
 assert.equal(plan.abilityId,'aisha.workshop');
 executeAction(battle,plan);
 assert.ok(unit('aisha').activeMode);
 assert.ok(battle.events.some(e=>e.type==='damage'&&e.sourceId==='aisha'));
});
