import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createBattle,activeActor,executeAction,forecastBattleAction} from '../src/core/battle.js';
import {createGameSave} from '../src/core/game-save.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';
import {battleStat} from '../src/core/stat-values.js';
import {combatTimeline} from '../src/ui/combat-timeline.js';
import {skillPresentation} from '../src/ui/skill-copy.js';

const content=await loadContent();
const arc='nikola.arc',coil='nikola.coil',dawn='nikola.dawn';
const hits=events=>events.filter(e=>e.type==='damage');
function setup(){
 const save=createGameSave(content);
 save.party=['nikola',null,null,null];
 save.partyPresets[0].slots=[...save.party];
 save.unlockedCharacterIds.push('nikola');
 const battle=createBattle(content,save,'forest_patrol',()=>.98);
 const actor=battle.actors.find(a=>a.id==='nikola');
 for(const foe of battle.actors.filter(a=>a.team==='enemy')){
  foe.hp=foe.stats.maxHp=5000;
  foe.weaknesses=[];
 }
 function turn(){
  for(let i=0;i<10;i++){
   const unit=activeActor(battle);
   if(unit===actor)return;
   executeAction(battle,{actorId:unit.id,abilityId:'$defend',targetId:unit.id});
  }
  assert.fail('Nikola never acts');
 }
 function cast(abilityId,targetId='enemy_1'){
  turn();
  executeAction(battle,{actorId:actor.id,abilityId,targetId});
  return battle.events.filter(e=>e.abilityId===abilityId);
 }
 turn();
 return {actor,battle,cast,turn};
}

test('Nikola alternates once per shared round, including across an extra turn and forecast',()=>{
 const {actor,battle,cast,turn}=setup();
 assert.equal(actor.activeMode,'convergence');
 assert.equal(battleStat(content,actor,'magic'),40.25);
 const cached=resolveRankedAbility(content,actor,arc);
 assert.equal(cached.effects[0].multiplier,3.2);
 battle.extraTurnGrants.add(actor.id);
 battle.extraPhaseRequired=true;
 assert.deepEqual(hits(cast(arc)).map(e=>e.targetId),['enemy_1']);
 turn();
 assert.equal(battle.phase,'extra');
 assert.equal(actor.activeMode,'convergence');
 assert.equal(hits(cast('$attack')).length,1);
 turn();
 assert.equal(battle.round,2);
 assert.equal(actor.activeMode,'dispersion');
 const split=resolveRankedAbility(content,actor,cached);
 assert.equal(split.target,'all_enemies');
 assert.equal(split.effects[0].primaryMultiplier,2);
 assert.equal(split.effects[0].multiplier,.8);
 assert.equal(hits(cast('$attack')).length,1);
 turn();
 assert.equal(battle.round,3);
 assert.equal(actor.activeMode,'convergence');
 assert.equal(resolveRankedAbility(content,actor,split).target,'enemy');
 const command={actorId:actor.id,abilityId:dawn,targetId:'enemy_1'};
 const preview=forecastBattleAction(battle,command);
 assert.equal(actor.mp,144);
 assert.ok(Math.abs(resolveRankedAbility(content,actor,dawn).effects[0].multiplier-11.52)<1e-8);
 assert.deepEqual(hits(cast(dawn)).map(e=>e.amount),hits(preview.events).filter(e=>e.abilityId===dawn).map(e=>e.amount));
 assert.equal(actor.mp,126);
});

test('Resonance increases base MAG for five main turns. Dispersion uses the chosen primary and individual RES',()=>{
 const {actor,battle,cast,turn}=setup();
 const charge=cast(coil,actor.id);
 assert.equal(combatTimeline(charge,content).frames.find(f=>f.kind==='signature').targetId,actor.id);
 assert.equal(actor.mp,140);
 const remaining=()=>actor.statuses.find(s=>s.id==='nikola_resonance')?.remaining;
 assert.equal(remaining(),5);
 assert.ok(Math.abs(battleStat(content,actor,'magic')-57.5)<1e-8);
 turn();
 assert.ok(skillPresentation(content.abilities[dawn],actor,content).facts.some(line=>line.includes('720%')&&line.includes('288%')));
 const ranked=resolveRankedAbility(content,actor,dawn,3).effects[0];
 assert.ok(ranked.rankDamageFactor>1);
 assert.ok(Math.abs(ranked.multiplier/ranked.primaryMultiplier-.4)<1e-8);
 const foes=battle.actors.filter(a=>a.team==='enemy');
 for(const [i,foe] of foes.entries()){
  foe.stats.resistance=i===2?100:10;
  if(foe.baseStats)foe.baseStats.resistance=foe.stats.resistance;
  foe.statuses=[];
 }
 const events=cast(dawn);
 const damage=hits(events).map(e=>e.amount);
 assert.equal(damage.length,3);
 assert.ok(damage[1]>damage[0]&&damage[0]>damage[2]);
 assert.equal(actor.mp,122);
 assert.equal(remaining(),4);
 const normal=combatTimeline(events,content);
 const beams=normal.frames.filter(f=>f.kind==='signature');
 assert.deepEqual(beams.map(f=>f.presentation),['nikola_dawn','nikola_ray','nikola_ray']);
 assert.equal(beams[0].targetId,'enemy_1');
 assert.ok(beams[1].at>beams[0].at);
 assert.ok(combatTimeline(events,content,{speed:'fast'}).duration<normal.duration);
 assert.ok(combatTimeline(events,content,{reduced:true}).frames.every(f=>f.at===0));
 for(let i=0;i<4;i++)cast(arc);
 turn();
 assert.equal(remaining(),undefined);
 assert.equal(battleStat(content,actor,'magic'),40.25);
});
