import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,createBattle,executeAction,getActor} from '../src/core/battle.js';
import {combatTimeline} from '../src/ui/combat-timeline.js';

const content=await loadContent();

function setup(party){
 const save=createGameSave(content);
 save.party=party;
 save.partyPresets[0].slots=party;
 save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];
 const battle=createBattle(content,save,'forest_patrol',()=>.99);
 for(const enemy of battle.actors.filter(a=>a.team==='enemy')){
  enemy.hp=enemy.stats.maxHp=100000;
  enemy.stats.attack=enemy.stats.magic=enemy.stats.defense=enemy.stats.resistance=0;
  enemy.weaknesses=[];
 }
 return battle;
}

function cast(battle,actorId,abilityId,targetId='enemy_0'){
 battle.queue=[actorId,...battle.actors.filter(a=>a.id!==actorId&&a.hp>0).map(a=>a.id)];
 battle.cursor=0;
 executeAction(battle,{actorId,abilityId,targetId});
 return battle.events;
}

function advanceRound(battle){
 const round=battle.round;
 for(let i=0;i<40&&battle.round===round;i++){
  const actor=activeActor(battle);
  executeAction(battle,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 }
 assert.equal(battle.round,round+1);
 return battle.events;
}

function signatures(events,options){
 return combatTimeline(events,content,options).frames.filter(f=>f.kind==='signature');
}

test('Luna shares a petal signature for her two casts, with a separate aspect-colored round-end attack',()=>{
 for(const [first,second,element] of [['noelle','tywin','thunder'],['shashthi','bianca','earth'],['elsavetta','phyllis','dark'],['nicole','maria','fire']]){
  const b=setup(['luna',first,second,'iris']);
  assert.deepEqual(signatures(cast(b,'luna','luna.lament')).map(f=>f.presentation),['lunar_petals']);
  assert.deepEqual(signatures(cast(b,'luna','luna.promise')).map(f=>[f.presentation,Boolean(f.lunarBoon)]),[['lunar_petals',false],['lunar_petals',true]]);
  assert.ok(!signatures(cast(b,'luna','luna.song','luna')).some(f=>f.presentation.startsWith('lunar_')));
  cast(b,first,'$attack');
  cast(b,second,'$attack');
  const end=signatures(advanceRound(b)).filter(f=>f.sourceId==='luna');
  assert.deepEqual(end.map(f=>[f.presentation,f.element,f.area]),[['lunar_horizon',element,true]]);
 }
});

test('Shashthi and Elsavetta get their signature only on their own beginning-round damage',()=>{
 const harvest=setup(['shashthi','arthur','bianca','iris']);
 assert.ok(!signatures(cast(harvest,'shashthi','shashthi.harvest')).length);
 assert.deepEqual(signatures(advanceRound(harvest)).filter(f=>f.sourceId==='shashthi').map(f=>f.presentation),['lunar_rite']);

 const vigil=setup(['elsavetta','phyllis','arthur','iris']);
 cast(vigil,'phyllis','$attack');
 cast(vigil,'arthur','$attack');
 assert.ok(!signatures(cast(vigil,'elsavetta','elsavetta.song')).length);
 const effects=signatures(advanceRound(vigil));
 assert.deepEqual(effects.filter(f=>f.sourceId==='elsavetta').map(f=>[f.presentation,f.abilityId]),[['lunar_lantern','elsavetta.dawn']]);
 assert.ok(effects.some(f=>f.commanderId==='elsavetta'&&f.presentation==='moonlight_song'));
});

test('Bianca and Phyllis animate one beat per actual commanded hit and keep reduced motion static',()=>{
 for(const [actor,opener,ability,presentation,resource,area] of [
  ['bianca','shashthi','bianca.harvest','lunar_wax','harvest_credit',false],
  ['phyllis','arthur','phyllis.requiem','lunar_vigil','watch_mark',true],
 ]){
  const b=setup([actor,opener,'luna','iris']);
  assert.ok(!signatures(cast(b,actor,ability)).length);
  getActor(b,actor).cooldowns={};
  cast(b,opener,'$attack');
  cast(b,actor,'$attack');
  getActor(b,actor).resourceValues[resource]=3;
  const events=cast(b,actor,ability,'enemy_1');
  const {frames}=combatTimeline(events,content);
  const beats=frames.filter(f=>f.kind==='signature');
  assert.deepEqual(beats.map(f=>[f.presentation,f.area,f.hitIndex,f.commanderId]),[0,1,2].map(i=>[presentation,area,i,actor]));
  assert.ok(beats[0].at<beats[1].at&&beats[1].at<beats[2].at);
  for(const beat of beats){
   assert.ok(frames.filter(f=>f.kind==='hurt'&&f.sourceId===beat.sourceId&&f.hitIndex===beat.hitIndex).every(f=>f.at===beat.at));
   if(!area)assert.equal(beat.targetId,'enemy_1');
  }
  assert.deepEqual(signatures(events,{reduced:true}).map(f=>[f.presentation,f.at]),[[presentation,0]]);
  const fast=signatures(events,{speed:'fast'});
  assert.ok(fast[2].at-fast[0].at<beats[2].at-beats[0].at);
 }
});

test('Maria’s eclipse has a later same-target command only if the opener leaves the target alive',()=>{
 const b=setup(['maria','nicole','tywin','iris']);
 cast(b,'maria','$attack');
 cast(b,'nicole','$attack');
 advanceRound(b);
 const effects=signatures(cast(b,'maria','maria.judgment','enemy_1'));
 assert.deepEqual(effects.map(f=>[f.presentation,f.targetId,f.commanderId]),[['lunar_sin','enemy_1',undefined],['lunar_sin','enemy_1','maria']]);
 assert.ok(effects[1].at>effects[0].at);

 getActor(b,'maria').mp=200;
 getActor(b,'enemy_0').hp=1;
 assert.deepEqual(signatures(cast(b,'maria','maria.judgment')).map(f=>f.sourceId),['maria']);
});
