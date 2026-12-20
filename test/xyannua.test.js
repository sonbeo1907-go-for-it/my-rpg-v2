import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,createBattle,executeAction,forecastBattleAction,getActor} from '../src/core/battle.js';
import {restoreChronicleBattle,snapshotChronicleBattle} from '../src/core/chronicle-combat.js';
import {seededRandom} from '../src/core/random.js';
import {battleStat} from '../src/core/stat-values.js';
import {criticalDamageMultiplier} from '../src/core/critical.js';
import {combatModeCountdown} from '../src/ui/combat-presentation.js';
import {skillPresentation} from '../src/ui/skill-copy.js';
import {skillScaling} from '../src/ui/skill-presentation.js';
import {coefficientFactor,skillRules} from '../src/core/skill-rules.js';

const content=await loadContent();
const mark='xyannua_thesis',buff='xyannua_principle',mode='original_language';
const analysis='xyannua.analysis',rebuttal='xyannua.rebuttal',theorem='xyannua.theorem';
const status=(actor,id)=>actor.statuses.find(entry=>entry.id===id);
const hits=(battle,id)=>battle.events.filter(event=>event.type==='damage'&&event.abilityId===id);

function setup(random=()=>.99,rank=1){
 const save=createGameSave(content);
 save.party=['xyannua',null,null,null];
 save.partyPresets[0].slots=[...save.party];
 save.unlockedCharacterIds.push('xyannua');
 save.characters.xyannua.skillRanks[theorem]=rank;
 const battle=createBattle(content,save,'forest_patrol',random);
 const actor=getActor(battle,'xyannua'),target=getActor(battle,'enemy_0'),other=getActor(battle,'enemy_1');
 for(const foe of battle.actors.filter(a=>a.team==='enemy')){
  foe.hp=foe.stats.maxHp=100000;
  foe.stats.resistance=100;
  if(foe.baseStats)foe.baseStats.resistance=100;
  foe.weaknesses=[];
 }
 function select(){
  battle.queue=[actor.id,...battle.actors.filter(a=>a!==actor&&a.hp>0).map(a=>a.id)];
  battle.cursor=0;
 }
 function cast(abilityId,to=target){
  select();
  executeAction(battle,{actorId:actor.id,abilityId,targetId:to.id});
  return hits(battle,abilityId);
 }
 function advanceTo(predicate){
  for(let i=0;i<50&&!predicate();i++){
   const unit=activeActor(battle);
   executeAction(battle,{actorId:unit.id,abilityId:'$defend',targetId:unit.id});
  }
  assert.ok(predicate());
 }
 return {battle,actor,target,other,cast,select,advanceTo};
}

