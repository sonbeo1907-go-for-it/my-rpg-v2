import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,abilityAvailability,createBattle,executeAction,getActor} from '../src/core/battle.js';
import {criticalChance,criticalDamageMultiplier} from '../src/core/critical.js';
import {battleBaseStat,battleStat,battleMaxMp} from '../src/core/stat-values.js';
import {skillCost} from '../src/ui/skill-presentation.js';
import {skillPresentation} from '../src/ui/skill-copy.js';
import {mpCost,mpPaymentCap} from '../src/core/conditional-combat.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';

const content=await loadContent();

function setup(party,options={},gearEffects=[]){
  const save=createGameSave(content);
  save.party=party;
  save.partyPresets[0].slots=party;
  save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];
  const owner=party[0];
  if(gearEffects.length){
    save.gear=gearEffects.map((effectId,index)=>({id:'rune_'+(index+1),typeId:'t4_effect',effectId,stats:{}}));
    save.equipment[owner]=save.gear.map(item=>item.id);
  }
  const battle=createBattle(content,save,'forest_patrol',()=>.99,options);
  for(const enemy of battle.actors.filter(actor=>actor.team==='enemy')){
    enemy.hp=enemy.stats.maxHp=100000;
    enemy.stats.defense=enemy.stats.resistance=0;
    enemy.weaknesses=[];
  }
  return battle;
}

function cast(battle,actorId,abilityId,targetId='enemy_0'){
  battle.queue=[actorId,...battle.actors.filter(actor=>actor.id!==actorId&&actor.hp>0).map(actor=>actor.id)];
  battle.cursor=0;
  executeAction(battle,{actorId,abilityId,targetId});
  return battle.events;
}

function damage(events,source){
  return events.filter(event=>event.type==='damage'&&event.sourceId===source);
}

