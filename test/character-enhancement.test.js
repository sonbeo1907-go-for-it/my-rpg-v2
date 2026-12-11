import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {allocatePoints} from '../src/core/leveling.js';
import {resolveCharacter} from '../src/core/progression.js';
import {createTrainingBattle,trainingPreset} from '../src/core/training-ground.js';
import {activeActor,executeAction,executeEnemyTurn,getActor} from '../src/core/battle.js';
import {battleBaseStat,battleMaxMp,battleStat} from '../src/core/stat-values.js';
import {criticalChance,criticalDamageMultiplier,resolveCritical} from '../src/core/critical.js';
import {characterBaseStats} from '../src/ui/character-base-stats.js';
import {ENHANCEMENT_TYPES,activateEnhancement,chooseEnhancement,enhancementCost,enhancementRange,reforgeEnhancement} from '../src/core/character-enhancement.js';

const c=await loadContent(), id='arthur';
const make=()=>{
  const save=createGameSave(c);
  Object.assign(save.characters[id],{level:60,limitBreakRank:4});
  save.recruitmentShards=120;
  return save;
};
const roundTrip=save=>decodeGameSave(encodeGameSave(save,c),c);
const stats=save=>save.characters[id].enhancement;
const line=(id,value)=>({id,value});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' vs '+b);

test('Lv60 activation uses Pure Prisma and rolls four distinct types with separate integer values',()=>{
  assert.equal(ENHANCEMENT_TYPES.length,15);
  assert.equal(new Set(ENHANCEMENT_TYPES.map(type=>type.id)).size,15);
  assert.deepEqual([0,1,2].map(enhancementCost),[15,20,25]);
  assert.deepEqual(enhancementRange(c,'maxHp_flat'),{min:25,max:50});
  assert.deepEqual(enhancementRange(c,'maxMp_flat'),{min:10,max:20});
  assert.deepEqual(enhancementRange(c,'attack_flat'),{min:5,max:10});
  const save=make();
  assert.equal(stats(roundTrip(save)),undefined);
  const draft=activateEnhancement(save,c,id,{random:()=>0});
  assert.equal(stats(save),undefined);
  assert.equal(draft.recruitmentShards,105);
  assert.equal(draft.originalPrisma,save.originalPrisma);
  assert.deepEqual(draft.equipment,save.equipment);
  assert.deepEqual(stats(draft).lines,[line('maxHp_flat',25),line('maxMp_flat',10),line('attack_flat',5),line('magic_flat',5)]);
  assert.throws(()=>activateEnhancement(draft,c,id),/đã kích hoạt/);
  assert.throws(()=>activateEnhancement(createGameSave(c),c,id),/Level 60/);
  assert.throws(()=>activateEnhancement(save,c,'yinguang'),/sở hữu/);
  assert.throws(()=>activateEnhancement({...save,recruitmentShards:14},c,id),/Pure Prisma/);
});

test('paid pending survives reload, retains locked slots and cannot be rerolled until resolved',()=>{
  const current=activateEnhancement(make(),c,id,{random:()=>0});
  assert.throws(()=>reforgeEnhancement(current,c,id,[0,1,2]),/khóa/);
  assert.throws(()=>reforgeEnhancement(current,c,id,[2,2]),/khóa/);
  assert.throws(()=>reforgeEnhancement(current,c,id,[3],{battleActive:true}),/kết thúc trận/);
  const pending=reforgeEnhancement(current,c,id,[0,2],{random:()=>.999});
  assert.equal(pending.recruitmentShards,80);
  assert.deepEqual(stats(pending).pending.lines,[line('maxHp_flat',25),line('crit_damage',24),line('attack_flat',5),line('crit_chance',12)]);
  assert.deepEqual(resolveCharacter(c,pending,id),resolveCharacter(c,current,id));
  const resumed=roundTrip(pending);
  assert.deepEqual(stats(resumed),stats(pending));
  assert.throws(()=>reforgeEnhancement(resumed,c,id,[]),/kết quả đang chờ/);
  assert.throws(()=>chooseEnhancement(resumed,id,true,{battleActive:true}),/kết thúc trận/);

  const kept=chooseEnhancement(resumed,id,false);
  assert.equal(kept.recruitmentShards,80);
  assert.deepEqual(stats(kept),stats(current));
  const accepted=chooseEnhancement(resumed,id,true);
  assert.deepEqual(stats(accepted),{lines:stats(pending).pending.lines,pending:null});
  assert.equal(accepted.recruitmentShards,80);
  assert.deepEqual(stats(allocatePoints(accepted,c,id,{attack:1})),stats(accepted));
  assert.equal(reforgeEnhancement(accepted,c,id,[0],{random:()=>0}).recruitmentShards,60);
  assert.equal(reforgeEnhancement(kept,c,id,[],{random:()=>0}).recruitmentShards,65);

  const duplicate=structuredClone(resumed),altered=structuredClone(resumed);
  stats(duplicate).lines[1]={...stats(duplicate).lines[0]};
  stats(altered).pending.lines[2].value++;
  assert.throws(()=>roundTrip(duplicate),/trùng/);
  assert.throws(()=>roundTrip(altered),/giữ nguyên/);
});

