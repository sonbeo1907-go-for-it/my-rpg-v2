import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,forecastBattleAction,createBattle,executeAction,getActor,abilityAvailability} from '../src/core/battle.js';
import {battleStat,battleBaseStat} from '../src/core/stat-values.js';
import {criticalDamageMultiplier} from '../src/core/critical.js';
import {skillDamageBonus} from '../src/core/damage-amplification.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';
import {skillPresentation,passivePresentation} from '../src/ui/skill-copy.js';

const content=await loadContent();
function setup(...allies){
  const save=createGameSave(content);
  const party=['elma',...allies];
  save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];
  save.party=[...party];while(save.party.length<4)save.party.push(null);
  save.partyPresets[0].slots=[...save.party];
  const b=createBattle(content,save,'forest_patrol',()=>.99);
  const foes=b.actors.filter(a=>a.team==='enemy');
  for(const foe of foes){
    foe.hp=foe.stats.maxHp=100000;
    for(const stats of [foe.stats,foe.baseStats].filter(Boolean)){
      stats.resistance=0;
      stats.attack=stats.magic=1;
    }
    foe.weaknesses=[];
  }
  const elma=getActor(b,'elma');
  function cast(id,abilityId,target=foes[0]){
    b.queue=[id,...b.actors.filter(a=>a.id!==id&&a.hp>0).map(a=>a.id)];
    b.cursor=0;
    executeAction(b,{actorId:id,abilityId,targetId:target.id});
    return b.events.filter(e=>e.type==='reaction'&&e.abilityId==='elma.echo').length;
  }
  function until(round){
    for(let i=0;i<80&&b.round<round;i++){
      const actor=activeActor(b);
      const enemy=actor.team==='enemy';
      executeAction(b,{actorId:actor.id,abilityId:enemy?'$attack':'$defend',targetId:enemy?elma.id:actor.id});
    }
    assert.equal(b.round,round);
  }
  return {b,foes,elma,cast,until,charge:()=>elma.resourceValues.elma_charge};
}

test('Elma echoes the skill and Yukino follow-up separately, with one shared limit per round',()=>{
  const {b,foes,elma,cast,until,charge}=setup('senya','yukino','arthur');
  assert.equal(cast('senya','$attack'),0);
  assert.equal(cast('senya','senya.hunt',getActor(b,'senya')),2);
  assert.equal(charge(),2);
  assert.equal(elma.mp,120);
  for(const foe of foes){
    const hits=b.events.filter(e=>e.type==='damage'&&e.sourceId===elma.id&&e.targetId===foe.id);
    assert.deepEqual(hits.map(e=>e.amount),[46,46]);
  }
  assert.equal(cast('arthur',getActor(b,'arthur').abilities[0]),0);
  assert.equal(charge(),2);
  until(2);
  assert.equal(cast('elma','elma.induction'),0);
  assert.equal(charge(),4);
  assert.equal(cast('arthur','arthur.light_slash'),1);
  assert.equal(charge(),4);
  assert.equal(b.pendingAllySkillFollowUps,undefined);
});

test('Elma can spend 10 MP for Circuit below threshold and still debuff with Discharge',()=>{
  const {b,foes,elma,cast,charge}=setup();
  cast('elma','elma.induction');
  assert.equal(charge(),2);
  cast('elma','elma.circuit');
  assert.equal(elma.mp,95);
  assert.equal(charge(),2);
  assert.ok(!elma.activeMode);
  assert.equal(abilityAvailability(b,elma,content.abilities['elma.circuit']).ok,false);
  cast('elma','elma.discharge');
  for(const foe of foes)assert.equal(foe.statuses.find(s=>s.id==='elma_res_down')?.remaining,4);
  assert.equal(elma.mp,87);
});

test('Overcharge starts after Circuit, changes both skills, blocks echoes and expires after four rounds',()=>{
  const {b,foes,elma,cast,until,charge}=setup('senya','yukino');
  const senya=getActor(b,'senya');
  cast('senya','senya.hunt',senya);
  cast('elma','elma.induction');
  assert.equal(charge(),4);
  const before=foes[0].hp;
  cast('elma','elma.circuit');
  assert.equal(before-foes[0].hp,57);
  assert.equal(charge(),0);
  assert.equal(elma.activeMode,'overcharge');
  assert.equal(elma.modeExpiresAfterRound,4);
  assert.equal(battleBaseStat(content,elma,'magic'),60);
  assert.equal(battleStat(content,elma,'magic'),102);
  assert.equal(criticalDamageMultiplier(elma,content),2);
  assert.equal(skillDamageBonus(content,elma,foes[0],false,'magical',[],{id:'$attack'}),0);
  until(2);
  assert.equal(cast('senya','senya.slash'),0);
  const hp=foes[0].hp;
  cast('elma','elma.discharge');
  assert.equal(hp-foes[0].hp,Math.floor(102*1.8*1.4));
  assert.ok(foes.every(f=>!f.statuses.some(s=>s.id==='elma_res_down')));
  until(3);
  const next=foes[0].hp;
  cast('elma','elma.induction');
  assert.equal(next-foes[0].hp,Math.floor(102*2.5*1.4));
  assert.equal(charge(),0);
  until(4);
  assert.equal(elma.activeMode,'overcharge');
  cast('elma','elma.circuit');
  assert.equal(elma.modeExpiresAfterRound,4);
  until(5);
  assert.ok(!elma.activeMode);
  assert.equal(battleStat(content,elma,'magic'),38.4);
  assert.equal(criticalDamageMultiplier(elma,content),1.5);
  assert.equal(cast('senya','senya.hunt',senya),2);
});

test('Elma previews show MAG variants, fixed echo and rank scaling for both forms',()=>{
  const {elma}=setup();
  const facts=passivePresentation(elma,content).facts.join(' ');
  assert.match(facts,/120% MAG/);
  for(const [id,multiplier] of [['elma.discharge',1.8],['elma.induction',2.5]]){
    const skill=content.abilities[id];
    assert.ok(skillPresentation(skill,elma,content).facts.join(' ').includes(multiplier*100+'% MAG'));
    const base=resolveRankedAbility(content,elma,skill,5);
    const variant=resolveRankedAbility(content,{...elma,activeMode:'overcharge'},base,5);
    assert.equal(variant.effects[0].multiplier,multiplier);
    assert.equal(variant.effects.length,1);
    assert.ok(variant.effects[0].rankDamageFactor>1);
    assert.equal(variant.effects[0].rankDamageFactor,base.effects[0].rankDamageFactor);
  }
});

test('Entry reactions and Extra Turns share the same round budget, independent of AI forecasts',()=>{
  const {b,elma,charge}=setup('lionel','arthur','magaret');
  assert.equal(charge(),1);
  let extra=false;
  for(let i=0;i<12&&b.round===1;i++){
    const actor=activeActor(b);
    let command={actorId:actor.id,abilityId:'$defend',targetId:actor.id};
    if(actor.id==='lionel'){
      command={actorId:actor.id,abilityId:'lionel.encore',targetId:'arthur'};
      const trial=forecastBattleAction(b,command);
      assert.equal(getActor(trial,elma.id).resourceValues.elma_charge,2);
      assert.equal(charge(),1);
    }
    if(b.phase==='extra'&&actor.id==='arthur'){
      extra=true;
      command={actorId:'arthur',abilityId:'arthur.light_slash',targetId:'enemy_0'};
    }
    executeAction(b,command);
  }
  assert.ok(extra);
  assert.equal(b.round,2);
  assert.equal(charge(),2);
});
