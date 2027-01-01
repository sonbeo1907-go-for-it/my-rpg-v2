import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave,decodeGameSave} from '../src/core/game-save.js';
import {activeActor,planAutoBattleTurn,createBattle,executeAction,forecastBattleAction,getActor,abilityAvailability} from '../src/core/battle.js';
import {battleStat,battleMaxMp} from '../src/core/stat-values.js';
import {criticalDamageMultiplier} from '../src/core/critical.js';
import {baseStatValue} from '../src/core/combat-math.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';
import {skillPresentation} from '../src/ui/skill-copy.js';
import {combatModeCountdown} from '../src/ui/combat-presentation.js';
import {combatTimeline} from '../src/ui/combat-timeline.js';

const d=await loadContent();
const status=(actor,id)=>actor.statuses.find(s=>s.id===id);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
function setup(...ids){
 const save=createGameSave(d);
 save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...ids])];
 save.party=Array.from({length:4},(_,i)=>ids[i]??null);
 save.partyPresets[0].slots=[...save.party];
 const b=createBattle(d,decodeGameSave(encodeGameSave(save,d),d),'forest_patrol',()=>.98);
 const get=id=>getActor(b,id);
 for(const foe of b.actors.filter(a=>a.team==='enemy')){
   foe.hp=foe.stats.maxHp=100000;
   foe.weaknesses=[];
 }
 function turn(id,round=b.round,phase='main'){
   for(let i=0;i<60;i++){
     const a=activeActor(b);
     if(a.id===id&&round===b.round&&b.phase===phase)return a;
     assert.ok(b.round<=round,'missed '+id+' round '+round);
     executeAction(b,{actorId:a.id,abilityId:'$defend',targetId:a.id});
   }
   assert.fail('too many turns');
 }
 function cast(actorId,abilityId,targetId='enemy_1'){
   assert.equal(activeActor(b).id,actorId);
   executeAction(b,{actorId,abilityId,targetId});
 }
 return {b,get,turn,cast};
}

