import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave,decodeGameSave} from '../src/core/game-save.js';
import {createBattle,activeActor,executeAction,executeEnemyTurn,abilityAvailability,forecastBattleAction} from '../src/core/battle.js';
import {claimBattleReward} from '../src/core/economy.js';
import {trialSelection} from '../src/core/unrecorded-trials.js';
import {levelScaledEnemyStats} from '../src/core/enemy-scaling.js';
import {godPart,godHandBonus,godObserveHit,godRoundEnd,godAbility} from '../src/core/imprisoned-god.js';
import {normalizeGodLedger,godWeeklyState,godRewardPreview,godWeek,selectNameFrame,NAME_FRAMES} from '../src/core/imprisoned-rewards.js';
import {criticalChance,criticalDamageMultiplier} from '../src/core/critical.js';
import {receivedSupport} from '../src/core/status-policies.js';
import {partyReturnPath} from '../src/ui/party-navigation.js';
import {encounterReturnPath,questCatalog} from '../src/core/quest-catalog.js';
import {validateContent} from '../src/core/content.js';
const content=await loadContent(),id='imprisoned_protomut';
function save(){const s=createGameSave(content);s.claimedFirstClearRewards.push('north_ke_01','north_ke_02');return s;}
function fixture(conditions={},level=60){const s=save(),b=createBattle(content,s,id,()=>.99,{enemyLevel:level,trial:{level,conditions}});return {b,s,party:b.actors.filter(a=>a.team==='party')};}
function step(b){const a=activeActor(b);assert.ok(a);if(a.team==='enemy')executeEnemyTurn(b);else executeAction(b,{actorId:a.id,abilityId:'$defend',targetId:a.id});}
function toRound(b,n){let i=0;while(b.round<n&&!b.outcome&&i++<3000)step(b);assert.equal(b.round,n);}
function survive(b){for(const a of b.actors.filter(a=>a.team==='party')){a.stats.maxHp=1000000;a.hp=1000000;}}
function cast(b,actor,abilityId,targetId){b.queue=[actor.id,...b.actors.filter(a=>a.id!==actor.id&&a.hp>0).map(a=>a.id)];b.cursor=0;executeAction(b,{actorId:actor.id,abilityId,targetId},{endTurn:false});}
function attackFixture(effect){const f=fixture(),a=f.party[0];a.basicAttack=[{type:'damage',damageType:'physical',element:'plain',multiplier:1,...effect}];a.stats.attack=100;delete a.baseStats;return {...f,a};}
const io={heal:(b,a,n)=>{a.hp=Math.min(a.stats.maxHp,a.hp+n);},write(){},emit(){},warn(){}};
test('Protomut content validates, old trials stay isolated, 18 tiers score 60',()=>{
 assert.deepEqual(validateContent(content),[]);const d=content.trials.protomut;
 assert.equal(d.conditions.length,18);assert.equal(trialSelection(content,id,{level:90,conditions:Object.fromEntries(d.conditions.map(c=>[c.id,3]))}).score,60);
 assert.ok(!questCatalog(content,save(),{tab:'trial'}).some(e=>e.trialId));assert.equal(d.conditions.some(c=>c.tiers.some(t=>t.status==='deep_wounds')),false);
 assert.throws(()=>createBattle(content,createGameSave(content),id));
 assert.ok(content.encounters[id].enemies.every(k=>content.enemies[k].controlImmunities.includes('stun')&&content.enemies[k].weaknesses.length===0));
});
test('HP anchor Lv90 +50% is 70163 body, 39993 each hand; source data unchanged',()=>{
 const before=JSON.stringify(content.enemies),f=fixture({vital:3},90);
 assert.equal(godPart(f.b,'body').hp,70163);assert.equal(godPart(f.b,'left').hp,39993);assert.equal(godPart(f.b,'right').hp,39993);assert.equal(JSON.stringify(content.enemies),before);
 for(const level of [60,70,80,90]){const {b}=fixture({},level);assert.equal(godPart(b,'body').hp,levelScaledEnemyStats(content.enemies.protomut_body,level,content,1,content.encounters[id]).maxHp);}
});
test('body offense uses both hand HP fractions with fixed denominator and blessing reduces bonus only',()=>{
 const {b}=fixture();assert.equal(godHandBonus(b),1);godPart(b,'right').hp=0;assert.equal(godHandBonus(b),.5);
 b.moonlight.party={active:{id:'x',expiresAfterRound:10}};assert.equal(godHandBonus(b),.125);godPart(b,'left').hp=0;assert.equal(godHandBonus(b),0);
});
test('body death wins while living hands remain; killing hand alone does not win',()=>{
 const {b,a}=attackFixture({multiplier:10000});godPart(b,'right').hp=1;cast(b,a,'$attack',godPart(b,'right').id);assert.equal(b.outcome,null);
 godPart(b,'body').hp=1;cast(b,a,'$attack',godPart(b,'body').id);assert.equal(b.outcome,'victory');assert.ok(godPart(b,'left').hp>0);
});
test('actual Main+Extra progression settles regeneration and gauge only once',()=>{
 const {b,party}=fixture();survive(b);const body=godPart(b,'body'),left=godPart(b,'left');body.hp-=1000;left.hp=0;
 const grant={id:'test.extra',target:'self',effects:[{type:'grant_extra_turn'}],growthProfile:'fixed'};b.content={...b.content,abilities:{...b.content.abilities,[grant.id]:grant}};party[0].abilities.push(grant.id);while(activeActor(b).id!==party[0].id)step(b);executeAction(b,{actorId:party[0].id,abilityId:grant.id,targetId:party[0].id});toRound(b,2);assert.equal(b.trial.god.stacks,2);assert.equal(body.hp,body.stats.maxHp-1000+Math.ceil(body.stats.maxHp*.02));assert.equal(left.hp,0);
});
test('gain 2/1/0 is additive, capped and idempotent per round',()=>{
 for(const [blessing,hit,expected]of [[false,false,2],[true,false,1],[false,true,1],[true,true,0]]){const {b}=fixture();if(blessing)b.moonlight.party={active:{expiresAfterRound:1}};if(hit)b.trial.god.moonHitRound=b.round;godRoundEnd(b,io);assert.equal(b.trial.god.stacks,expected);godRoundEnd(b,io);assert.equal(b.trial.god.stacks,expected);}
});
test('only actual Moon hit by blessing bearer qualifies, not Revelation or commanded source',()=>{
 const {b,party}=fixture(),target=godPart(b,'body'),a=party[0];a.moonlightBlessings=['thunder_wrath'];
 godObserveHit(b,a,target,{element:'thunder'},10);assert.equal(b.trial.god.moonHitRound,0);
 godObserveHit(b,a,target,{element:'moon'},0);assert.equal(b.trial.god.moonHitRound,0);
 godObserveHit(b,{...a,actorKind:'moonlight'},target,{element:'moon'},10);assert.equal(b.trial.god.moonHitRound,0);
 godObserveHit(b,{...a,moonlightBlessings:[]},target,{element:'moon'},10);assert.equal(b.trial.god.moonHitRound,0);
 godObserveHit(b,a,target,{element:'thunder',additionalElements:['moon']},10);assert.equal(b.trial.god.moonHitRound,b.round);
});
test('final blessing round still reduces gain before expiration in actual progression',()=>{
 const {b}=fixture();survive(b);b.moonlight.party={allowed:[],slots:[],active:{id:'chaotic_eclipse',expiresAfterRound:1,activatedRound:1,anchors:[]},lastActivatedRound:1,revision:1};toRound(b,2);assert.equal(b.trial.god.stacks,1);
});
for(const [tier,cap]of [[0,60],[1,50],[2,40],[3,30]])test(`full cap ${cap} required, complete preparation round and entire gauge consumed`,()=>{
 const {b}=fixture({blood_moon:tier});survive(b);const body=godPart(b,'body'),ultimate=content.abilities['protomut.judgment'];assert.equal(b.trial.god.cap,cap);assert.equal(abilityAvailability(b,body,ultimate).ok,false);
 b.trial.god.stacks=cap-2;toRound(b,2);assert.equal(b.trial.god.stacks,cap);assert.equal(b.trial.god.readyRound,3);assert.equal(abilityAvailability(b,body,ultimate).ok,false);
 toRound(b,3);assert.equal(b.trial.god.stacks,cap);assert.equal(abilityAvailability(b,body,ultimate).ok,true);
 let i=0;while(activeActor(b).id!==body.id&&i++<20)step(b);
 const before=JSON.stringify(b.trial.god);forecastBattleAction(b,{actorId:body.id,abilityId:ultimate.id,targetId:b.actors.find(a=>a.team==='party').id});assert.equal(JSON.stringify(b.trial.god),before);
 executeEnemyTurn(b);assert.equal(b.trial.god.stacks,0);assert.equal(b.trial.god.readyRound,null);assert.ok(b.log.some(s=>s.includes('tiêu toàn bộ '+cap)));
});
test('left covers ordinary AoE packets; Moon bypasses cover; dead hand cannot cover later hits',()=>{
 const {b,a}=attackFixture();const left=godPart(b,'left'),body=godPart(b,'body');cast(b,left,'protomut.cover',left.id);
 const hp=body.hp,lhp=left.hp;cast(b,a,'$attack',body.id);assert.equal(body.hp,hp);assert.ok(left.hp<lhp);
 a.basicAttack[0].additionalElements=['moon'];cast(b,a,'$attack',body.id);assert.ok(body.hp<hp);
 delete a.basicAttack[0].additionalElements;left.hp=1;a.basicAttack[0].hits=2;const old=body.hp;cast(b,a,'$attack',body.id);assert.equal(left.hp,0);assert.ok(body.hp<old);
});
test('each original AoE packet redirects once, not extra invented packets',()=>{
 const {b,a}=attackFixture(),left=godPart(b,'left');const skill={id:'test.god_area',target:'all_enemies',growthProfile:'fixed',effects:[{type:'damage',damageType:'physical',element:'plain',multiplier:1}]};
 b.content={...b.content,abilities:{...b.content.abilities,[skill.id]:skill}};a.abilities.push(skill.id);cast(b,left,'protomut.cover',left.id);cast(b,a,skill.id,godPart(b,'body').id);
 const events=b.events.filter(e=>e.type==='damage'&&e.sourceId===a.id);assert.equal(events.length,3);assert.ok(events.every(e=>e.targetId===left.id));
});
test('right modifiers remain encounter-local and repeated resolution cannot duplicate echo',()=>{
 const {b}=fixture({right_echo:3,right_pierce:3}),a=godPart(b,'right'),skill=content.abilities['protomut.crush'];
 const first=godAbility(b,a,skill),second=godAbility(b,a,{...first,rankSource:skill});assert.equal(first.effects.length,2);assert.equal(second.effects.length,2);assert.equal(first.effects[0].penetration,.45);assert.equal(content.abilities[skill.id].effects.length,1);
});
test('healing/shield penalties do not affect MP; crit reductions happen after caps',()=>{
 const {b,party}=fixture({healing:3,shielding:3,crit_chance:3,crit_damage:3}),a=party[0];
 assert.equal(receivedSupport(content,a,100,'healingReceivedReduction'),70);assert.equal(receivedSupport(content,a,100,'shieldReceivedReduction'),70);
 a.gearEffects=[{effect:{type:'critical_chance',stat:'attack',atStat:1}}];a.exclusivePassives=[{type:'critical_chance_bonus',ratio:.9},{type:'critical_damage_bonus',ratio:2}];
 assert.equal(criticalChance(a,true,content),.7);
 const bare={...a,trialSupport:undefined};assert.equal(criticalDamageMultiplier(a,content),Math.max(1,criticalDamageMultiplier(bare,content)-.3));
});
test('weekly rewards grant only difference, 30 points fill12, repeats/other series do not farm',()=>{
 let campaign=save();const now=new Date('2026-11-29T12:00:00Z');
 for(const [points,expected]of [[0,2],[12,4],[20,7],[25,10],[30,12],[60,12]]){
  const conditions=Object.fromEntries(content.trials.protomut.conditions.map((c,i)=>[c.id,i<Math.floor(points/3)?3:i===Math.floor(points/3)?points%3:0]));
  const level=points===60?90:60;if(points===60)for(const k of Object.keys(conditions))conditions[k]=3;
  const b=createBattle(content,campaign,id,()=>.99,{enemyLevel:level,trial:{level,conditions}});b.outcome='victory';campaign=claimBattleReward(campaign,b,content,()=>{},now);assert.equal(campaign.originalPrisma,expected);const again=claimBattleReward(campaign,{...b,rewardClaimed:false},content,()=>{},now);assert.equal(again.originalPrisma,expected);
 }
 assert.equal(campaign.imprisonedLedger.earned,12);assert.equal(campaign.unrecordedLedger.earned,0);assert.ok(NAME_FRAMES.every(f=>selectNameFrame(campaign,f.id).imprisonedLedger.selectedFrame===f.id));
});
test('Monday Vietnam reset, clock rollback and claim serial preserved',()=>{
 const s=save();s.imprisonedLedger={week:'2026-11-23',earned:12,lastSerial:10,best:{[id]:60},selectedFrame:'prisma'};
 assert.equal(godWeek(new Date('2026-11-29T16:59:59Z')),'2026-11-23');assert.equal(godWeek(new Date('2026-11-29T17:00:00Z')),'2026-11-30');
 const next=godWeeklyState(s,new Date('2026-11-29T17:00:00Z'));assert.equal(next.earned,0);assert.equal(next.lastSerial,10);assert.equal(next.best[id],60);
 assert.equal(godWeeklyState(s,new Date('2026-11-20T00:00:00Z')).earned,12);assert.equal(godRewardPreview(s,{score:30},new Date('2026-11-29T17:00:00Z')).originalPrisma,12);
});
test('failed persistence leaves campaign and battle claim untouched for retry',()=>{
 const {b,s}=fixture();b.outcome='victory';const before=JSON.stringify(s);assert.throws(()=>claimBattleReward(s,b,content,()=>{throw Error('disk');}));assert.equal(JSON.stringify(s),before);assert.ok(!b.rewardClaimed);assert.equal(claimBattleReward(s,b,content).originalPrisma,2);
});
test('old and new save roundtrip, reject unearned frames and malformed ledger',()=>{
 const s=save();delete s.imprisonedLedger;const old=decodeGameSave(encodeGameSave(s,content),content);assert.deepEqual(old.imprisonedLedger,normalizeGodLedger());
 old.imprisonedLedger={week:'2026-11-23',earned:12,lastSerial:5,best:{[id]:40},selectedFrame:'silver'};assert.deepEqual(decodeGameSave(encodeGameSave(old,content),content).imprisonedLedger,old.imprisonedLedger);
 assert.throws(()=>selectNameFrame(s,'gold'));assert.throws(()=>normalizeGodLedger({...old.imprisonedLedger,earned:13}));assert.throws(()=>normalizeGodLedger({...old.imprisonedLedger,best:{[id]:61}}));
});
test('party and result return routes preserve Protomut condition selection',()=>{
 const path=encounterReturnPath(content,id,undefined,90,{level:90,conditions:{vital:3,blood_moon:2}});assert.ok(path.startsWith('/chronicles/imprisoned/protomut?'));assert.equal(partyReturnPath(path),path);
});

