import test from 'node:test';import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';import {createGameSave,encodeGameSave,decodeGameSave} from '../src/core/game-save.js';
import {createBattle,executeAction,executeEnemyTurn,activeActor,forecastBattleAction} from '../src/core/battle.js';
import {createArenaBattle} from '../src/core/arena.js';import {seededRandom} from '../src/core/random.js';
import {mpCost} from '../src/core/conditional-combat.js';import {criticalChance} from '../src/core/critical.js';import {skillDamageBonus} from '../src/core/damage-amplification.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';import {resolveCharacter} from '../src/core/progression.js';
import {validateContent} from '../src/core/content.js';import {validateSpecialPassive} from '../src/core/exclusive-specials.js';
import {buyExclusiveRecipe} from '../src/core/blueprint-shop.js';import {craftExclusive} from '../src/core/blacksmith.js';import {exclusiveRollRange} from '../src/core/blacksmith-rules.js';
import {snapshotChronicleBattle,restoreChronicleBattle} from '../src/core/chronicle-combat.js';import {skillPresentation} from '../src/ui/skill-copy.js';
const c=await loadContent(),id='shion.signature',buff='shion_shared_edge',near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
function save(equipped=true,party=['shion','tsukiha','arthur','iris']){const s=createGameSave(c);s.party=party;s.partyPresets[0].slots=[...party];s.unlockedCharacterIds=[...new Set([...s.unlockedCharacterIds,...party])];if(equipped){s.unlockedExclusiveRecipes.push(id);s.exclusiveGear.push({templateId:id,statKey:'maxMp',statValue:exclusiveRollRange(c,'maxMp').min});s.equippedExclusiveGear.shion=id;}return s;}
function setup(b){for(const x of b.actors){x.hp=x.stats.maxHp=100000;x.mp=x.stats.maxMp=10000;x.statuses=[];x.weaknesses=[];x.resistances={};x.stats.defense=x.stats.resistance=0;if(x.team==='enemy'&&x.actorKind!=='character'){x.stats.attack=x.stats.magic=0;x.passive=null;}}return b;}
const fixture=(e=true,p)=>setup(createBattle(c,save(e,p),'forest_patrol',seededRandom(93),{enemyLevel:1}));
function cast(b,a,abilityId,targetId=a.id){b.queue=[a.id,...b.actors.filter(x=>x.hp>0&&x.id!==a.id).map(x=>x.id)];b.cursor=0;executeAction(b,{actorId:a.id,abilityId,targetId});}
const actor=(b,id)=>b.actors.find(a=>a.id===id),mark=a=>a.statuses.find(s=>s.id===buff),enemy=b=>b.actors.find(a=>a.team==='enemy');
function step(b){const a=activeActor(b);if(a.team==='enemy')executeEnemyTurn(b);else executeAction(b,{actorId:a.id,abilityId:'$defend',targetId:a.id});}
test('new signature is Blueprint-gated, craftable and save compatible without free grants',()=>{
 assert.deepEqual(validateContent(c),[]);let s=save(false);assert.ok(!s.unlockedExclusiveRecipes.includes(id));assert.ok(!s.exclusiveGear.some(g=>g.templateId===id));s.blueprints=10;s.coins=100000;s.prismaFragments=20000;s.recruitmentShards=100;s.originalPrisma=10;assert.throws(()=>craftExclusive(s,c,id),/Shop/);s=buyExclusiveRecipe(s,c,id);assert.equal(s.blueprints,0);s=craftExclusive(s,c,id,()=>.5);const copy=decodeGameSave(encodeGameSave(s,c),c);assert.ok(copy.exclusiveGear.some(g=>g.templateId===id));
});
test('only the equipped owner halves offering MP, preserving other skills and authored data',()=>{
 const b=fixture(),a=actor(b,'shion'),plain=actor(fixture(false),'shion');assert.equal(mpCost(c.abilities['shion.offering'],a,b),14);assert.equal(mpCost(c.abilities['shion.offering'],plain),28);assert.equal(mpCost(c.abilities['shion.strike'],a,b),9);assert.equal(c.abilities['shion.offering'].cost.mp,28);cast(b,a,'shion.offering');assert.equal(a.mp,9986);assert.equal(a.cooldowns['shion.offering'],3);
});
test('MP modifier composes with team discounts and Nhiễu Ma Lực using standard rounding',()=>{
 const a=resolveCharacter(c,save(),'shion');a.teamMpCostReduction=.15;assert.equal(mpCost(c.abilities['shion.offering'],a),12);a.statuses=[{id:'mana_interference',remaining:null,stacks:1,charges:1,mpCostIncrease:.5}];assert.equal(mpCost(c.abilities['shion.offering'],a),18);
});
test('buff follows the same living Sword Soul ally and stable slots as the granted turn',()=>{
 const b=fixture(true,['shion','arthur','tsukiha','miyuki']),a=actor(b,'shion');cast(b,a,'shion.offering');assert.equal(mark(a).charges,3);assert.equal(mark(actor(b,'tsukiha')).charges,3);assert.ok(b.extraTurnGrants.has('tsukiha'));assert.ok(!mark(actor(b,'miyuki')));assert.ok(!mark(actor(b,'arthur')));
 const b2=fixture(true,['shion','tsukiha','miyuki','arthur']);actor(b2,'tsukiha').hp=0;cast(b2,actor(b2,'shion'),'shion.offering');assert.ok(mark(actor(b2,'miyuki')));assert.ok(!mark(actor(b2,'tsukiha')));
});
test('no eligible ally grants only the owner, never a non-Sword Soul fallback',()=>{
 const b=fixture(true,['shion','arthur','iris','elaine']),a=actor(b,'shion');cast(b,a,'shion.offering');assert.ok(mark(a));assert.equal(b.actors.filter(mark).length,1);assert.deepEqual([...b.extraTurnGrants],[a.id]);
});
test('elemental amp is eligible on dual-element Soul hits and takes only the strongest eligible buff',()=>{
 const b=fixture(),a=actor(b,'shion'),t=enemy(b);cast(b,a,'shion.offering');near(criticalChance(a,false,c),.2);near(skillDamageBonus(c,a,t,false,'physical',['earth','sword_soul']),.4);near(skillDamageBonus(c,a,t,false,'physical',['earth']),0);
 const content=structuredClone(c);content.statuses.test_amp={id:'test_amp',kind:'buff',persistent:true,damageUses:2,modifiers:{damageBonus:.3}};a.statuses.push({id:'test_amp',remaining:null,charges:2,stacks:1});near(skillDamageBonus(content,a,t,false,'physical',['earth','sword_soul']),.4);near(skillDamageBonus(content,a,t,false,'physical',['earth']),.3);content.statuses.test_amp.modifiers.damageBonus=.5;near(skillDamageBonus(content,a,t,false,'physical',['earth','sword_soul']),.5);
});
test('normal/basic attacks spend a use without Soul amplification; three actions remove both effects',()=>{
 const b=fixture(),a=actor(b,'shion'),t=enemy(b);cast(b,a,'shion.offering');for(const expected of [2,1,0]){cast(b,a,'$attack',t.id);assert.equal(mark(a)?.charges??0,expected);}assert.equal(criticalChance(a,false,c),0);assert.ok(mark(actor(b,'tsukiha')));
});
test('multi-hit and AoE consume one use per action and actual Soul damage gains the amp',()=>{
 const b=fixture(),a=actor(b,'shion'),t=enemy(b);b.random=()=>.99;cast(b,a,'shion.offering');const copy=forecastBattleAction((b.queue=[a.id,...b.actors.filter(x=>x.id!==a.id).map(x=>x.id)],b.cursor=0,b),{actorId:a.id,abilityId:'shion.strike',targetId:t.id});const damage=copy.events.filter(e=>e.type==='damage'&&e.sourceId===a.id);assert.equal(damage.length,3);assert.equal(mark(copy.actors.find(x=>x.id===a.id)).charges,2);assert.equal(mark(a).charges,3);
 cast(b,a,'shion.burst',t.id);assert.equal(b.events.filter(e=>e.type==='damage'&&e.sourceId===a.id).length,6);assert.equal(mark(a).charges,2);
});
test('support/defend do not spend, refresh restores three without stacking, dispel removes both bonuses',()=>{
 const b=fixture(),a=actor(b,'shion');cast(b,a,'shion.offering');cast(b,a,'$defend');assert.equal(mark(a).charges,3);cast(b,a,'shion.strike',enemy(b).id);assert.equal(mark(a).charges,2);a.cooldowns={};cast(b,a,'shion.offering');assert.equal(mark(a).charges,3);assert.equal(a.statuses.filter(s=>s.id===buff).length,1);a.statuses=a.statuses.filter(s=>s.id!==buff);assert.equal(criticalChance(a,false,c),0);assert.equal(skillDamageBonus(c,a,enemy(b),false,'physical',['earth','sword_soul']),0);
});
test('shared charges work in actual Extra queue and do not tick on a skipped main turn',()=>{
 const b=fixture(),a=actor(b,'shion');let n=0;while(activeActor(b)?.id!==a.id&&n++<100)step(b);executeAction(b,{actorId:a.id,abilityId:'shion.offering',targetId:a.id});while((b.phase!=='extra'||activeActor(b)?.id!==a.id)&&n++<100)step(b);assert.ok(n<100);executeAction(b,{actorId:a.id,abilityId:'shion.strike',targetId:enemy(b).id});assert.equal(mark(a).charges,2);a.statuses.push({id:'stunned',remaining:1,stacks:1});while(a.statuses.some(s=>s.id==='stunned')&&n++<160)step(b);assert.ok(n<160);assert.equal(mark(a).charges,2);
});
test('mirror sides isolate selector, MP, Crit and remaining uses; snapshots keep them',()=>{
 for(const side of ['party','enemy']){const b=setup(createArenaBattle(c,save(),'mirror',93)),a=b.actors.find(a=>a.team===side&&a.definitionId==='shion'),ally=b.actors.find(a=>a.team===side&&a.definitionId==='tsukiha'),opposite=b.actors.find(a=>a.team!==side&&a.definitionId==='shion');cast(b,a,'shion.offering');assert.equal(a.mp,9986);assert.equal(mark(a).charges,3);assert.equal(mark(ally).charges,3);assert.ok(!mark(opposite));near(criticalChance(a,false,c),.2);const restored=restoreChronicleBattle(c,snapshotChronicleBattle(b));assert.equal(mark(restored.actors.find(x=>x.id===a.id)).charges,3);cast(b,a,'shion.strike',opposite.id);assert.equal(mark(a).charges,2);assert.ok(b.events.filter(e=>e.type==='damage'&&e.sourceId===a.id).every(e=>e.pvpDamage));}
});
test('schema rejects unsupported element, MP modifier and malformed recipient rules; tooltips show values',()=>{
 for(const mutate of [x=>x.statuses[buff].elementDamageBonus.element='invalid',x=>x.statuses[buff].elementDamageBonus.ratio=-1,x=>x.exclusiveGear[id].passive.effects[0].mpMultiplier=0,x=>x.exclusiveGear[id].passive.effects[1].effects[1].selectAlly.requireTag=false]){const content=structuredClone(c);mutate(content);assert.ok(validateContent(content).length);}
 const a=resolveCharacter(c,save(),'shion'),view=skillPresentation(c.abilities['shion.offering'],a,c);assert.equal(mpCost(resolveRankedAbility(c,a,'shion.offering'),a),14);assert.match(JSON.stringify(view),/40%/);assert.match(JSON.stringify(view),/20%/);assert.ok(!JSON.stringify(view).includes('elementDamageBonus'));assert.equal(c.abilities['shion.offering'].effects.length,3);
});

