import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,createBattle,executeAction,forecastBattleAction,getActor} from '../src/core/battle.js';
import {battleMaxMp,battleStat} from '../src/core/stat-values.js';
import {criticalChance,criticalDamageMultiplier,resolveCritical} from '../src/core/critical.js';
import {resolveRankedAbility} from '../src/core/skill-resolver.js';
import {seededRandom} from '../src/core/random.js';
import {restoreChronicleBattle,snapshotChronicleBattle} from '../src/core/chronicle-combat.js';
import {gearRecipeUnlocked} from '../src/core/gear-rules.js';
import {blueprintRecipeUnlocked,buyExclusiveRecipe} from '../src/core/blueprint-shop.js';

const content=await loadContent();
const near=(actual,expected,tolerance=1e-8)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} != ${expected}`);
const mpGear='vital_mp_share',wardGear='shield_team_resilience',moonGear='moonlight_follow_up';
const signatures={chloe:'chloe.velvet_paw',roland:'roland.march_baton',lionel:'lionel.signal_whistle',karin:'karin.blood_edge'};

function setup(party,{gear={},exclusive=[]}={}){
 const c=structuredClone(content),save=createGameSave(c);
 save.party=[...party];
 save.partyPresets[0].slots=[...party];
 save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];
 for(const [id,effects] of Object.entries(gear)){
  save.equipment[id]=effects.map(effectId=>{
   const key='rune_'+(++save.craftedGearSerial);
   save.gear.push({id:key,typeId:'t4_effect',effectId,stats:{}});
   return key;
  });
 }
 for(const id of exclusive){
  const templateId=signatures[id];
  save.unlockedExclusiveRecipes.push(templateId);
  save.exclusiveGear.push({templateId,statKey:'speed',statValue:5});
  save.equippedExclusiveGear[id]=templateId;
 }
 const b=createBattle(c,save,'forest_patrol',seededRandom(42));
 for(const a of b.actors.filter(a=>a.team==='enemy')){
  a.hp=a.stats.maxHp=100000;
  a.stats.defense=a.stats.resistance=0;
  a.weaknesses=[];a.damageTypeWeaknesses=[];a.resistances={};a.statuses=[];
 }
 return {b,c,save};
}
function target(b,id){return getActor(b,id);}
function queue(b,ids){b.queue=ids;b.cursor=0;}
function act(b,abilityId,targetId=activeActor(b).id){
 executeAction(b,{actorId:activeActor(b).id,abilityId,targetId});
 return [...b.events];
}
function attackAs(b,id,skill,targetId='enemy_0'){
 queue(b,[id,...b.actors.filter(a=>a.id!==id&&a.hp>0).map(a=>a.id)]);
 return act(b,skill,targetId);
}
const status=(a,id)=>a.statuses.find(s=>s.id===id);
function mark(a,id='guard') {a.statuses.push({id,remaining:3,sourceId:a.id,stacks:1});}

test('three recipes require KE3 and the four signatures unlock from blueprints',()=>{
 const save=createGameSave(content);
 for(const id of [mpGear,wardGear,moonGear])assert.equal(gearRecipeUnlocked(save,content.gearEffects[id]),false);
 save.claimedFirstClearRewards.push('north_ke_03');
 for(const id of [mpGear,wardGear,moonGear])assert.ok(gearRecipeUnlocked(save,content.gearEffects[id]));
 for(const id of Object.values(signatures)){
  const template=content.exclusiveGear[id];
  assert.equal(blueprintRecipeUnlocked(save,template),false);
  save.blueprints=10;
  const next=buyExclusiveRecipe(save,content,id);
  assert.equal(next.blueprints,0);
  assert.equal(blueprintRecipeUnlocked(next,template),true);
 }
});

test('Bình Sinh Lực checks living HP ratios at the actual end of main and extra and selects one tied wearer',()=>{
 const {b,c}=setup(['arthur','iris','elaine'],{gear:{arthur:[mpGear],iris:[mpGear]}});
 const a=target(b,'arthur'),i=target(b,'iris'),e=target(b,'elaine');
 near(a.stats.maxHp,c.characters.arthur.stats.maxHp*1.20);
 a.mp=i.mp=e.mp=0;
 b.extraTurnGrants.add(e.id);b.extraPhaseRequired=true;
 queue(b,['enemy_0']);
 act(b,'$defend');
 assert.equal(b.phase,'extra');assert.equal(i.mp,0);
 const round=b.round;
 const events=act(b,'$defend');
 assert.equal(b.round,round+1);
 assert.ok(events.some(event=>event.gearEffectId===mpGear&&event.sourceId==='arthur'));
 assert.equal(a.mp,0);
 assert.equal(i.mp,Math.ceil(battleMaxMp(c,i)*.06));
 assert.equal(events.filter(event=>event.gearEffectId===mpGear).length,1);
 a.hp=Math.round(a.stats.maxHp*.4);i.hp=Math.round(i.stats.maxHp*.7);
 queue(b,['enemy_0']);assert.equal(act(b,'$defend').some(event=>event.gearEffectId===mpGear),false);
 e.hp=0;i.mp=0;
 queue(b,['enemy_0']);assert.ok(act(b,'$defend').some(event=>event.gearEffectId===mpGear&&event.sourceId==='iris'));
 assert.equal(i.mp,0);
});

test('Huy Hiệu Đồng Thuẫn applies immediately and unshares when the last wearer shield is broken',()=>{
 const {b,c}=setup(['arthur','hildegard','garrek'],{gear:{hildegard:[wardGear],garrek:[wardGear]}});
 const a=target(b,'arthur'),h=target(b,'hildegard'),g=target(b,'garrek');
 const base=battleStat(c,a,'defense');
 near(battleStat(c,h,'defense'),c.characters.hildegard.stats.defense*1.15);
 attackAs(b,h.id,'hildegard.vanguard',h.id);
 near(battleStat(c,a,'defense'),base*1.15);
 near(battleStat(c,g,'resistance'),c.characters.garrek.stats.resistance*1.15);
 const enemy=target(b,'enemy_0');
 enemy.stats.attack=1000;h.hp=h.stats.maxHp=10000;
 attackAs(b,enemy.id,'$attack',h.id);
 assert.equal(h.shield,0);
 near(battleStat(c,a,'defense'),base);
 near(battleStat(c,h,'defense'),c.characters.hildegard.stats.defense*1.15);
});

function moonCast(gear={}){
 const fixture=setup(['arthur','iris','elaine'],{gear});
 for(const id of ['arthur','iris','elaine']){
  const actor=target(fixture.b,id);
  actor.stats.attack=100;delete actor.baseStats;
  const skill={id:id+'.test_moon',name:'Nguyệt thử',target:'enemy',cost:{mp:1},effects:[{type:'damage',damageType:'physical',element:'moon',multiplier:1}]};
  actor.abilities.push(skill.id);fixture.c.abilities[skill.id]=skill;
 }
 return fixture;
}

test('Vòng Trăng Hồi Âm amplifies Moon damage 20% or 40% for a Liên kích and only successful team dispels spend the quota',()=>{
 const control=moonCast({arthur:['echoing_edge']});
 const gears=Object.fromEntries(['arthur','iris','elaine'].map(id=>[id,['echoing_edge',moonGear]]));
 const {b,c}=moonCast(gears);
 const hitValues=events=>{
  const hits=events.filter(e=>e.type==='damage'&&e.sourceId==='arthur');
  return [hits.find(e=>e.targetId==='enemy_0').amount,hits.find(e=>e.targetId!=='enemy_0').amount];
 };
 const baseline=hitValues(attackAs(control.b,'arthur','arthur.test_moon'));
 const boosted=hitValues(attackAs(b,'arthur','arthur.test_moon'));
 near(boosted[0],baseline[0]*1.2,1);near(boosted[1],baseline[1]*1.4,1);
 assert.equal(b.gearTeamProcRounds?.party?.gear_moonlight_follow_up,undefined);
 const a=target(b,'arthur');
 assert.equal(status(a,'lunar_follow_up_momentum').remaining,3);
 near(battleStat(c,a,'attack'),120);
 const enemies=b.actors.filter(x=>x.team==='enemy');for(const enemy of enemies)mark(enemy,'true_strike');
 const events=attackAs(b,'iris','iris.test_moon');
 assert.ok(enemies.every(enemy=>!status(enemy,'true_strike')));
 assert.equal(events.filter(e=>e.type==='dispel'&&e.sourceId==='iris').length,enemies.length);
 assert.equal(b.gearTeamProcRounds.party.gear_moonlight_follow_up,b.round);
 for(const enemy of enemies)mark(enemy,'true_strike');
 attackAs(b,'elaine','elaine.test_moon');
 assert.ok(enemies.every(enemy=>status(enemy,'true_strike')));
 assert.equal(status(target(b,'elaine'),'lunar_follow_up_momentum').remaining,3);
});

test('Chloe doubles the existing debuff and gives the stronger of ATK/MAG gear-style Crit rates',()=>{
 const {b,c}=setup(['chloe','arthur'],{exclusive:['chloe']});
 const a=target(b,'arthur'),enemy=target(b,'enemy_0');
 a.stats.attack=90;a.stats.magic=30;delete a.baseStats;
 attackAs(b,'chloe','chloe.pounce',enemy.id);
 const debuff=status(enemy,'cat_intimidation');
 assert.equal(debuff.remaining,2);assert.deepEqual(debuff.appliedModifiers,{attack:-.20,magic:-.20});
 attackAs(b,'chloe','chloe.care','arthur');
 assert.equal(status(a,'chloe_critical_scaling').remaining,2);
 near(criticalChance(a,false,c),.60);
 near(criticalChance(a,true,c),.75);
 assert.equal(resolveCritical(b,a,{element:'moon'},{},true).critical,false);
});

test('Roland halves MP and cooldown, buffs both wrapped neighbors and spends a charge once per action',()=>{
 const {b,c}=setup(['roland','arthur','iris','karin'],{exclusive:['roland']});
 const r=target(b,'roland'),a=target(b,'arthur'),i=target(b,'iris'),k=target(b,'karin');
 const skill=resolveRankedAbility(c,r,'roland.march');
 const mp=r.mp;
 assert.equal(skill.cooldown,3);
 attackAs(b,r.id,skill.id,a.id);
 assert.equal(r.mp,mp-27);
 assert.deepEqual([...b.extraTurnGrants].sort(),['arthur','karin']);
 for(const x of [a,k])assert.equal(status(x,'roland_march_amp').charges,2);
 for(const x of [i,r])assert.equal(status(x,'roland_march_amp'),undefined);
 attackAs(b,k.id,'karin.sweep');
 assert.equal(status(k,'roland_march_amp').charges,1);
});

test('Lionel lowers live cooldowns by 3 at Lượt Thêm after a save/restore, then clears the pending effect',()=>{
 const {b,c}=setup(['lionel','hildegard'],{exclusive:['lionel']});
 const l=target(b,'lionel'),h=target(b,'hildegard');
 const mp=l.mp;
 assert.equal(resolveRankedAbility(c,l,'lionel.encore').cooldown,2);
 queue(b,[l.id,h.id,'enemy_0']);
 const preview=forecastBattleAction(b,{actorId:l.id,abilityId:'lionel.encore',targetId:h.id});
 assert.ok(preview);assert.equal(h.pendingExtraTurnCooldown,undefined);
 act(b,'lionel.encore',h.id);
 assert.equal(l.mp,mp-18);
 h.cooldowns['hildegard.gale']=5;
 act(b,'hildegard.vanguard');
 assert.equal(h.cooldowns['hildegard.vanguard'],3);
 const restored=restoreChronicleBattle(c,snapshotChronicleBattle(b)),recipient=target(restored,h.id);
 act(restored,'$defend');
 assert.equal(restored.phase,'extra');assert.equal(activeActor(restored).id,h.id);
 assert.equal(recipient.cooldowns['hildegard.vanguard'],0);
 assert.equal(recipient.cooldowns['hildegard.gale'],2);
 assert.equal(recipient.pendingExtraTurnCooldown,undefined);
 assert.ok(restored.events.some(e=>e.type==='cooldowns_reduced'&&e.sourceId===l.id&&e.targetId===h.id));
});

test('Karin converts current missing HP to Crit chance and damage with the shared caps and Blood Oath grants one Extra Turn',()=>{
 const {b,c}=setup(['karin','arthur'],{exclusive:['karin']});
 const k=target(b,'karin');k.hp=k.stats.maxHp*.85;
 near(criticalChance(k,false,c),.15);near(criticalDamageMultiplier(k,c),1.8);
 const oldHp=k.hp;
 attackAs(b,k.id,'karin.blood_oath',k.id);
 assert.ok(k.hp<oldHp);assert.ok(b.extraTurnGrants.has(k.id));
 near(criticalChance(k,false,c),1-k.hp/k.stats.maxHp);
 near(criticalDamageMultiplier(k,c),Math.min(2.5,1.5+2*(1-k.hp/k.stats.maxHp)));
 assert.equal(resolveCritical(b,k,{element:'moon'},{},true).critical,false);
});