function advanceRound(battle){
  const round=battle.round;
  for(let i=0;i<20&&battle.round===round;i++){
    const actor=activeActor(battle);
    executeAction(battle,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
  }
  assert.equal(battle.round,round+1);
}

test('Magaret raises team shields before the first turn and uses current RES after her self buff',()=>{
  const battle=setup(['magaret','iris','fiona','arthur']);
  const magaret=getActor(battle,'magaret');
  const arthur=getActor(battle,'arthur');
  assert.ok(battle.events.some(event=>event.type==='reaction'&&event.sourceId==='magaret'&&event.abilityId==='magaret.watch'));
  assert.equal(battle.actionCount,0);
  assert.equal(magaret.mp,90);
  assert.equal(magaret.shield,61);
  assert.equal(arthur.shield,34);
  assert.equal(magaret.statuses.find(status=>status.id==='magaret_cover')?.remaining,3);
  assert.equal(getActor(setup(['magaret','iris','fiona','arthur'],{roundOffset:1}),'magaret').shield,0);

  cast(battle,'magaret','magaret.bastion','magaret');
  assert.equal(magaret.mp,70);
  assert.equal(magaret.shield,143);
  assert.equal(magaret.statuses.find(status=>status.id==='magaret_bastion')?.remaining,2);
  cast(battle,'magaret','magaret.line','magaret');
  assert.equal(battleStat(content,arthur,'defense'),arthur.stats.defense+15);
  assert.equal(battleStat(content,arthur,'resistance'),arthur.stats.resistance+15);
});

test('Magaret reduces incoming team damage while alive',()=>{
  const battle=setup(['magaret','iris','fiona','arthur']);
  const magaret=getActor(battle,'magaret');
  const arthur=getActor(battle,'arthur');
  const enemy=getActor(battle,'enemy_0');
  magaret.statuses=[];
  arthur.shield=0;
  enemy.stats.attack=100;
  const guarded=damage(cast(battle,enemy.id,'$attack',arthur.id),enemy.id)[0].amount;
  magaret.hp=0;
  const unguarded=damage(cast(battle,enemy.id,'$attack',arthur.id),enemy.id)[0].amount;
  assert.ok(guarded>0&&guarded<unguarded);
  assert.ok(Math.abs(guarded-unguarded*.8)<1);
});

test('Qilin gains ATK-based critical chance in mode and critical hits are the only ones that pierce DEF',()=>{
  const battle=setup(['qilin','iris','fiona','arthur']);
  const qilin=getActor(battle,'qilin');
  const enemy=getActor(battle,'enemy_0');
  enemy.stats.defense=60;
  assert.equal(criticalDamageMultiplier(qilin,content),1.74);
  cast(battle,'qilin','qilin.stance','qilin');
  assert.equal(qilin.mp,80);
  assert.equal(qilin.modeExpiresAfterRound,3);
  assert.equal(battleStat(content,qilin,'attack'),50*1.35);
  assert.equal(criticalChance(qilin,false,content),50/150);
  battle.random=()=>.01;
  const seven=damage(cast(battle,'qilin','qilin.seven'),'qilin');
  assert.equal(seven.length,7);
  assert.deepEqual(seven.map(event=>event.hitIndex),[0,1,2,3,4,5,6]);
  assert.ok(seven.every(event=>event.critical));
  assert.ok(seven.every((event,index)=>index===0||event.amount>seven[index-1].amount));
  assert.equal(seven[0].amount,Math.floor(Math.floor(50*1.35*1.5-60*.65*.55)*1.74));
  battle.random=()=>.99;
  const three=damage(cast(battle,'qilin','qilin.three'),'qilin');
  assert.equal(three[0].amount,Math.floor(50*1.35-60*.55));
  assert.ok(three.every(event=>!event.critical));
  assert.equal(qilin.activeMode,'hunt_focus');
  while(battle.round<4)advanceRound(battle);
  assert.equal(qilin.activeMode,undefined);
  assert.equal(battleStat(content,qilin,'attack'),36);
  assert.equal(abilityAvailability(battle,qilin,content.abilities['qilin.stance']).ok,false);
  advanceRound(battle);
  assert.equal(abilityAvailability(battle,qilin,content.abilities['qilin.stance']).ok,true);
  assert.equal(criticalChance(qilin,false,content),0);
  const outOfMode=setup(['qilin','iris','fiona','arthur']);
  assert.deepEqual(damage(cast(outOfMode,'qilin','qilin.seven'),'qilin').map(event=>event.hitIndex),[0,1,2,3,4,5,6]);
});

test('Benedict increases ATK once per round up to 70% and exposes every enemy hit by the sweep',()=>{
  const battle=setup(['benedict','iris','fiona','arthur']);
  const benedict=getActor(battle,'benedict');
  assert.ok(Math.abs(battleStat(content,benedict,'attack')-48.4)<1e-9);
  for(let round=1;round<=7;round++)advanceRound(battle);
  assert.ok(Math.abs(battleStat(content,benedict,'attack')-74.8)<1e-9);
  for(const enemy of battle.actors.filter(actor=>actor.team==='enemy'))enemy.statuses=[];
  const hits=damage(cast(battle,'benedict','benedict.sweep','enemy_1'),'benedict');
  assert.deepEqual(hits.map(event=>event.amount).sort((a,b)=>b-a),[112,74,74]);
  for(const hit of hits){
    assert.equal(getActor(battle,hit.targetId).statuses.find(status=>status.id==='exposure_plain')?.stacks,1);
  }
});

test('Skadi guarantees Water weakness crits and Deluge Rank increases damage and discounts current MP cost',()=>{
  const battle=setup(['skadi','iris','fiona','arthur']);
  const enemy=getActor(battle,'enemy_0');
  const skadi=getActor(battle,'skadi');
  assert.ok(!damage(cast(battle,'skadi','skadi.rite'),'skadi')[0].critical);
  enemy.weaknesses=['water'];
  assert.equal(damage(cast(battle,'skadi','skadi.rite'),'skadi')[0].critical,true);
  enemy.weaknesses=[];
  cast(battle,'skadi','skadi.preparation','skadi');
  assert.equal(battleMaxMp(content,skadi),260);
  assert.equal(skadi.mp,168);

  skadi.stats.maxMp=450;
  for(const [rank,initialMp,expectedCost,expectedDamage] of [[1,260,78,351],[5,260,55,517],[1,400,100,450],[5,400,70,658]]){
    skadi.mp=initialMp;
    skadi.cooldowns={};
    skadi.skillRanks={'skadi.deluge':rank};
    const skill=resolveRankedAbility(content,skadi,content.abilities['skadi.deluge']);
    assert.equal(mpCost(skill,skadi,battle),expectedCost);
    assert.equal(damage(cast(battle,'skadi','skadi.deluge'),'skadi')[0].amount,expectedDamage);
    assert.equal(skadi.mp,initialMp-expectedCost);
  }
  const skill=resolveRankedAbility(content,skadi,'skadi.deluge');
  assert.equal(mpPaymentCap(skill,skadi),70);
  assert.match(skillCost(skill,{...skadi,mp:undefined}),/21% MP hiện tại · tối đa 70 MP/);
  assert.ok(skillPresentation(skill,skadi,content).facts.some(line=>line.includes('1.464,1% MAG')&&line.includes('70 MP')));
});

test('both mana conversion gears follow maximum MP through a buff and expiration, including base MAG critical scaling',()=>{
  const b=setup(['skadi','iris','fiona','arthur'],{},['mana_attack_conversion','mana_magic_conversion','arcane_insight']);
  const skadi=getActor(b,'skadi');
  const state=()=>['attack','magic'].map(key=>battleBaseStat(content,skadi,key));
  const before=state();
  const crit=criticalChance(skadi,false,content);
  cast(b,'skadi','skadi.preparation','skadi');
  assert.equal(battleMaxMp(content,skadi),260);
  assert.deepEqual(state(),before.map(n=>n+3));
  assert.ok(Math.abs(criticalChance(skadi,false,content)-crit-3/150)<1e-9);
  const buffedMag=battleStat(content,skadi,'magic');
  cast(b,'skadi','skadi.rite');
  assert.ok(skadi.mp<200);
  assert.deepEqual(state(),before.map(n=>n+3));
  assert.equal(battleStat(content,skadi,'magic'),buffedMag);
  for(let round=0;round<7;round++)advanceRound(b);
  assert.equal(battleMaxMp(content,skadi),200);
  assert.deepEqual(state(),before);
  assert.equal(criticalChance(skadi,false,content),crit);
});