test('Xyannua creates target-specific thesis stacks after damage and refreshes her capped MAG bonus',()=>{
 const {battle,actor,target,other,cast,advanceTo}=setup();
 assert.equal(cast(analysis)[0].amount,Math.floor(38*1.8-55));
 assert.equal(status(target,mark).stacks,2);
 assert.equal(status(other,mark),undefined);
 assert.equal(status(actor,buff).stacks,2);
 assert.equal(status(actor,buff).remaining,4);
 assert.equal(battleStat(content,actor,'magic'),38*1.4);
 const second=cast(analysis)[0].amount;
 assert.equal(second,Math.floor(38*1.4*1.8-55*.9));
 assert.equal(status(target,mark).stacks,4);
 cast(analysis,other);
 assert.equal(status(other,mark).stacks,2);
 assert.equal(battleStat(content,actor,'magic'),38*1.6);
 advanceTo(()=>activeActor(battle)===actor);
 executeAction(battle,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 assert.equal(status(actor,buff).remaining,3);
 cast(analysis);
 assert.equal(status(target,mark).stacks,6);
 assert.equal(status(actor,buff).remaining,4);
 cast(analysis);
 assert.equal(status(target,mark).stacks,6);
 assert.equal(status(actor,buff).stacks,3);
 for(let turn=0;turn<4;turn++){
  advanceTo(()=>activeActor(battle)===actor);
  executeAction(battle,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 }
 assert.equal(status(actor,buff),undefined);
 assert.equal(status(target,mark).stacks,6);
});

test('An old Chronicle checkpoint respects the three-stack MAG cap and retains the remaining timer',()=>{
 const {battle,actor,target,cast}=setup(seededRandom(31));
 cast(analysis);
 cast(analysis);
 cast(analysis);
 Object.assign(status(actor,buff),{stacks:6,remaining:2});
 const restored=restoreChronicleBattle(content,snapshotChronicleBattle(battle));
 const restoredActor=getActor(restored,actor.id);
 assert.equal(status(restoredActor,buff).stacks,3);
 assert.equal(status(restoredActor,buff).remaining,2);
 assert.equal(battleStat(content,restoredActor,'magic'),38*1.6);
 assert.equal(status(getActor(restored,target.id),mark).stacks,6);
});

test('Rebuttal reads the pre-cast stack count and starts a five-round mode after both hits and refreshes it only with enough stacks',()=>{
 const under=setup();
 under.cast(analysis);
 const damage=under.cast(rebuttal);
 assert.equal(damage.length,2);
 assert.equal(damage[0].amount,damage[1].amount);
 assert.equal(status(under.target,mark).stacks,4);
 assert.equal(status(under.target,'exposure_plain').stacks,3);
 assert.ok(!under.actor.activeMode);

 const {battle,actor,target,cast,advanceTo}=setup();
 cast(analysis);
 cast(analysis);
 const beforeMode=cast(rebuttal);
 assert.equal(beforeMode.length,2);
 assert.ok(beforeMode.every(hit=>!hit.weakness));
 assert.equal(actor.activeMode,mode);

 assert.equal(actor.modeExpiresAfterRound,5);
 assert.equal(combatModeCountdown(actor,battle.round).remaining,5);
 assert.equal(criticalDamageMultiplier(actor,content),1.8);
 const attack=cast(analysis);
 assert.equal(attack[0].weaknessMultiplier,2);
 assert.equal(status(target,'exposure_plain').stacks,2);
 assert.equal(combatModeCountdown(actor,battle.round).remaining,5);

 advanceTo(()=>battle.round===4&&activeActor(battle)===actor);
 assert.equal(combatModeCountdown(actor,battle.round).remaining,2);
 cast(rebuttal);
 assert.equal(actor.modeExpiresAfterRound,8);
 assert.equal(combatModeCountdown(actor,battle.round).remaining,5);
 assert.equal(criticalDamageMultiplier(actor,content),1.8);
 assert.ok(battle.events.some(event=>event.type==='mode_refresh'&&event.sourceId===actor.id));
 assert.ok(!battle.events.some(event=>event.type==='mode_exit'||event.type==='mode_enter'));

 advanceTo(()=>battle.round===7&&activeActor(battle)===actor);
 cast(rebuttal,getActor(battle,'enemy_1'));
 assert.equal(actor.modeExpiresAfterRound,8);
 advanceTo(()=>battle.round===8&&activeActor(battle)===actor);
 battle.extraTurnGrants.add(actor.id);
 battle.extraPhaseRequired=true;
 advanceTo(()=>battle.phase==='extra'&&activeActor(battle)===actor);
 assert.equal(combatModeCountdown(actor,battle.round).remaining,1);
 executeAction(battle,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 assert.equal(battle.round,9);
 assert.equal(combatModeCountdown(actor,battle.round),null);
});

test('Combat Mode countdown uses the authored clock and hides forms without a timer',()=>{
 const {actor}=setup();
 const fake={...actor,activeMode:'test',combatModes:{test:{name:'Dạng thử',lifetime:'turns',durationClock:'main_turn',durationTurns:4}},modeTurnsRemaining:2};
 assert.deepEqual(combatModeCountdown(fake,9),{remaining:2,fraction:.5,unit:'lượt chính',name:'Dạng thử',roundBased:false});
 fake.modeTurnsRemaining=0;
 assert.equal(combatModeCountdown(fake,9),null);
 fake.combatModes.test.lifetime='permanent';
 assert.equal(combatModeCountdown(fake,9),null);
 fake.combatModes.test.lifetime='resource';
 assert.equal(combatModeCountdown(fake,9),null);
});

test('An old three-turn mode is reloaded with the remaining duration and can refresh to five rounds',()=>{
 const {battle,actor,target,select}=setup(seededRandom(23));
 target.statuses.push({id:mark,stacks:4,remaining:null,sourceId:actor.id});
 actor.activeMode=mode;
 actor.combatModes[mode]={...actor.combatModes[mode],lifetime:'turns',durationTurns:3,durationClock:'main_turn'};
 actor.modeTurnsRemaining=2;
 select();
 const restored=restoreChronicleBattle(content,snapshotChronicleBattle(battle));
 const copy=getActor(restored,actor.id);
 assert.equal(copy.combatModes[mode].durationRounds,5);
 assert.equal(combatModeCountdown(copy,restored.round).remaining,2);
 assert.equal(copy.modeTurnsRemaining,undefined);
 executeAction(restored,{actorId:copy.id,abilityId:rebuttal,targetId:target.id});
 assert.equal(combatModeCountdown(copy,restored.round).remaining,5);
});

test('Final Theorem scales both coefficients with rank, pierces RES before spending and gains the full-stack crit chance',()=>{
 for(const rank of [1,3]){
  const {battle,actor,target,other,cast,select}=setup(()=>.2,rank);
  cast(analysis);
  cast(analysis);
  cast(analysis);
  cast(analysis,other);
  select();
  const command={actorId:actor.id,abilityId:theorem,targetId:target.id};
  const forecast=forecastBattleAction(battle,command);
  assert.equal(status(getActor(forecast,target.id),mark),undefined);
  assert.equal(status(target,mark).stacks,6);
  const mp=actor.mp;
  const [hit]=cast(theorem);
  const factor=coefficientFactor(rank,skillRules(content));
  const expected=Math.floor(Math.floor(38*1.6*(2.4+6*1.2)*factor-55*.7)*1.5);
  assert.equal(hit.amount,expected);
  assert.equal(hit.critical,true);
  assert.equal(actor.mp,mp-42);
  assert.equal(status(target,mark),undefined);
  assert.equal(status(other,mark).stacks,2);
  assert.equal(status(actor,buff).stacks,3);
  const damageIndex=battle.events.findIndex(event=>event.type==='damage'&&event.abilityId===theorem);
  assert.ok(battle.events.findIndex(event=>event.type==='status_consumed'&&event.statusId===mark)>damageIndex);
  assert.ok(skillPresentation(content.abilities[theorem],actor,content).facts.some(text=>text.includes('25%')));
  assert.ok(skillScaling(content.abilities[theorem],actor,content,{stacks:6}).some(text=>text.includes('Luận Chứng')));
 }
 const partial=setup(()=>.2);
 partial.cast(analysis);
 partial.cast(analysis);
 assert.ok(!partial.cast(theorem)[0].critical);
});
