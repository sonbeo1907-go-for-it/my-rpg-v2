import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,createBattle,executeAction,forecastBattleAction,getActor} from '../src/core/battle.js';
import {createArenaBattle} from '../src/core/arena.js';
import {baseStatValue} from '../src/core/combat-math.js';
import {battlePresentation} from '../src/core/combat-modes.js';
import {criticalChance,criticalDamageMultiplier} from '../src/core/critical.js';
import {resolveCombatTargets} from '../src/ui/combat-presentation.js';

const content=await loadContent();
const party=['robina','hildegard','arthur','iris'];
function save(c){
 const s=createGameSave(c);
 s.party=[...party];s.partyPresets[0].slots=[...party];
 s.unlockedCharacterIds=[...new Set([...s.unlockedCharacterIds,...party])];
 return s;
}
function setup({roll=.99,arena=false}={}){
 const c=structuredClone(content),s=save(c);
 const b=arena?createArenaBattle(c,s,'mirror',17):createBattle(c,s,'forest_patrol',()=>roll);
 b.random=()=>roll;
 for(const actor of b.actors.filter(a=>a.team==='enemy')){
  actor.stats.maxHp=actor.hp=10000;actor.weaknesses=[];actor.statuses=[];
 }
 const robina=b.actors.find(a=>a.team==='party'&&a.definitionId==='robina');
 const hildegard=b.actors.find(a=>a.team==='party'&&a.definitionId==='hildegard');
 return {b,c,robina,hildegard,enemy:b.actors.find(a=>a.team==='enemy')};
}
function forceActor(b,actor,phase='main'){
 b.queue=[actor.id,...b.actors.filter(a=>a!==actor&&a.hp>0).map(a=>a.id)];
 b.cursor=0;b.phase=phase;
}
function cast(b,actor,abilityId,targetId=actor.id,allyTargetId,phase){
 forceActor(b,actor,phase);
 executeAction(b,{actorId:actor.id,abilityId,targetId,allyTargetId});
}
function advanceRound(b){
 const r=b.round;
 for(let i=0;i<20&&r===b.round&&!b.outcome;i++){
  const a=activeActor(b);
  executeAction(b,{actorId:a.id,abilityId:'$defend',targetId:a.id});
 }
 assert.equal(b.round,r+1);
}
const statuses=(actor,id)=>actor.statuses.filter(s=>s.id===id);

test('Robina and Hildegard are official summons with distinct release IDs',()=>{
 assert.equal(content.characters.robina.releaseId,129);
 assert.equal(content.characters.hildegard.releaseId,130);
 assert.ok(Object.values(content.banners).some(b=>['robina','hildegard'].every(id=>b.characterPool.includes(id))));
});

test('Robina raises team Crit damage and restores MP once per allied action, twice per shared round',()=>{
 const {b,c,robina,hildegard,enemy}=setup({roll:0});
 hildegard.mp=0;robina.mp=0;
 enemy.weaknesses=['wind'];
 hildegard.basicAttack=[{type:'damage',damageType:'physical',element:'wind',multiplier:.6,hits:3}];
 assert.equal(criticalDamageMultiplier(hildegard,c),1.62);
 assert.equal(criticalDamageMultiplier(enemy,c),1.5);
 for(const [n,phase]of [[1,'main'],[2,'extra'],[2,'extra']]){
  cast(b,hildegard,'$attack',enemy.id,undefined,phase);
  assert.equal(robina.mp,11*n);
  assert.equal(hildegard.mp,9*n);
  assert.equal(b.events.filter(e=>e.type==='damage'&&e.sourceId===hildegard.id&&e.critical).length,3);
 }
 robina.basicAttack=[{type:'damage',damageType:'physical',element:'wind',multiplier:1}];
 advanceRound(b);
 cast(b,robina,'$attack',enemy.id);
 assert.equal(robina.mp,22+6);
 cast(b,hildegard,'$attack',enemy.id);
 assert.equal(robina.mp,39);
});

