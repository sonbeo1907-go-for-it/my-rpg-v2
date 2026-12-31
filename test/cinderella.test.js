import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave,decodeGameSave} from '../src/core/game-save.js';
import {createBattle,activeActor,executeAction,executeEnemyTurn} from '../src/core/battle.js';
import {craftGear} from '../src/core/gear-forge.js';
import {gearRecipeUnlocked} from '../src/core/gear-rules.js';
import {gearRecipeSource,gearRecipeRequirement} from '../src/core/gear-effect-schema.js';
import {criticalDamageMultiplier,criticalChance} from '../src/core/critical.js';
import {commandAbilityIds} from '../src/core/combat-modes.js';
import {battleStat} from '../src/core/stat-values.js';
import {combatTimeline} from '../src/ui/combat-timeline.js';
import {selectNameFrame} from '../src/core/imprisoned-rewards.js';
import {claimBattleReward} from '../src/core/economy.js';
import {fileCaseAction,blairBooks,comparisons,reopened,caseAvailable,onFile,drawerPapers} from '../src/core/blair-cases.js';

const d=await loadContent();
function save(){
 const c=createGameSave(d);
 c.storyFlags.push('east_campaign_completed');
 for(const n of blairBooks.flatMap(b=>b.nodes))for(const k of [n,...n.clues??[]])c.storyFlags.push('blair.'+k.id);
 return c;
}
function arena(id='forest_patrol',gear=false){
 const c=save();
 c.storyFlags.push(...reopened.slice(0,5).map(n=>'blair.'+n.id));
 c.party=['ashlyn','blair',null,null];c.partyPresets[0].slots=[...c.party];
 c.unlockedCharacterIds.push('ashlyn','blair');
 if(gear){
  c.gear.push({id:'rune_1',typeId:'t4_effect',effectId:'cinder_glass_heel',stats:{}});
  c.equipment.ashlyn=['rune_1'];
 }
 const b=createBattle(d,c,id,()=>.98);
 for(const a of b.actors)a.hp=a.stats.maxHp=a.team==='party'?5000:id==='forest_patrol'?50000:a.hp;
 b.actors[1].stats.speed=10;
 return b;
}
function act(b,skill='$defend',target){
 const a=activeActor(b);
 if(a.team==='enemy')executeEnemyTurn(b);
 else executeAction(b,{actorId:a.id,abilityId:skill,targetId:(target??a).id});
}
function until(b,a,round=b.round){
 for(let i=0;i<70;i++){
  if(activeActor(b)===a&&b.round>=round)return;
  act(b);
 }
 assert.fail('actor not reached');
}
test('Clock, ally damage, independent skill advances, eight rounds and midnight target',()=>{
 const b=arena(),[a,ally,t,main]=b.actors;
 assert.ok(d.banners.standard.characterPool.includes('ashlyn'));
 assert.ok(!d.banners.standard.standardDrawPool.includes('ashlyn'));
 assert.equal(criticalChance(ally,false,d),ally.stats.attack/150);
 assert.equal(a.resourceValues.hours,0);
 until(b,a);
 a.hp=100;ally.hp=100;
 act(b,'ashlyn.share');
 assert.equal(a.hp,100);assert.equal(ally.hp,130);a.hp=ally.hp=5000;assert.equal(a.resourceValues.hours,3);
 until(b,ally);act(b,'$attack',t);assert.equal(a.resourceValues.hours,6);
 until(b,a);act(b,'ashlyn.awl',t);assert.equal(a.resourceValues.hours,9);
 until(b,ally);act(b,'$attack',t);assert.equal(a.resourceValues.hours,12);
 until(b,a);const entered=b.round;
 act(b,'ashlyn.mend');
 assert.equal(a.activeMode,'cinderella');assert.equal(a.mp,120);assert.equal(a.resourceValues.hours,0);
 assert.equal(battleStat(d,a,'attack'),80);assert.equal(criticalChance(a,false,d),50/150);
 assert.ok(commandAbilityIds(a).includes('ashlyn.midnight'));
 const entrance=options=>combatTimeline(b.events,d,options).frames.filter(f=>f.presentation==='ashlyn_transform');
 assert.equal(entrance({}).length,1);
 assert.equal(entrance({reduced:true}).length,0);
 assert.ok(entrance({speed:'fast'})[0].duration<entrance({})[0].duration);
 until(b,ally);act(b,'$attack',t);assert.equal(a.resourceValues.hours,0);
 until(b,a);act(b,'ashlyn.midnight',main);
 const damage=b.events.filter(e=>e.type==='damage'&&e.sourceId===a.id);
 assert.equal(damage.length,7);assert.equal(damage.at(-1).targetId,main.id);
 const plan=combatTimeline(b.events,d,{});
 assert.equal(plan.frames.filter(f=>f.kind==='cinema').length,1);
 assert.equal(new Set(plan.frames.filter(f=>f.kind==='hurt').map(f=>f.at)).size,3);
 assert.ok(!combatTimeline(b.events,d,{reduced:true}).frames.some(f=>f.kind==='cinema'));
 until(b,a);act(b,'ashlyn.chime');assert.equal(t.statuses.find(s=>s.id==='exposure_fire').stacks,3);
 until(b,a);act(b,'ashlyn.pendulum',t);assert.ok(t.statuses.some(s=>s.id==='ashlyn_sunder'));
 until(b,a,entered+7);assert.equal(a.activeMode,'cinderella');
 until(b,a,entered+8);assert.ok(!a.activeMode);assert.equal(criticalChance(a,false,d),0);
});
test('Review saves each comparison, unlocks case boss and frame, never awards Ashlyn',()=>{
 const reload=c=>decodeGameSave(encodeGameSave(c,d),d);
 let c=save();
 c.unlockedCharacterIds.push('blair');
 assert.throws(()=>selectNameFrame(c,'window'));
 assert.throws(()=>createBattle(d,c,'blair_midnight'));
 c=fileCaseAction(c,d,'review');
 assert.throws(()=>fileCaseAction(c,d,'compare',{row:'fund',items:['batch','batch']}));
 for(const r of comparisons){
  c=reload(fileCaseAction(c,d,'compare',{row:r.id,items:r.keys}));
  assert.ok(onFile(c,r.id));
 }
 for(const item of reopened[2].clues)c=fileCaseAction(c,d,'cart',{clue:item.id});
 c=fileCaseAction(fileCaseAction(c,d,'twelve'),d,'glass');
 assert.ok(!caseAvailable(c,'after'));
 const b=createBattle(d,c,'blair_midnight');assert.equal(b.enemyLevel,90);
 b.outcome='victory';c=reload(claimBattleReward(c,b,d));
 assert.equal(drawerPapers(c).length,1);
 assert.equal(c.extraGearSlots.blair,undefined);
 c=fileCaseAction(c,d,'after');
 assert.equal(c.extraGearSlots.blair,1);
 c=reload(selectNameFrame(c,'window'));
 assert.equal(c.extraGearSlots.blair,1);
 assert.deepEqual(drawerPapers(c).map(p=>p.milestone),['end','after']);
 assert.equal(fileCaseAction(c,d,'after'),c);
 assert.equal(caseAvailable(c,'00'),false);
 assert.throws(()=>fileCaseAction(c,d,'00'));
 assert.ok(c.storyFlags.includes('blair.window_selected'));assert.ok(!c.unlockedCharacterIds.includes('ashlyn'));
});
test('Both HP stops, heat redirect, lock retirement and eight accumulated pips',()=>{
 const b=arena('blair_midnight'),[a,ally,boss]=b.actors;
 assert.equal(boss.hp,160000);assert.equal(boss.stats.speed,22);
 until(b,a,3);assert.equal(boss.exposedRound,3);
 boss.hp=112001;act(b,'$attack',boss);assert.equal(boss.hp,112000);assert.ok(!boss.heat);
 until(b,a,4);
 const lock=b.actors.find(x=>x.heatRelay);
 assert.equal(lock.hp,6000);assert.ok(!b.queue.includes(lock.id));
 assert.notEqual(boss.heat.first,boss.heat.last);
 lock.hp=1;act(b,'$attack',lock);assert.ok(boss.heat.broken);
 until(b,a,6);assert.equal(boss.exposedRound,6);assert.ok(!b.actors.includes(lock));
 boss.hp=56001;act(b,'$attack',boss);assert.equal(boss.hp,56000);
 until(b,a,7);assert.equal(boss.heat.phase,3);assert.equal(b.actors.length,3);
 a.stats.attack=9000;act(b,'$attack',boss);assert.ok(boss.heat.damage>=8000);
 until(b,a,9);assert.ok(ally.hp>3000);assert.equal(boss.heat.damage,0);
});