test('actual resolved Soul hits receive forty percent and other elements do not',()=>{
 const b=fixture(),a=actor(b,'shion'),t=enemy(b);cast(b,a,'shion.offering');b.queue=[a.id,...b.actors.filter(x=>x.id!==a.id).map(x=>x.id)];b.cursor=0;
 const command={actorId:a.id,abilityId:'shion.strike',targetId:t.id};
 const withBuff=forecastBattleAction(b,command),old=a.statuses;a.statuses=old.filter(s=>s.id!==buff);const without=forecastBattleAction(b,command);a.statuses=old;
 const boosted=withBuff.events.filter(e=>e.type==='damage'&&e.sourceId===a.id),base=without.events.filter(e=>e.type==='damage'&&e.sourceId===a.id);assert.equal(boosted.length,3);for(let i=0;i<base.length;i++)assert.ok(Math.abs(boosted[i].amount-base[i].amount*1.4)<=1);
 const content=structuredClone(c);delete content.abilities['shion.strike'].effects[0].additionalElements;b.content=content;const withOther=forecastBattleAction(b,command);a.statuses=old.filter(s=>s.id!==buff);const withoutOther=forecastBattleAction(b,command);a.statuses=old;assert.deepEqual(withOther.events.filter(e=>e.type==='damage'&&e.sourceId===a.id).map(e=>e.amount),withoutOther.events.filter(e=>e.type==='damage'&&e.sourceId===a.id).map(e=>e.amount));
});
test('weak amp still consumes and Moon-Soul hits keep amp without gaining Crit',()=>{
 const b=fixture(),a=actor(b,'shion'),t=enemy(b);cast(b,a,'shion.offering');const content=structuredClone(c);content.statuses.stronger={id:'stronger',kind:'buff',persistent:true,damageUses:2,modifiers:{damageBonus:.5}};b.content=content;a.statuses.push({id:'stronger',remaining:null,charges:2,stacks:1});cast(b,a,'shion.strike',t.id);assert.equal(mark(a).charges,2);assert.equal(a.statuses.find(s=>s.id==='stronger').charges,1);
 content.abilities['shion.strike'].effects[0].additionalElements=['sword_soul','moon'];b.random=()=>0;cast(b,a,'shion.strike',t.id);assert.ok(b.events.filter(e=>e.type==='damage'&&e.sourceId===a.id).every(e=>e.elements.includes('moon')&&!e.critical));assert.equal(mark(a).charges,1);
});
