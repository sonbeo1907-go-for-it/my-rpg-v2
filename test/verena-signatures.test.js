import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave,decodeGameSave} from '../src/core/game-save.js';
import {createBattle,activeActor,getActor,executeAction,forecastBattleAction} from '../src/core/battle.js';
import {createArenaBattle} from '../src/core/arena.js';
import {resolveCharacter} from '../src/core/progression.js';
import {coefficientFactor,skillRules,masteryEnabled} from '../src/core/skill-rules.js';
import {skillUpgradeQuote,upgradeSkill} from '../src/core/skill-progression.js';
import {buyExclusiveRecipe} from '../src/core/blueprint-shop.js';
import {craftExclusive} from '../src/core/blacksmith.js';
import {exclusiveRollRange} from '../src/core/blacksmith-rules.js';
import {baseStatValue} from '../src/core/combat-math.js';
import {battleMaxMp,battleStat} from '../src/core/stat-values.js';
import {teamPhysicalGuard} from '../src/core/tactical-passives.js';
import {teamResourceState} from '../src/core/team-resources.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';
import {mpCost} from '../src/core/conditional-combat.js';
import {seededRandom} from '../src/core/random.js';
import {criticalDamageMultiplier,resolveCritical} from '../src/core/critical.js';
import {passivePresentation} from '../src/ui/skill-copy.js';

const c=await loadContent();
const names='aldric valery noctis finmel albeldo henrris lumine joshua arden mori viktor isabelle cerise flammelapis ember myonne verena'.split(' ');
const gearIds=Object.values(c.exclusiveGear).filter(g=>names.includes(g.characterId)).map(g=>g.id);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
const foe=(b,n=0)=>b.actors.filter(a=>a.team==='enemy')[n];
const mark=(a,id)=>a.statuses.find(s=>s.id===id);
const hits=(b,abilityId)=>b.events.filter(e=>e.type==='damage'&&e.abilityId===abilityId);
const reactions=(b,abilityId)=>b.events.filter(e=>e.type==='reaction'&&e.abilityId===abilityId);
function save(party, equip=[]) {
 const s=createGameSave(c);
 const slots=[...party];while(slots.length<4)slots.push(null);
 s.party=slots;s.partyPresets[0].slots=[...slots];
 s.unlockedCharacterIds=[...new Set([...s.unlockedCharacterIds,...party])];
 for(const g of equip){
  const id=gearIds.find(key=>c.exclusiveGear[key].characterId===g);
  s.unlockedExclusiveRecipes.push(id);
  s.exclusiveGear.push({templateId:id,statKey:'speed',statValue:exclusiveRollRange(c,'speed').min});
  s.equippedExclusiveGear[g]=id;
 }
 return s;
}
function setup(party,equip=party,arena=false) {
 const s=save(party,equip),b=arena?createArenaBattle(c,s,'mirror',42):createBattle(c,s,'forest_patrol',seededRandom(42),{enemyLevel:1});
 for(const a of b.actors){a.stats.maxHp=a.hp=100000;if(a.team==='enemy'){a.weaknesses=[];a.baseStats??={...a.stats};a.stats.defense=a.baseStats.defense=0;a.stats.resistance=a.baseStats.resistance=0;}}
 return b;
}
function queue(b,...actors){b.queue=actors.map(a=>typeof a==='string'?a:a.id);b.cursor=0;}
function act(b,actor,id,target=actor){executeAction(b,{actorId:actor.id,abilityId:id,targetId:typeof target==='string'?target:target.id});}
function cast(b,actor,id,target=actor){
 queue(b,actor,...b.actors.filter(a=>a.id!==actor.id&&a.hp>0));
 act(b,actor,id,target);
}
function until(b,round){
 let turns=0;
 while(b.round<round&&turns++<90){const actor=activeActor(b);act(b,actor,'$defend');}
 assert.equal(b.round,round);
}

test('official release cutoff includes Verena, upgrades a +3 skill and round-trips with PvP rank clamped',()=>{
 const roster=Object.values(c.characters).filter(a=>a.releaseId<=c.characters.verena.releaseId);
 for(const a of roster)assert.ok(masteryEnabled(c,a.id),a.id);
 for(const a of Object.values(c.characters).filter(a=>a.releaseId>81))assert.equal(masteryEnabled(c,a.id),false,a.id);
 let s=save(['verena']);s.originalPrisma=6;
 Object.assign(s.characters.verena,{level:50,limitBreakRank:3,skillRanks:{'verena.tomorrow':5}});
 for(const cost of [1,2,3]){assert.equal(skillUpgradeQuote(s,c,'verena','verena.tomorrow').originalCost,cost);s=upgradeSkill(s,c,'verena','verena.tomorrow');}
 s=decodeGameSave(encodeGameSave(s,c),c);
 assert.equal(s.originalPrisma,0);
 assert.equal(resolveRankedAbility(c,resolveCharacter(c,s,'verena'),'verena.tomorrow').skillRank,8);
 for(const a of createArenaBattle(c,s,'mirror',42).actors.filter(a=>a.definitionId==='verena'))
  assert.equal(resolveRankedAbility(c,a,'verena.tomorrow').skillRank,5);
});

