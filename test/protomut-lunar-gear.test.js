import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave,decodeGameSave} from '../src/core/game-save.js';
import {resolveCharacter} from '../src/core/progression.js';
import {createBattle,getActor,activeActor,executeAction,executeEnemyTurn,forecastBattleAction} from '../src/core/battle.js';
import {gearRecipeUnlocked} from '../src/core/gear-rules.js';
import {gearRecipeSource,gearRecipeRequirement} from '../src/core/gear-effect-schema.js';
import {craftGear} from '../src/core/gear-forge.js';
import {syncTeamStatAuras} from '../src/core/knight-passives.js';
import {battleStat,battleMaxMp} from '../src/core/stat-values.js';
import {lunarGearRoundStart,lunarTeamGearGuard,lunarBlessingGearMultiplier,lunarOutgoingAmp} from '../src/core/lunar-support.js';
import {createArenaBattle} from '../src/core/arena.js';
import {createDungeonRun,advanceDungeonWave} from '../src/core/dungeon.js';
import {validateContent} from '../src/core/content.js';
const c=await loadContent(),ids=['moonlit_dew','moonlit_shelter','moonlit_chime'];
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol,`${a} != ${b}`);
function account(gear={},party=['noelle','flynn','aisha','arthur']){const s=createGameSave(c);s.party=party;s.partyPresets[0].slots=[...party];s.unlockedCharacterIds=[...new Set([...s.unlockedCharacterIds,...party])];for(const [id,list]of Object.entries(gear))for(const effectId of list){const key='rune_'+(++s.craftedGearSerial);s.gear.push({id:key,typeId:'t4_effect',effectId,stats:{}});(s.equipment[id]??=[]).push(key);}return s;}
function fixture(gear={}){const s=account(gear),b=createBattle(structuredClone(c),s,'forest_patrol',()=>.99);for(const a of b.actors.filter(a=>a.team==='enemy')){a.hp=a.stats.maxHp=1000000;a.stats.attack=a.stats.magic=0;a.stats.defense=a.stats.resistance=0;a.weaknesses=[];}return {b,s};}
function active(b,team='party',id='thunder_wrath',rounds=3){const state=b.moonlight[team];state.active={id,startedRound:b.round,expiresAfterRound:b.round+rounds-1,pulses:{},targets:b.actors.filter(a=>a.team!==team).map(a=>a.id),followUps:{}};state.slots=[];syncTeamStatAuras(b);}
function cast(b,id,ability,target){b.queue=[id,...b.actors.filter(a=>a.id!==id&&a.hp>0).map(a=>a.id)];b.cursor=0;executeAction(b,{actorId:id,abilityId:ability,targetId:target??b.actors.find(a=>a.team!==getActor(b,id).team&&a.hp>0).id},{endTurn:false});return [...b.events];}
function next(b){const n=b.round,events=[];let i=0;while(b.round===n&&!b.outcome&&i++<80){const a=activeActor(b);if(a.team==='enemy')executeEnemyTurn(b);else executeAction(b,{actorId:a.id,abilityId:'$defend',targetId:a.id});events.push(...b.events);}assert.equal(b.round,n+1);return events;}
function clean(b){for(const a of b.actors){a.passive=null;a.statuses=[];a.stats.maxHp=1000000;a.hp=1000000;a.stats.attack=100;a.stats.magic=100;a.stats.defense=a.stats.resistance=0;delete a.baseStats;a.shield=0;a.weaknesses=[];}}
test('three lunar recipes validate, require earned Protomut12 and route to its builder',()=>{
 assert.deepEqual(validateContent(c),[]);const s=createGameSave(c);
 for(const id of ids){const r=c.gearEffects[id];assert.equal(gearRecipeUnlocked(s,r),false);s.unrecordedLedger.best.song_chimera=33;assert.equal(gearRecipeUnlocked(s,r),false);s.imprisonedLedger.best.imprisoned_protomut=11;assert.equal(gearRecipeUnlocked(s,r),false);s.imprisonedLedger.best.imprisoned_protomut=12;assert.equal(gearRecipeUnlocked(s,r),true);delete s.imprisonedLedger.best.imprisoned_protomut;assert.equal(gearRecipeSource(r),'/chronicles/imprisoned/protomut');assert.match(gearRecipeRequirement(c,r),/12.*Protomut/);}
});
test('all three craft after Protomut12, roundtrip without spending achievement or weekly rewards',()=>{
 let s=createGameSave(c);s.coins=100000;s.prismaFragments=20000;s.gacha.totalPulls=3;s.gear=[1,2,3].map(n=>({id:'gear_'+n,typeId:'t3_focused',stats:{attack:5}}));
 const before=JSON.stringify(s);assert.throws(()=>craftGear(s,c,{effectId:ids[0],materialId:'gear_1'}));assert.equal(JSON.stringify(s),before);
 s.imprisonedLedger.best.imprisoned_protomut=12;
 for(const [i,id]of ids.entries())s=craftGear(s,c,{effectId:id,materialId:'gear_'+(i+1)});
 s=decodeGameSave(encodeGameSave(s,c),c);assert.deepEqual(s.gear.map(g=>g.effectId),ids);assert.equal(s.imprisonedLedger.best.imprisoned_protomut,12);assert.equal(s.imprisonedLedger.earned,0);
});
test('every wearer retains personal HP and offense modifiers, even when team auras deduplicate',()=>{
 const plain=account(),s=account({noelle:ids,flynn:ids});
 for(const id of ['noelle','flynn']){const a=resolveCharacter(c,plain,id),b=resolveCharacter(c,s,id);near(b.stats.maxHp,a.stats.maxHp*1.12);near(battleStat(c,b,'attack'),battleStat(c,a,'attack')*1.35);near(battleStat(c,b,'magic'),battleStat(c,a,'magic')*1.35);}
});
test('Bình Nguyệt Lộ gives18% HP when active, never heals for raising capacity, no drift after repeat sync/expiry',()=>{
 const {b}=fixture({noelle:['moonlit_dew']}),a=getActor(b,'noelle'),base=c.characters.noelle.stats.maxHp;near(a.stats.maxHp,base*1.12);a.hp=100;
 active(b);assert.equal(a.stats.maxHp,Math.floor(base*1.18));assert.equal(a.hp,100);for(let i=0;i<10;i++)syncTeamStatAuras(b);assert.equal(a.stats.maxHp,Math.floor(base*1.18));
 a.hp=a.stats.maxHp;b.moonlight.party.active=null;syncTeamStatAuras(b);assert.equal(a.stats.maxHp,Math.floor(base*1.12));assert.equal(a.hp,a.stats.maxHp);active(b);assert.equal(a.hp,Math.floor(base*1.12));
});
test('dynamic HP boost combines with MaxHP buffs once, preserves prepared baseline',()=>{
 const {b}=fixture({noelle:['moonlit_dew']}),a=getActor(b,'noelle');b.content.statuses.test_hp={id:'test_hp',kind:'buff',modifiers:{maxHp:.5}};a.statuses.push({id:'test_hp',remaining:3,stacks:1});
 active(b);assert.equal(a.stats.maxHp,Math.floor(200*1.18*1.5));b.moonlight.party.active=null;syncTeamStatAuras(b);assert.equal(a.stats.maxHp,Math.floor(200*1.12*1.5));
});
test('actual Main+Extra round transition restores8% MP once despite multiple holders and stunned holder',()=>{
 const {b}=fixture({noelle:['moonlit_dew'],flynn:['moonlit_dew']});active(b);getActor(b,'noelle').statuses.push({id:'stunned',remaining:2,stacks:1,sourceId:'enemy_0'});b.extraTurnGrants.add('aisha');
 for(const a of b.actors.filter(a=>a.team==='party'))a.mp=0;const events=next(b),restores=events.filter(e=>e.type==='mp_restore'&&['noelle','flynn'].includes(e.sourceId)&&e.targetId==='arthur');
 assert.equal(restores.length,1);assert.equal(restores[0].amount,Math.ceil(battleMaxMp(c,getActor(b,'arthur'))*.08));assert.equal(b.gearTeamProcRounds.party.gear_moonlit_dew,b.round);
 const count=Object.keys(b.gearTeamProcRounds.party).length;const mp=getActor(b,'arthur').mp;
 lunarGearRoundStart(b,{emit(){},write(){},restore(){throw Error('duplicate round recovery');}});assert.equal(getActor(b,'arthur').mp,mp);assert.equal(Object.keys(b.gearTeamProcRounds.party).length,count);
});
test('recovery absent without blessing or after all wearers die, never revives dead targets',()=>{
 const {b}=fixture({noelle:['moonlit_dew']});let calls=0;const io={emit(){},write(){},restore(){calls++;}};lunarGearRoundStart(b,io);assert.equal(calls,0);active(b);getActor(b,'noelle').hp=0;lunarGearRoundStart(b,io);assert.equal(calls,0);
});
test('team guard is15%, never30% for multiple wearers, affects direct HP and shield damage',()=>{
 for(const shield of [0,100000]){const results=[];for(const gear of [{},{noelle:['moonlit_shelter']},{noelle:['moonlit_shelter'],flynn:['moonlit_shelter']}]){const {b}=fixture(gear);clean(b);active(b);const a=getActor(b,'arthur'),enemy=getActor(b,'enemy_0');a.shield=shield;const events=cast(b,enemy.id,'$attack',a.id);const hit=events.find(e=>e.type==='damage');results.push(hit.amount+hit.absorbed);assert.equal(lunarTeamGearGuard(b,a),Object.keys(gear).length?.15:0);}assert.ok(results[1]<results[0]);assert.equal(results[1],results[2]);near(results[1],results[0]*.85,2);}
});
test('guard applies to periodic damage and shuts off when blessing or all sources disappear',()=>{
 const values=[];for(const gear of [{},{noelle:['moonlit_shelter']},{noelle:['moonlit_shelter'],flynn:['moonlit_shelter']}]){const {b}=fixture(gear);clean(b);active(b);const a=getActor(b,'arthur');a.statuses.push({id:'kai_poison',remaining:2,stacks:1,potency:100,sourceId:'enemy_0'});a.stats.speed=1000;const events=next(b);values.push(events.filter(e=>e.periodic&&e.targetId===a.id).at(-1)?.amount);}
 near(values[1],values[0]*.85,1);assert.equal(values[1],values[2]);const {b}=fixture({noelle:['moonlit_shelter']});active(b);getActor(b,'noelle').hp=0;assert.equal(lunarTeamGearGuard(b,getActor(b,'arthur')),0);getActor(b,'noelle').hp=100;b.moonlight.party.active=null;assert.equal(lunarTeamGearGuard(b,getActor(b,'arthur')),0);
});
test('global blessing gear boosts automatic and commanded damage once, not personal Moon or Noelle response',()=>{
 for(const commander of [false,true]){const values=[];for(const gear of [{},{arthur:['moonlit_chime']},{arthur:['moonlit_chime'],aisha:['moonlit_chime']}]){const {b}=fixture(gear);clean(b);active(b);let events;if(commander){getActor(b,'flynn').resourceValues.storm_charge=0;events=cast(b,'flynn','flynn.burst','enemy_0');}else events=next(b);values.push(events.filter(e=>e.type==='damage'&&e.sourceId==='moonlight_party'&&e.targetId==='enemy_0').at(-1)?.amount);assert.equal(lunarOutgoingAmp(b,getActor(b,'noelle'),{element:'thunder',additionalElements:['moon']}),1);}assert.ok(Number.isFinite(values[0]));near(values[1],values[0]*1.2,2);assert.equal(values[1],values[2]);}
});
test('aura supports all four blessings, no cross-team leak, stops if its only wearer falls',()=>{
 const {b}=fixture({arthur:['moonlit_chime'],noelle:['moonlit_shelter']});for(const id of ['thunder_wrath','bountiful_seed','nameless_song','chaotic_eclipse']){active(b,'party',id);assert.equal(lunarBlessingGearMultiplier(b,'party'),1.2);assert.equal(lunarTeamGearGuard(b,getActor(b,'arthur')),.15);assert.equal(lunarBlessingGearMultiplier(b,'enemy'),1);assert.equal(lunarTeamGearGuard(b,getActor(b,'enemy_0')),0);}getActor(b,'arthur').hp=0;assert.equal(lunarBlessingGearMultiplier(b,'party'),1);
});
test('forecast leaves HP capacities, aura and per-team round counters unchanged',()=>{
 const {b}=fixture({noelle:ids,flynn:ids});active(b);b.queue=['aisha',...b.actors.filter(a=>a.id!=='aisha').map(a=>a.id)];b.cursor=0;const before=JSON.stringify({actors:b.actors,moon:b.moonlight,procs:b.gearTeamProcRounds});forecastBattleAction(b,{actorId:'aisha',abilityId:'$defend',targetId:'aisha'});assert.equal(JSON.stringify({actors:b.actors,moon:b.moonlight,procs:b.gearTeamProcRounds}),before);
});
test('PvP keeps identical gear effects independently on both teams',()=>{
 const b=createArenaBattle(c,account({noelle:ids,flynn:ids}),'mirror',812);active(b,'party');active(b,'enemy');
 for(const team of ['party','enemy']){assert.equal(lunarBlessingGearMultiplier(b,team),1.2);assert.equal(lunarTeamGearGuard(b,b.actors.find(a=>a.team===team)),.15);}
 const calls=[];lunarGearRoundStart(b,{emit(){},write(){},restore(b,a,id,n){calls.push({team:a.team,n});}});assert.equal(calls.filter(x=>x.team==='party').length,4);assert.equal(calls.filter(x=>x.team==='enemy').length,4);
});
test('new dungeon room keeps gear capacity baseline, new encounter resets recovery state',()=>{
 const s=account({noelle:ids}),run=createDungeonRun(c,s,'gold_mine','easy',{random:()=>.99,rewardRandom:()=>.99});active(run.battle);const a=getActor(run.battle,'noelle'),hp=a.stats.maxHp;
 run.battle.outcome='victory';advanceDungeonWave(c,run);syncTeamStatAuras(run.battle);assert.equal(getActor(run.battle,'noelle').stats.maxHp,hp);const fresh=createBattle(c,s,'forest_patrol',()=>.99);assert.equal(getActor(fresh,'noelle').stats.maxHp,Math.floor(200*1.12));assert.equal(fresh.gearTeamProcRounds?.party?.gear_moonlit_dew,undefined);
});

test('Noelle personal follow-up is unaffected by another ally wearing the blessing damage aura',()=>{
 const values=[];for(const gear of [{},{arthur:['moonlit_chime']}]){const {b}=fixture(gear);active(b);const events=next(b);values.push(events.filter(e=>e.type==='damage'&&e.sourceId==='noelle'&&e.abilityId==='noelle.thunder'&&e.targetId==='enemy_0').at(-1)?.amount);}assert.ok(values[0]>0);assert.equal(values[1],values[0]);
});
test('real blessing expiration stops the next round MP proc and removes temporary HP capacity',()=>{
 const {b}=fixture({noelle:['moonlit_dew']});active(b);next(b);next(b);const events=next(b);assert.equal(b.round,4);assert.equal(b.moonlight.party.active,null);assert.equal(getActor(b,'noelle').stats.maxHp,Math.floor(200*1.12));assert.equal(events.filter(e=>e.type==='mp_restore'&&e.sourceId==='noelle'&&e.targetId==='arthur').length,0);
});
