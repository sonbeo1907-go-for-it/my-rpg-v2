import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave,decodeGameSave} from '../src/core/game-save.js';
import {activeActor,abilityAvailability,createBattle,executeAction,getActor} from '../src/core/battle.js';
import {battleMaxMp,battleStat} from '../src/core/stat-values.js';
import {skillPresentation} from '../src/ui/skill-copy.js';
import {validateContent} from '../src/core/content.js';

const original=await loadContent();
const party=['ruby','arthur','elaine','fiona'];

function setup(){
  const content=structuredClone(original);
  const save=createGameSave(content);
  save.party=party;
  save.partyPresets[0].slots=[...party];
  save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];
  const battle=createBattle(content,save,'forest_patrol',()=>.99,{enemyLevel:1});
  for(const enemy of battle.actors.filter(a=>a.team==='enemy')){
    enemy.hp=enemy.stats.maxHp=100000;
    enemy.weaknesses=[];
    enemy.damageTypeWeaknesses=[];
  }
  return {content,battle,ruby:getActor(battle,'ruby'),arthur:getActor(battle,'arthur'),elaine:getActor(battle,'elaine'),fiona:getActor(battle,'fiona'),enemy:getActor(battle,'enemy_0')};
}

function cast(battle,actor,abilityId,target=actor){
  battle.queue=[actor.id,...battle.actors.filter(a=>a!==actor&&a.hp>0).map(a=>a.id)];
  battle.cursor=0;
  executeAction(battle,{actorId:actor.id,abilityId,targetId:target.id});
  return battle.events;
}

function advanceRound(battle){
  const round=battle.round, events=[];
  for(let i=0;i<20&&battle.round===round;i++){
    const actor=activeActor(battle);
    const enemy=battle.actors.find(a=>a.team==='enemy'&&a.hp>0);
    const guard=actor.team==='enemy';
    executeAction(battle,{actorId:actor.id,abilityId:guard?'$defend':'$attack',targetId:guard?actor.id:enemy.id});
    events.push(...battle.events);
  }
  assert.equal(battle.round,round+1);
  return events;
}

test('Ruby has official acquisition, save compatibility and a localized mode tooltip',()=>{
  assert.deepEqual(validateContent(original),[]);
  assert.ok(original.banners.standard.characterPool.includes('ruby'));
  const save=createGameSave(original);
  delete save.characters.ruby;
  const restored=decodeGameSave(encodeGameSave(save,original),original);
  assert.equal(restored.characters.ruby.level,1);
  assert.ok(!restored.unlockedCharacterIds.includes('ruby'));
  const ruby=original.characters.ruby;
  const {facts}=skillPresentation(original.abilities['ruby.lexicon'],ruby,original);
  assert.ok(facts.some(f=>f.includes('Khắc Văn Hộ Bích')));
  assert.ok(facts.some(f=>f.includes('ít hơn 20%')));
});

test('ordinary skill shields everyone and raises MP capacity without filling it; attacks reduce ATK and MAG',()=>{
  const {battle,content,ruby,arthur,enemy}=setup();
  arthur.mp=17;
  cast(battle,ruby,'ruby.inscription');
  assert.equal(arthur.shield,45);
  assert.equal(battleMaxMp(content,arthur),48);
  assert.equal(arthur.mp,17);
  assert.equal(ruby.mp,165);
  cast(battle,ruby,'ruby.silence',enemy);
  for(const target of battle.actors.filter(a=>a.team==='enemy')){
    const reduction=target.statuses.find(s=>s.id==='ruby_silence');
    assert.equal(reduction.remaining,3);
    assert.ok(Math.abs(battleStat(content,target,'attack')-target.stats.attack*.8)<1e-9);
    assert.ok(Math.abs(battleStat(content,target,'magic')-target.stats.magic*.8)<1e-9);
  }
});