test('all 17 characters have unlockable and craftable recipes with stable Valery ID',()=>{
 assert.equal(gearIds.length,17);
 assert.ok(gearIds.includes('valery.signature'));
 let s=createGameSave(c);
 Object.assign(s,{unlockedCharacterIds:Object.keys(c.characters),blueprints:170,coins:1000000,prismaFragments:1000000,recruitmentShards:10000,originalPrisma:100});
 for(const id of gearIds){
  assert.throws(()=>craftExclusive(s,c,id),/Shop/);
  s=buyExclusiveRecipe(s,c,id);s=craftExclusive(s,c,id,()=>.5);
 }
 assert.equal(s.blueprints,0);
 assert.deepEqual(decodeGameSave(encodeGameSave(s,c),c).exclusiveGear.map(g=>g.templateId).sort(),[...gearIds].sort());
});

test('Aldric refills after payment below 30%, leaves forecasts immutable and recharges after five real rounds',()=>{
 const b=setup(['aldric']),a=getActor(b,'aldric'),enemy=foe(b);
 const max=battleMaxMp(c,a);
 assert.equal(max,Math.floor(c.characters.aldric.stats.maxMp*1.5));
 a.mp=Math.ceil(max*.3)+mpCost(c.abilities['aldric.domain'],a,b);
 cast(b,a,'aldric.domain',enemy);
 assert.equal(a.mp,Math.ceil(max*.3));
 queue(b,a,enemy);const command={actorId:a.id,abilityId:'aldric.domain',targetId:enemy.id};
 forecastBattleAction(b,command);
 assert.equal(a.mp,Math.ceil(max*.3));
 act(b,a,'aldric.domain',enemy);assert.equal(a.mp,max);
 assert.equal(a.procRounds['exclusive:low_mp_refill'],1);
 until(b,5);a.mp=40;cast(b,a,'aldric.domain',enemy);assert.equal(a.mp,24);
 until(b,6);a.mp=40;cast(b,a,'aldric.domain',enemy);assert.equal(a.mp,max);
});

test('Valery doubles shield and Defend gains per action, gains a shot point only in form and keeps penetration',()=>{
 const b=setup(['valery','albeldo']),a=getActor(b,'valery'),ally=getActor(b,'albeldo'),enemy=foe(b);
 cast(b,a,'valery.shot',enemy);assert.equal(a.resourceValues.wind_focus,0);
 cast(b,a,'valery.focus');cast(b,ally,'albeldo.aegis',a);
 assert.equal(a.resourceValues.wind_focus,2);
 cast(b,a,'valery.shot',enemy);assert.equal(a.resourceValues.wind_focus,3);
 cast(b,enemy,'$defend');assert.equal(a.resourceValues.wind_focus,5);
 assert.equal(c.exclusiveGear['valery.signature'].passive.effects[0].ratio,.05);
});

test('Noctis six-evidence strike always crits for +30% crit damage, while five does not',()=>{
 const b=setup(['noctis']),a=getActor(b,'noctis'),enemy=foe(b);b.random=()=>.99;
 const evidence=teamResourceState(b,'party','evidence');
 evidence.value=5;cast(b,a,'noctis.sentence',enemy);
 assert.notEqual(hits(b,'noctis.sentence')[0].critical,true);
 evidence.value=6;a.cooldowns={};cast(b,a,'noctis.sentence',enemy);
 assert.equal(hits(b,'noctis.sentence')[0].critical,true);
 assert.equal(hits(b,'noctis.sentence')[0].criticalMultiplier,1.8);
 assert.equal(criticalDamageMultiplier(a,c),1.5);
});

test('Finmel takes Water damage triggers from other allies and builds only on actual resource gain',()=>{
 const b=setup(['finmel','lumine','arthur'],['finmel']),a=getActor(b,'finmel'),enemy=foe(b),l=getActor(b,'lumine');
 const mag=baseStatValue(a,'magic');
 cast(b,a,'finmel.needle',enemy);assert.equal(baseStatValue(a,'magic'),mag);
 cast(b,l,'lumine.verdict',enemy);assert.equal(baseStatValue(a,'magic'),mag+5);
 cast(b,getActor(b,'arthur'),'$attack',enemy);cast(b,getActor(b,'arthur'),'$attack',enemy);
 assert.equal(a.resourceValues.frost_crystal,3);assert.equal(baseStatValue(a,'magic'),mag+15);
 for(const actor of [a,getActor(b,'arthur')])actor.mp=100;
 cast(b,a,'finmel.entomb',enemy);assert.equal(a.resourceValues.frost_crystal,0);assert.equal(baseStatValue(a,'magic'),mag+15);
 cast(b,getActor(b,'arthur'),'$attack',enemy);assert.equal(mark(a,'finmel_signature_frost').stacks,3);
});

