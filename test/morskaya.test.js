import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,createBattle,executeAction,getActor} from '../src/core/battle.js';
import {combatTimeline} from '../src/ui/combat-timeline.js';

const d=await loadContent();
const status=(actor,id)=>actor.statuses.find(x=>x.id===id);
function setup(gear=false,discount=false){
 const c=createGameSave(d);
 c.unlockedCharacterIds.push('morskaya');
 c.party=['morskaya','arthur',null,null];
 if(discount){c.unlockedCharacterIds.push('enciodes');c.party[2]='enciodes';}
 c.partyPresets[0].slots=[...c.party];
 if(gear){
  c.gear.push({id:'rune_1',typeId:'t4_effect',effectId:'bellhaven_lifeline',stats:{}});
  c.equipment.morskaya=['rune_1'];
 }
 const b=createBattle(d,c,'forest_patrol',()=>.98);
 const m=getActor(b,'morskaya'),a=getActor(b,'arthur');
 const act=(abilityId='$defend')=>{
  const actorId=activeActor(b).id;
  executeAction(b,{actorId,abilityId,targetId:actorId});
 };
 const advance=(actor,round=1,phase='main')=>{
  for(let i=0;i<20;i++){
   if(b.round===round&&b.phase===phase&&activeActor(b)===actor)return;
   act();
  }
  assert.fail('missed turn '+actor.id+' '+round+' '+phase);
 };
 advance(m);
 return {a,b,m,act,advance};
}

test('Morskaya joins the same named pool as Ashlyn. Nicole pays 36 MP',()=>{
 for(const id of ['ashlyn','morskaya']){
  assert.ok(d.banners.standard.characterPool.includes(id));
  assert.ok(!d.banners.standard.standardDrawPool.includes(id));
 }
 assert.equal(d.abilities['nicole.again'].cost.mp,36);
 assert.deepEqual(d.characters.morskaya.stats,{maxHp:280,maxMp:180,attack:7,magic:8,resistance:24,defense:22,speed:18});
});

test('Bubble shields and wards the whole party. MP comes once after the extra phase',()=>{
 const {a,b,m,act,advance}=setup();
 a.mp=m.mp=20;
 b.extraTurnGrants.add(m.id);b.extraPhaseRequired=true;
 act('morskaya.bubble');
 for(const t of [a,m]){
  assert.equal(t.shield,84);assert.equal(t.shieldSourceId,m.id);
  assert.equal(status(t,'effect_ward').charges,1);
  assert.ok(!status(t,'morskaya_guard'));
 }
 advance(m,1,'extra');
 assert.equal(m.mp,14);
 const before=a.mp; // Arthur has also regained MP by defending.
 act('morskaya.bubble');
 advance(m,2);
 assert.equal(m.mp,23);assert.equal(a.mp,before+Math.ceil(.08*a.stats.maxMp));
});

test('Tide protects and buffs both an injured ally and the full-HP caster',()=>{
 const {a,b,m,act,advance}=setup(true);
 assert.equal(m.stats.maxHp,350);
 for(const t of [a,m])t.statuses.push({id:'luna_lament',sourceId:'enemy_0',remaining:3,stacks:1});
 a.hp=5;
 act('morskaya.tide');
 assert.equal(a.hp,75);assert.equal(m.mp,140);
 for(const t of [a,m]){
  assert.ok(!status(t,'luna_lament'));
  assert.equal(status(t,'morskaya_tide').expiresAfterRound,3);
  assert.equal(status(t,'morskaya_guard').expiresAfterRound,3);
  assert.equal(status(t,'bellhaven_resolve').remaining,3);
  assert.equal(status(t,'bellhaven_surge').charges,2);
 }
 assert.deepEqual(b.events.filter(e=>e.type==='heal').map(e=>[e.targetId,e.amount]),[[a.id,70]]);
 assert.equal(b.events.filter(e=>e.gearEffectId==='bellhaven_lifeline').length,1);
 for(let i=0;i<2;i++){
  advance(a,i+1);
  executeAction(b,{actorId:a.id,abilityId:'$attack',targetId:'enemy_0'});
  assert.equal(status(a,'bellhaven_surge')?.charges??0,1-i);
 }
 advance(m,4);
 assert.ok(!status(a,'morskaya_guard')&&!status(a,'morskaya_tide')&&!status(a,'bellhaven_resolve'));
});