test('Guild roster counts mixed tags, includes Gilbert and grants flat stats once to outsiders',()=>{
 for(const id of ['ares','gilbert'])assert.ok(d.banners.standard.characterPool.includes(id));
 const {b,get,turn}=setup('gilbert','ares','elise','arthur');
 for(const id of ['gilbert','ares','elise','arthur']){
   const a=get(id);
   for(const stat of ['attack','magic'])assert.equal(baseStatValue(a,stat),d.characters[id].stats[stat]+10);
   a.mp=0;
 }
 while(b.round===1){
   const actor=activeActor(b);
   executeAction(b,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 }
 // Defending recovers another 5% independently, including for the non-hunter.
 for(const id of ['gilbert','ares','elise','arthur']){
   const mp=battleMaxMp(d,get(id));
   assert.equal(get(id).mp,Math.ceil(mp*.05)+(id==='arthur'?0:Math.ceil(mp*.12)),id);
 }
 assert.equal(b.phase,'main');
 const few=setup('gilbert','ares','qilin','arthur');
 assert.equal(baseStatValue(few.get('ares'),'attack'),38);
 const many=setup('gilbert','ares','amelia','clara');
 assert.equal(baseStatValue(many.get('ares'),'attack'),48);
});

test('The selected hunter grants both extra turns and a higher four-round buff',()=>{
 for(const hunter of [false,true]){
   const other=hunter?'ares':'arthur';
   const {b,turn,cast,get}=setup('gilbert',other);
   turn('gilbert');cast('gilbert','gilbert.pair',other);
   for(const id of ['gilbert',other]){
     const buff=status(get(id),'gilbert_pair');
     for(const key of ['attack','magic'])close(buff.appliedModifiers[key],hunter?.6:.4);
     assert.equal(b.extraTurnGrants.has(id),hunter);
   }
   if(hunter){
     turn('gilbert',1,'extra');
     assert.equal(get('gilbert').mp,82);
   }
   turn('gilbert',4);
   assert.ok(status(get(other),'gilbert_pair'));
   turn('gilbert',5);
   assert.ok(!status(get(other),'gilbert_pair'));
 }
});

test('Horn gives four 45% charges to guild and two 30% charges to others after impact, spends once per action',()=>{
 const {b,turn,cast,get}=setup('gilbert','ares','arthur');
 turn('gilbert');
 const before=get('gilbert').mp;
 cast('gilbert','gilbert.horn');
 assert.equal(before-get('gilbert').mp,15);
 assert.equal(d.abilities['gilbert.horn'].effects[0].multiplier,5.5);
 for(const id of ['gilbert','ares','arthur']){
   const buff=status(get(id),'gilbert_horn');
   assert.equal(buff.charges,id==='arthur'?2:4);
   close((buff.appliedModifiers??d.statuses.gilbert_horn.modifiers).damageBonus,id==='arthur'?.30:.45);
 }
 turn('ares');cast('ares','ares.twin');
 assert.equal(b.events.filter(e=>e.type==='damage'&&e.abilityId==='ares.twin').length,2);
 assert.equal(status(get('ares'),'gilbert_horn').charges,3);
 turn('gilbert',2);cast('gilbert','gilbert.mark');
 assert.ok(status(get('enemy_1'),'gilbert_mark'));
 assert.equal(status(get('gilbert'),'gilbert_horn').charges,3);
});

test('Warpath refreshes only on paid recasts, caps at tier 3, expires and restarts',()=>{
 const {b,turn,cast,get}=setup('ares');
 const a=turn('ares');
 close(criticalDamageMultiplier(a,d),1.5);
 b.extraTurnGrants.add(a.id);b.extraPhaseRequired=true;
 const cmd={actorId:a.id,abilityId:'ares.fury',targetId:a.id};
 for(const [round,tier,attack,duration] of [[1,1,.4,5],[5,2,.6,6],[9,3,.9,7],[13,3,.9,7]]){
   turn('ares',round);
   const prediction=getActor(forecastBattleAction(b,cmd),'ares');
   assert.equal(prediction.modeRenewalTier,tier);
   assert.equal(prediction.mp,a.mp-20);
   executeAction(b,cmd);
   assert.equal(a.modeRenewalTier,tier);
   assert.equal(a.modeExpiresAfterRound,round+duration-1);
   close(combatModeCountdown(a,round+1).fraction,(duration-1)/duration);
   close(battleStat(d,a,'attack'),38*(1+attack));
   close(criticalDamageMultiplier(a,d),1.85);
   if(round===1){
     turn('ares',1,'extra');
     assert.equal(a.modeExpiresAfterRound,5);
     assert.ok(!abilityAvailability(b,a,d.abilities['ares.fury']).ok);
     turn('ares',4);
     assert.ok(!abilityAvailability(b,a,d.abilities['ares.fury']).ok);
   }
 }
 turn('ares',19);assert.equal(a.modeRenewalTier,3);
 turn('ares',20);assert.ok(!a.activeMode);assert.equal(a.modeRenewalTier,undefined);
 close(criticalDamageMultiplier(a,d),1.5);
 cast('ares','ares.fury','ares');
 assert.equal(a.modeRenewalTier,1);assert.equal(a.modeExpiresAfterRound,24);
});

test('Ares scales ATK with rank, always pierces defense on crit and amplifies basic and skill hits only in mode',()=>{
 const {b,turn,cast,get}=setup('ares');
 const a=turn('ares');
 const foe=get('enemy_1');
 foe.stats.defense=40;
 const hit=(id,crit=false)=>{
   a.enhancementEffects={crit_chance:crit?1:0};
   return forecastBattleAction(b,{actorId:a.id,abilityId:id,targetId:foe.id}).events.find(e=>e.type==='damage');
 };
 assert.equal(hit('ares.cleave').amount,Math.floor(38*12-40*.55));
 const crit=hit('ares.cleave',true);
 assert.ok(crit.critical);
 assert.equal(crit.amount,Math.floor(Math.floor(38*12-40*.65*.55)*1.5));
 const preview=resolveRankedAbility(d,a,'ares.fury',5);
 close(preview.effects[0].modeAppliedModifiers.attack,.4*1.05**4);
 assert.match(JSON.stringify(skillPresentation(d.abilities['ares.fury'],a,d)),/90%/);
 cast('ares','ares.fury','ares');turn('ares',2);
 foe.statuses=foe.statuses.filter(s=>s.id!=='guard');
 assert.equal(hit('ares.cleave').amount,Math.floor((38*1.4*12-40*.55)*1.35));
 assert.equal(hit('$attack').amount,Math.floor((38*1.4-40*.55)*1.35));
});

test('Ares cuts are synchronized with contact and never shake for misses or reduced motion',()=>{
 for(const id of ['ares.twin','ares.cleave']){
   const {b,turn,cast}=setup('ares');
   turn('ares');cast('ares',id);
   const events=b.events.filter(e=>e.abilityId===id);
   const plan=options=>combatTimeline(events,d,options).frames;
   const normal=plan({}),cuts=normal.filter(f=>f.kind==='signature');
   const hits=normal.filter(f=>f.kind==='hurt');
   assert.equal(cuts.length,id==='ares.twin'?2:1);
   assert.equal(hits.length,cuts.length);
   cuts.forEach((cut,i)=>{
     assert.ok(cut.shake>0);
     assert.equal(cut.reverse,i===1);
     assert.equal(cut.at+cut.contactDelay,hits[i].at);
     assert.equal(cut.targetId,'enemy_1');
   });
   assert.ok(plan({speed:'fast'}).find(f=>f.kind==='hurt').at<hits[0].at);
   assert.ok(!plan({reduced:true}).some(f=>f.shake||f.kind==='signature'));
   const miss=events.map(e=>e.type==='damage'?{...e,type:'dodge'}:e);
   assert.ok(!combatTimeline(miss,d).frames.some(f=>f.shake));
 }
});

test('Auto can renew a running stance before it drops in a long fight',()=>{
 const {b,turn,get,cast}=setup('ares');
 turn('ares');cast('ares','ares.fury','ares');
 turn('ares',5);
 const next=planAutoBattleTurn(b);
 assert.equal(next.abilityId,'ares.fury');
 assert.equal(get('ares').modeRenewalTier,1);
 executeAction(b,next);
 assert.equal(get('ares').modeRenewalTier,2);
});