test('Albedo covers both direct damage types and Henrris buff ticks on main turns only',()=>{
 const b=setup(['albeldo','henrris']),a=getActor(b,'albeldo'),h=getActor(b,'henrris');
 a.baseStats={...a.stats,speed:90};
 assert.equal(teamPhysicalGuard(b,'party'),.3);assert.equal(teamPhysicalGuard(b,'party','magical'),.3);
 a.hp=0;assert.equal(teamPhysicalGuard(b,'party','magical'),0);
 const atk=battleStat(c,h,'attack');cast(b,h,'henrris.rend',foe(b));near(battleStat(c,h,'attack'),atk*1.3);
 assert.equal(mark(h,'henrris_signature_draw').remaining,4);
 b.phase='extra';cast(b,h,'$defend');assert.equal(mark(h,'henrris_signature_draw').remaining,4);
 b.phase='main';cast(b,h,'$defend');assert.equal(mark(h,'henrris_signature_draw').remaining,3);
});

test('Lumine gets a real Extra Turn; Mori and Ember receive adjusted CD, MP and buff duration',()=>{
 const b=setup(['lumine','mori','ember']),a=getActor(b,'lumine'),m=getActor(b,'mori'),e=getActor(b,'ember'),enemy=foe(b);
 queue(b,a,enemy);act(b,a,'lumine.armament');act(b,enemy,'$defend');
 assert.equal(b.phase,'extra');assert.equal(activeActor(b).id,a.id);
 act(b,a,'lumine.verdict',enemy);assert.equal(a.cooldowns['lumine.verdict'],1);
 for(const [id,mp,cd] of [['mori.unbound',12,2],['mori.storm',10,2],['ember.mark',10,0]]){
  const skill=resolveRankedAbility(c,id.startsWith('mori')?m:e,id);
  assert.equal(mpCost(skill,id.startsWith('mori')?m:e,b),mp);assert.equal(skill.cooldown,cd);
 }
 cast(b,e,'ember.cheer',e);assert.equal(mark(e,'ember_fervor').remaining,4);
});

test('Joshua crits inside Plan B on active and follow-up hits, and Verena snapshots mortgage before spending it',()=>{
 const b=setup(['joshua','verena']),j=getActor(b,'joshua'),v=getActor(b,'verena'),enemy=foe(b);
 b.random=()=>.99;
 cast(b,j,'joshua.duel',enemy);assert.notEqual(hits(b,'joshua.duel')[0].critical,true);
 j.hp=30000;cast(b,enemy,'$attack',j);assert.equal(j.activeMode,'plan_b');
 cast(b,j,'joshua.bite',enemy);assert.ok(hits(b,'joshua.bite')[0].critical);assert.ok(hits(b,'joshua.feast')[0].critical);
 const effect=c.abilities['joshua.bite'].effects[0];
 assert.equal(resolveCritical(b,j,{...effect,element:'moon'},{},false).critical,false);
 assert.equal(resolveCritical(b,j,effect,{},false,true).critical,false);
 b.random=()=>.15;v.stats.maxHp=v.hp=200;cast(b,v,'verena.pledge');
 mark(v,'life_mortgage').debtHp=20;
 cast(b,v,'verena.tomorrow',enemy);assert.equal(mark(v,'life_mortgage'),undefined);
 assert.ok(hits(b,'verena.tomorrow').every(h=>h.critical));
 assert.ok(b.extraTurnGrants.has(v.id));
});

test('Arden Regen carries the increased HP potency and restores MP at full HP after source falls',()=>{
 const b=setup(['arden','arthur'],['arden']),a=getActor(b,'arden'),ally=getActor(b,'arthur'),enemy=foe(b);
 ally.stats.maxHp=1000;ally.hp=100;ally.mp=0;
 queue(b,a,ally,enemy);act(b,a,'arden.poultice',ally);
 assert.equal(ally.hp,280);assert.equal(ally.mp,Math.ceil(battleMaxMp(c,ally)*.15));
 a.hp=0;ally.hp=ally.stats.maxHp;ally.mp=0;
 queue(b,enemy,ally);act(b,enemy,'$defend');
 assert.equal(ally.mp,Math.ceil(battleMaxMp(c,ally)*.15));
 assert.ok(b.events.some(e=>e.type==='mp_restore'&&e.sourceId===a.id&&e.targetId===ally.id));
});