function battleWith(lines){
  const save=make();
  save.party=[id,'iris',null,null];
  save.partyPresets[0].slots=[...save.party];
  save.characters[id].enhancement={lines,pending:null};
  const battle=createTrainingBattle(c,roundTrip(save),{targets:[trainingPreset(c)]},7);
  return {save,battle,actor:getActor(battle,id)};
}

test('confirmed flat and percent ATK can coexist and prepared HP and Crit follow engine rules',()=>{
  const {actor,battle,save}=battleWith([line('attack_flat',10),line('attack_percent',20),line('maxHp_percent',15),line('crit_chance',12)]);
  const base=c.characters[id].stats;
  assert.equal(battleBaseStat(battle.content,actor,'attack'),base.attack+10);
  close(battleStat(battle.content,actor,'attack'),(base.attack+10)*1.20);
  assert.equal(characterBaseStats(c,id,save.characters[id],save).attack,base.attack+10);
  assert.equal(actor.hp,Math.floor(base.maxHp+base.maxHp*.15));
  assert.equal(battleBaseStat(battle.content,actor,'maxHp'),base.maxHp);
  close(criticalChance(actor,false,battle.content),.12);
  close(criticalChance(actor,true,battle.content),.27);
  assert.equal(resolveCritical(battle,actor,{element:'moon',moonlightAspect:true},{},false,false,true).critical,false);
});

test('MP regen uses dynamic Max MP and runs each living main turn, including when stunned, with no extra-turn proc',()=>{
  const {battle:b,actor}=battleWith([line('maxMp_flat',20),line('maxMp_percent',30),line('mp_regen',5),line('crit_damage',24)]);
  const baseMp=c.characters[id].stats.maxMp+20;
  assert.equal(battleBaseStat(b.content,actor,'maxMp'),baseMp);
  assert.equal(battleMaxMp(b.content,actor),Math.floor(baseMp*1.30+1e-9));
  close(criticalDamageMultiplier(actor,b.content),1.74);
  assert.equal(criticalDamageMultiplier(actor,b.content,null,.4),2);
  actor.statuses.push({id:'ruby_mp_script',remaining:4,stacks:1,sourceId:id});
  actor.mp=0;
  b.queue=['iris',id];b.cursor=0;b.extraTurnGrants.add(id);b.extraPhaseRequired=true;
  const restored=()=>b.events.filter(event=>event.type==='mp_restore'&&event.targetId===id);
  const expected=Math.ceil(battleMaxMp(b.content,actor)*.05);
  const defend=actorId=>executeAction(b,{actorId,abilityId:'$defend',targetId:actorId});
  defend('iris');
  assert.equal(activeActor(b).id,id);
  assert.equal(actor.mp,expected);
  assert.equal(restored().length,1);
  defend(id);
  assert.equal(b.phase,'extra');
  assert.equal(restored().length,1,'Only the MP from Defend is restored');
  const before=actor.mp;
  actor.statuses.push({id:'north_geogre_stun',remaining:1,stacks:1,sourceId:'enemy_0'});
  // Execute the extra turn before setting up the next main slot.
  executeAction(b,{actorId:id,abilityId:'$attack',targetId:'enemy_0'});
  assert.ok(actor.mp>=before);
  b.queue=['iris',id,'enemy_0'];b.cursor=0;
  defend('iris');
  assert.equal(activeActor(b)?.id,'enemy_0');
  assert.ok(restored().some(event=>event.amount===Math.ceil(battleMaxMp(b.content,actor)*.05)));
  executeEnemyTurn(b);
});