test('Ruby recovers MP for any shield bearer and doubles only strictly below half MP',()=>{
  const {battle,content,ruby,arthur,elaine,fiona}=setup();
  for(const ally of [ruby,arthur,elaine]){
    ally.shield=100;
    ally.shieldSourceId=elaine.id;
  }
  ruby.mp=179;
  arthur.mp=19;
  const elaineMax=battleMaxMp(content,elaine);
  elaine.mp=elaineMax/2;
  fiona.mp=0;
  const recovered=Object.fromEntries(advanceRound(battle).filter(e=>e.type==='mp_restore'&&e.sourceId==='ruby').map(e=>[e.targetId,e.amount]));
  assert.deepEqual(recovered,{ruby:1,arthur:7,elaine:Math.ceil(elaineMax*.08)});
  assert.equal(fiona.mp,0);
  assert.equal(ruby.procRounds.shielded_round_mp,2);
});

test('Ruby mode follows the round clock and ranked shield pulse resolves before MP recovery',()=>{
  const {battle,content,ruby,arthur}=setup();
  ruby.skillRanks={'ruby.inscription':3};
  const opener=cast(battle,ruby,'ruby.lexicon');
  assert.equal(ruby.mp,140);
  assert.equal(battleStat(content,ruby,'resistance'),28*1.4);
  assert.equal(ruby.modeExpiresAfterRound,4);
  assert.ok(!opener.some(e=>e.abilityId==='ruby.inscription'));
  ruby.mp=80;
  arthur.mp=20;
  let pulses=0;
  for(let round=2;round<=4;round++){
    const events=advanceRound(battle);
    const reactions=events.filter(e=>e.type==='reaction'&&e.abilityId==='ruby.inscription');
    assert.equal(reactions.length,1);
    pulses+=reactions.length;
    assert.equal(arthur.shield,76);
    assert.equal(ruby.cooldowns['ruby.inscription'],undefined);
    if(round===2){
      assert.equal(arthur.mp,28);
      assert.equal(ruby.mp,116);
      assert.ok(events.findIndex(e=>e===reactions[0])<events.findIndex(e=>e.type==='mp_restore'&&e.sourceId==='ruby'));
    }
  }
  const after=advanceRound(battle);
  assert.equal(pulses,3);
  assert.equal(ruby.activeMode,undefined);
  assert.ok(!after.some(e=>e.type==='reaction'&&e.abilityId==='ruby.inscription'));
  assert.equal(abilityAvailability(battle,ruby,content.abilities['ruby.lexicon']).ok,false);
  advanceRound(battle);
  assert.equal(abilityAvailability(battle,ruby,content.abilities['ruby.lexicon']).ok,true);
});

test('shield protection reduces only the shield portion and stops when Ruby falls',()=>{
  const {battle,content,ruby,arthur,enemy}=setup();
  content.abilities['test.ruby_hit']={id:'test.ruby_hit',name:'Đòn thử',target:'enemy',effects:[{type:'damage',damageType:'physical',element:'plain',multiplier:1}],growthProfile:'fixed'};
  enemy.abilities.push('test.ruby_hit');
  enemy.stats.attack=100;
  if(enemy.baseStats)enemy.baseStats.attack=100;
  arthur.stats.defense=0;
  if(arthur.baseStats)arthur.baseStats.defense=0;
  arthur.hp=arthur.stats.maxHp=1000;
  cast(battle,ruby,'ruby.lexicon');
  const damageAtShield=shield=>{
    arthur.shield=shield;
    return cast(battle,enemy,'test.ruby_hit',arthur).find(e=>e.type==='damage'&&e.targetId==='arthur');
  };
  const results=[damageAtShield(100),damageAtShield(40),damageAtShield(0)];
  assert.deepEqual(results.map(({absorbed,amount})=>[absorbed,amount]),[[80,0],[40,50],[0,100]]);
  ruby.hp=0;
  const unguarded=damageAtShield(100);
  assert.equal(unguarded.absorbed,100);
  assert.equal(unguarded.amount,0);
  arthur.mp=0;
  const events=advanceRound(battle);
  assert.ok(!events.some(e=>e.sourceId==='ruby'&&(e.type==='mp_restore'||e.abilityId==='ruby.inscription')));
});