test('Two allies hitting in one round share one clock advance, guarding does not advance it',()=>{
 const c=save();
 c.party=['ashlyn','arthur','iris',null];c.partyPresets[0].slots=[...c.party];c.unlockedCharacterIds.push('ashlyn');
 const b=createBattle(d,c,'forest_patrol',()=>.98),[a,,,target]=b.actors;
 target.hp=target.stats.maxHp=20000;
 let strikes=0;
 while(b.round===1){
  const actor=activeActor(b);
  if(actor.team==='party'&&actor!==a){act(b,'$attack',target);strikes++;}
  else act(b);
 }
 assert.equal(strikes,2);
 assert.equal(a.resourceValues.hours,3);
 while(b.round===2)act(b);
 assert.equal(a.resourceValues.hours,3);
});

test('Unanswered heat hits the named recipient once and does not bypass shield',()=>{
 const b=arena('blair_midnight'),[a,,boss]=b.actors;
 a.shield=9000;
 until(b,a);act(b,'$attack',boss);
 until(b,a,2);act(b,'$attack',boss);
 until(b,a,3);
 assert.equal(a.hp,5000);
 assert.ok(a.shield<=6750&&a.shield>6000);
 assert.equal(boss.exposedRound,undefined);
});

test('Glass heel unlocks on the normal last page, persists and uses the standard special forge',()=>{
 let c=save();
 const recipe=d.gearEffects.cinder_glass_heel;
 const options={materialId:'gear_1',effectId:recipe.id};
 c.gear=[{id:'gear_1',typeId:'t3_focused',stats:{attack:5}}];
 c.gacha.totalPulls=1;c.coins=20000;c.prismaFragments=5000;
 c.storyFlags=c.storyFlags.filter(f=>f!=='blair.end');
 assert.equal(gearRecipeUnlocked(c,recipe),false);
 assert.throws(()=>craftGear(c,d,options),/chưa mở/);
 assert.match(gearRecipeRequirement(d,recipe),/kết thường/);
 assert.equal(gearRecipeSource(recipe),'/chronicles/blair?book=cinderella');
 c=decodeGameSave(encodeGameSave(fileCaseAction(c,d,'end'),d),d);
 assert.equal(gearRecipeUnlocked(c,recipe),true);
 assert.ok(!onFile(c,'review'));
 assert.equal(craftGear(c,d,options).gear[0].effectId,recipe.id);
});