test('At full HP, Tide grants protection and paid buffs without counting restored HP or triggering actual-heal gear',()=>{
 const {a,b,m,act}=setup(true);
 a.gearEffects.push(d.gearEffects.rest_bell);
 m.gearEffects.push(d.gearEffects.healers_chorus);
 a.mp=10;
 act('morskaya.tide');
 for(const t of [m,a]){
  assert.equal(t.hp,t.stats.maxHp);
  assert.equal(status(t,'morskaya_guard')?.expiresAfterRound,3);
  assert.equal(status(t,'bellhaven_resolve')?.remaining,3);
  assert.equal(status(t,'bellhaven_surge')?.charges,2);
 }
 assert.equal(a.mp,10);
 assert.equal(m.mp,140);
 assert.equal(b.events.some(e=>e.type==='heal'),false);
 assert.deepEqual(b.events.filter(e=>e.gearEffectId).map(e=>e.gearEffectId),['bellhaven_lifeline']);
});

test('Blocked, fully reduced, debt-only and KO targets receive neither healing buff',()=>{
 for(const reason of ['blocked','reduced','debt','ko']){
  const {a,b,m,act}=setup(true);
  if(reason==='blocked'||reason==='debt'){
   if(reason==='blocked')a.passive=d.characters.verena.passive;
   a.statuses.push({id:'life_mortgage',debtHp:90,remaining:null,sourceId:a.id,stacks:1});
  }
  if(reason==='reduced')a.trialSupport={heal:0};
  if(reason==='ko')a.hp=0;
  act('morskaya.tide');
  if(reason==='blocked')assert.ok(b.events.some(e=>e.type==='healing_blocked'&&e.targetId===a.id));
  for(const id of ['morskaya_guard','bellhaven_resolve','bellhaven_surge']){
   assert.ok(!status(a,id),reason+' '+id);
   assert.ok(status(m,id));
  }
 }
});

test('Regen refreshes protection on a full-HP main turn without activating Lifeline',()=>{
 const {b,m,act,advance}=setup(true);
 act('morskaya.depths');
 m.hp=m.stats.maxHp;
 advance(m,2);
 assert.equal(status(m,'morskaya_guard').expiresAfterRound,4);
 assert.equal(status(m,'morskaya_regen').remaining,6);
 assert.ok(!status(m,'bellhaven_resolve')&&!status(m,'bellhaven_surge'));
 assert.equal(b.events.some(e=>e.gearEffectId==='bellhaven_lifeline'),false);
});

test('Actual MP expenditure controls Lifeline for both injured and full-HP targets',()=>{
 for(const discounted of [false,true]){
  const {a,b,m,act}=setup(true,discounted);
  a.hp=10;
  act('morskaya.tide');
  assert.equal(m.mp,discounted?146:140);
  for(const t of [a,m]){
   assert.ok(status(t,'morskaya_guard'));
   assert.equal(!!status(t,'bellhaven_resolve'),!discounted);
  }
  assert.equal(b.events.filter(e=>e.gearEffectId==='bellhaven_lifeline').length,discounted?0:1);
 }
});

test('Depths raises capacity before healing, then regenerates six main turns, never extras',()=>{
 const {a,b,m,act,advance}=setup();
 a.hp=m.hp=1;
 b.extraTurnGrants.add(m.id);b.extraPhaseRequired=true;
 act('morskaya.depths');
 assert.equal(m.stats.maxHp,420);
 assert.equal(m.hp,169);
 assert.equal(a.stats.maxHp,285);
 assert.equal(a.hp,1+168+57);
 advance(m,1,'extra');
 assert.equal(m.hp,169);assert.equal(status(m,'morskaya_regen').remaining,6);
 for(let round=2;round<=7;round++){
  m.hp=a.hp=1;
  advance(m,round);
  assert.equal(m.hp,85);
  assert.equal(status(m,'morskaya_guard').expiresAfterRound,round+2);
  assert.equal(status(m,'morskaya_regen').remaining,8-round);
  advance(a,round);
  assert.equal(a.hp,round<7?58:1);
 }
 advance(m,8);
 for(const t of [m,a]){
  assert.ok(!status(t,'morskaya_regen')&&!status(t,'morskaya_capacity'));
  assert.equal(t.stats.maxHp,d.characters[t.id].stats.maxHp);
 }
});

test('Water VFX play per ally, dive once per cast, respect speed and reduced motion',()=>{
 for(const [skill,kind,count] of [['bubble','water',2],['tide','water',2],['depths','cinema',1]]){
  const {a,b,act}=setup();a.hp=1;
  act('morskaya.'+skill);
  const scene=options=>combatTimeline(b.events,d,options).frames.filter(f=>f.kind===kind);
  assert.equal(scene().length,count);
  assert.ok(scene({speed:'fast'})[0].duration<scene()[0].duration);
  assert.equal(scene({reduced:true}).length,0);
 }
});