test('malformed anatomy, missing skills and fractional gauge limits fail content validation',()=>{
 for(const mutate of [d=>{d.parts.body=d.parts.left;},d=>{d.ultimateAbility='missing';},d=>{d.family='wrong';},d=>{d.conditions.find(c=>c.id==='blood_moon').tiers[0].gaugeCap=30.5;}]){const c=structuredClone(content);mutate(c.trials.protomut);assert.ok(validateContent(c).length>0);}
});
test('damage-kind reduction never leaks to effect damage and actual MP recovery is not penalized',()=>{
 const {b,party}=fixture({healing:3,shielding:3}),a=party[0];a.mp=0;const max=a.stats.maxMp;cast(b,a,'$defend',a.id);assert.equal(a.mp,Math.ceil(max*.05));
});
test('right final-tier echo is a true AoE and strongest body modifier still requires a full gauge',()=>{
 const {b,party}=fixture({right_echo:3,body_support:3,judgment_pierce:3}),right=godPart(b,'right'),body=godPart(b,'body');survive(b);
 cast(b,right,'protomut.crush',party[0].id);const hits=b.events.filter(e=>e.type==='damage'&&e.sourceId===right.id);assert.equal(hits.length,party.length+1);assert.equal(hits.filter(e=>e.area).length,party.length);
 assert.equal(abilityAvailability(b,body,content.abilities['protomut.judgment']).ok,false);
});
test('reduced Crit damage subtracts percentage points after the 200% cap',()=>{
 const {b,party}=fixture({crit_damage:3}),a=party[0],status=Object.values(content.statuses).find(s=>s.kind==='buff'&&s.modifiers?.criticalDamageBonus);
 a.statuses=[{id:status.id,remaining:3,stacks:1,appliedModifiers:{criticalDamageBonus:1}}];assert.equal(criticalDamageMultiplier(a,content),1.7);
});
test('healing modifiers and left guard do not change HP anchors or enemy templates',()=>{
 const base=fixture({},90).b,modified=fixture({healing:3,shielding:3,left_guard:3},90).b;for(const part of ['body','left','right'])assert.equal(godPart(base,part).stats.maxHp,godPart(modified,part).stats.maxHp);
});