test('Glass heel boosts only mode fire crits and hits matching fire weakness, including reserved exposure',()=>{
 const b=arena('forest_patrol',true),[a,,fire,neutral,physical]=b.actors;
 const crit=element=>criticalDamageMultiplier(a,d,{element});
 assert.equal(a.stats.attack,46);
 assert.equal(crit('fire'),1.5);
 for(const enemy of [fire,neutral,physical]){
  enemy.stats.defense=10;enemy.weaknesses=[];enemy.damageTypeWeaknesses=[];
 }
 fire.weaknesses=['fire'];physical.damageTypeWeaknesses=['physical'];
 until(b,a);a.resourceValues.hours=12;act(b,'ashlyn.mend');
 assert.equal(crit('fire'),1.9);assert.equal(crit('water'),1.5);
 until(b,a);act(b,'ashlyn.chime',neutral);
 const hits=()=>b.events.filter(e=>e.type==='damage'&&e.sourceId===a.id);
 const [boosted,normal,typeOnly]=hits().map(e=>e.amount);
 assert.ok(Math.abs(normal*1.5-typeOnly)<2);
 assert.ok(Math.abs(typeOnly*1.4-boosted)<2);
 until(b,a);act(b,'ashlyn.midnight',neutral);
 assert.equal(hits().length,7);
 for(const segment of [hits().slice(0,3),hits().slice(3,6)])
  assert.equal(new Set(segment.map(e=>e.amount)).size,1);
 for(const enemy of [fire,neutral,physical])assert.equal(enemy.statuses.find(s=>s.id==='exposure_fire').stacks,2);
 until(b,a,9);assert.equal(crit('fire'),1.5);
});