test('Robina chooses two distinct sides for exposure and preserves the three amp uses',()=>{
 const {b,c,robina,hildegard,enemy}=setup();
 const key=c.abilities['robina.key'];
 const targets=resolveCombatTargets(b,robina,key,{allyId:hildegard.id,enemyId:enemy.id});
 assert.equal(targets.allyId,hildegard.id);
 assert.equal(targets.targetId,enemy.id);
 forceActor(b,robina);
 assert.throws(()=>executeAction(b,{actorId:robina.id,abilityId:key.id,targetId:enemy.id,allyTargetId:enemy.id}),/đồng đội/);
 const trial=forecastBattleAction(b,{actorId:robina.id,abilityId:key.id,targetId:enemy.id,allyTargetId:hildegard.id});
 assert.equal(statuses(getActor(trial,enemy.id),'exposure_wind')[0]?.stacks,2);
 assert.equal(statuses(enemy,'exposure_wind').length,0);
 cast(b,robina,key.id,enemy.id,hildegard.id);
 assert.equal(statuses(enemy,'exposure_wind')[0]?.stacks,2);
 cast(b,robina,'robina.encore',hildegard.id);
 assert.equal(statuses(hildegard,'robina_encore')[0]?.charges,3);
 for(const n of [2,1,0]){
  cast(b,hildegard,'$attack',enemy.id);
  assert.equal(statuses(hildegard,'robina_encore')[0]?.charges??0,n);
 }
});

test('Robina stage applies both stat curves, pulses at later round starts and ends after five rounds',()=>{
 const {b,c,robina,hildegard,enemy}=setup();
 const attack=baseStatValue(hildegard,'attack'),magic=baseStatValue(hildegard,'magic');
 hildegard.hp=40;
 cast(b,robina,'robina.stage');
 assert.equal(robina.activeMode,'capital_stage');
 const stage=battlePresentation(b.actors);
 assert.equal(stage.background,'/art/robina-stage.svg');
 assert.equal(stage.music,'robina_song');
 assert.deepEqual(c.music[stage.music].tracks,['/bgm/robina_song.mp3']);
 assert.equal(hildegard.hp,40);
 assert.equal(baseStatValue(hildegard,'attack'),attack+12);
 assert.equal(baseStatValue(hildegard,'magic'),magic+12);
 assert.equal(criticalChance(hildegard,false,c),Math.max(attack+12,magic+12)/150);
 assert.equal(criticalChance(enemy,false,c),0);
 advanceRound(b);
 assert.equal(hildegard.hp,100);
 assert.equal(statuses(hildegard,'robina_stage_guard')[0]?.expiresAfterRound,b.round);
 while(b.round<=5)advanceRound(b);
 assert.equal(robina.activeMode,undefined);
 assert.equal(battlePresentation(b.actors),null);
 assert.equal(baseStatValue(hildegard,'attack'),attack);
 assert.equal(criticalChance(hildegard,false,c),0);
 assert.equal(statuses(hildegard,'robina_stage_guard').length,0);
});

test('Robina uses the local mode display in the Arena',()=>{
 const {b,robina}=setup({arena:true});
 cast(b,robina,'robina.stage');
 assert.equal(robina.activeMode,'capital_stage');
 assert.equal(robina.combatModes.capital_stage.presentationScope,'none');
 assert.equal(battlePresentation(b.actors),null);
});

test('Hildegard shields from ATK and grants an extra turn; boss immunity survives her ATK stun',()=>{
 const {b,c,hildegard,enemy}=setup({roll:0});
 cast(b,hildegard,'hildegard.vanguard');
 assert.equal(hildegard.shield,48);
 assert.ok(b.extraTurnGrants.has(hildegard.id));
 cast(b,hildegard,'hildegard.gale',enemy.id);
 for(const t of b.actors.filter(a=>a.team==='enemy'))assert.equal(statuses(t,'hildegard_gale')[0]?.remaining,2);
 enemy.controlImmunities=['stun'];
 cast(b,hildegard,'hildegard.breakthrough',enemy.id);
 assert.equal(statuses(enemy,'stunned').length,0);
 for(const t of b.actors.filter(a=>a.team==='enemy'&&a!==enemy))assert.equal(statuses(t,'stunned')[0]?.remaining,1);
 assert.equal(c.abilities['hildegard.breakthrough'].effects[0].onHitStatus.chanceScaling.cap,.8);
});

test('Hildegard blocks dodge and support counters in the real Arena only',()=>{
 for(const arena of [false,true]){
  const {b,c,hildegard,enemy}=setup({roll:0,arena});
  enemy.passive=structuredClone(c.characters.chelsea.passive);
  enemy.stats.speed=100;enemy.baseStats={...enemy.stats};
  cast(b,hildegard,'$attack',enemy.id);
  assert.ok(b.events.some(e=>e.type==='dodge'&&e.targetId===enemy.id));
  assert.equal(b.events.some(e=>e.kind==='counter'&&e.sourceId===enemy.id),!arena);
  enemy.passive=structuredClone(c.characters.cerise.passive);
  cast(b,hildegard,'hildegard.vanguard');
  assert.equal(b.events.some(e=>e.kind==='counter'&&e.sourceId===enemy.id),!arena);
 }
});