test('Viktor and Isabelle use the strongest gear Crit bonus on a real gunpowder spend',()=>{
 const b=setup(['viktor','isabelle']),v=getActor(b,'viktor'),i=getActor(b,'isabelle'),enemy=foe(b,1);
 const powder=teamResourceState(b,'party','gunpowder');b.random=()=>.55;powder.value=3;
 cast(b,v,'viktor.execution',enemy);assert.notEqual(hits(b,'viktor.execution')[0].critical,true);
 const follow=hits(b,'isabelle.salute'),rank=coefficientFactor(8,skillRules(c)),atk=battleStat(c,i,'attack');
 assert.ok(follow.length>=2);
 assert.deepEqual([...new Set(follow.map(h=>h.amount))].sort((a,b)=>a-b),[Math.floor(atk*.85*rank),Math.floor(atk*1.25*rank)]);
 b.random=()=>.40;v.cooldowns={};powder.value=3;cast(b,v,'viktor.execution',enemy);
 assert.ok(hits(b,'viktor.execution')[0].critical);
 v.cooldowns={};powder.value=1;cast(b,v,'viktor.execution',enemy);
 assert.notEqual(hits(b,'viktor.execution')[0].critical,true);
 assert.match(passivePresentation(i,c).facts[0],/264,01% ATK chính \/ 179,52% ATK hai ô kề/);
});

test('Cerise counters once per shared round and signature counter damage is Rank 5 capped in Arena',()=>{
 const b=setup(['cerise','arthur'],['cerise'],true);
 const a=b.actors.find(a=>a.team==='party'&&a.definitionId==='cerise'),e=b.actors.find(a=>a.team==='enemy'&&a.definitionId==='cerise');
 const native=resolveRankedAbility(c,a,'cerise.formation');assert.equal(native.cooldown,3);
 assert.equal(a.passive.cooldownRounds,1);
 b.random=()=>.99;
 cast(b,e,'cerise.formation');
 assert.equal(reactions(b,'cerise.riposte').length,1);
 const hit=hits(b,'cerise.riposte')[0];assert.ok(hit?.pvpDamage);
 const attack=battleStat(c,a,'attack');
 assert.equal(hit.pvpDamage.before,Math.floor(attack*4.2*coefficientFactor(5,skillRules(c))));
 e.cooldowns={};e.activeMode=undefined;cast(b,e,'cerise.formation');
 assert.equal(reactions(b,'cerise.riposte').length,0);
 until(b,2);e.cooldowns={};e.activeMode=undefined;cast(b,e,'cerise.formation');
 assert.equal(reactions(b,'cerise.riposte').length,1);
});

test('Flammelapis repeats ranked Triều Kiếm Bạo Phá once on shield hit and Myonne restores her team',()=>{
 const b=setup(['flammelapis','myonne','noctis'],['flammelapis','myonne']),a=getActor(b,'flammelapis'),n=getActor(b,'noctis'),m=getActor(b,'myonne'),enemy=foe(b);
 b.random=()=>.99;enemy.shield=10;
 a.skillRanks={'flammelapis.tidebreak':5};const atk=battleStat(c,a,'attack'),before=a.mp;
 cast(b,a,'flammelapis.tidebreak',enemy);
 const onTarget=hits(b,'flammelapis.tidebreak').filter(h=>h.targetId===enemy.id);
 assert.equal(reactions(b,'flammelapis.tidebreak').length,1);
 assert.equal(onTarget.length,2);assert.equal(onTarget[0].absorbed,10);assert.equal(onTarget[1].absorbed,0);
 assert.equal(onTarget[0].amount+onTarget[0].absorbed,onTarget[1].amount);
 assert.equal(onTarget[1].amount,Math.floor(atk*2.6*coefficientFactor(5,skillRules(c))*1.7));assert.equal(a.mp,before-15);
 a.cooldowns={};cast(b,a,'flammelapis.tidebreak',enemy);assert.equal(reactions(b,'flammelapis.tidebreak').length,0);
 enemy.weaknesses=['dark'];for(const ally of [a,m,n])ally.mp=30;
 cast(b,n,'noctis.cut',enemy);
 for(const [actor,mp] of [[a,30],[m,30],[n,23]])assert.equal(actor.mp,mp+Math.ceil(battleMaxMp(c,actor)*.12));
 cast(b,n,'noctis.cut',enemy);assert.equal(b.events.filter(e=>e.type==='mp_restore'&&e.sourceId===m.id).length,0);
});
