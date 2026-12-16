import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave} from '../src/core/game-save.js';
import {createBattle,executeAction,getActor} from '../src/core/battle.js';
import {baseStatValue} from '../src/core/combat-math.js';
import {battleStat} from '../src/core/stat-values.js';
import {criticalChance,criticalDamageMultiplier,resolveCritical} from '../src/core/critical.js';
import {resolveCharacter} from '../src/core/progression.js';
import {characterBaseStats} from '../src/ui/character-base-stats.js';
import {craftGear} from '../src/core/gear-forge.js';
import {gearRecipeUnlocked} from '../src/core/gear-rules.js';
import {claimBattleReward} from '../src/core/economy.js';

const content=await loadContent();
const close=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-9, value+' != '+expected);

function setup(effects={},roll=.99,party=['arthur','iris','elaine','garrek']){
 const c=structuredClone(content),s=createGameSave(c);
 s.party=[...party];s.partyPresets[0].slots=[...party];
 s.unlockedCharacterIds=[...new Set([...s.unlockedCharacterIds,...party])];
 for(const [id,ids] of Object.entries(effects)){
  s.equipment[id]=ids.map(effectId=>{
   const item={id:'rune_'+(s.gear.length+1),typeId:'t4_effect',effectId,stats:{}};
   s.gear.push(item);return item.id;
  });
 }
 const b=createBattle(c,s,'forest_patrol',()=>roll);
 for(const enemy of b.actors.filter(a=>a.team==='enemy')){
  enemy.hp=enemy.stats.maxHp=10000;
  enemy.weaknesses=[];enemy.damageTypeWeaknesses=[];
 }
 return {b,c,s,a:getActor(b,party[0]),target:b.actors.find(a=>a.team==='enemy')};
}

function act(b,actor,abilityId,targetId=actor.id){
 b.queue=[actor.id,...b.actors.filter(a=>a!==actor&&a.hp>0).map(a=>a.id)];
 b.phase='main';b.cursor=0;
 executeAction(b,{actorId:actor.id,abilityId,targetId});
}

function addSkill(b,actor,skill){
 b.content.abilities[skill.id]=skill;
 actor.abilities.push(skill.id);
 return skill.id;
}

test('all 31 KE3 recipes unlock with the existing first clear and preserve their recipe prices',()=>{
 const ids=content.encounters.north_ke_03.firstClearRewards.map(r=>r.recipeId);
 assert.equal(ids.length,31);
 assert.equal(new Set(ids).size,31);
 const s=createGameSave(content);
 s.claimedFirstClearRewards=['east_ke_08','north_ke_01','north_ke_02'];
 assert.ok(ids.every(id=>!gearRecipeUnlocked(s,content.gearEffects[id])));
 s.coins=20000;s.prismaFragments=5000;s.gacha.totalPulls=1;
 s.gear=[{id:'gear_1',typeId:'t3_focused',stats:{attack:5}}];
 const craft={materialId:'gear_1',effectId:ids[0]};
 assert.throws(()=>craftGear(s,content,craft));
 const b=createBattle(content,s,'north_ke_03',()=>.99);b.outcome='victory';
 const clear=claimBattleReward(s,b,content);
 assert.ok(ids.every(id=>gearRecipeUnlocked(clear,content.gearEffects[id])));
 assert.equal(b.firstClearRewards.filter(r=>r.type==='gear_recipe').length,31);
 const forged=craftGear(clear,content,craft);
 assert.equal(clear.coins-forged.coins,18000);
 assert.equal(clear.prismaFragments-forged.prismaFragments,3200);
 const current={...s,claimedFirstClearRewards:[...s.claimedFirstClearRewards,'north_ke_03']};
 for(const effectId of ['vital_mp_share','shield_team_resilience','moonlight_follow_up']){
  const selection={materialId:'gear_1',effectId};
  assert.throws(()=>craftGear(s,content,selection),/điều kiện|mở/);
  const item=craftGear(current,content,selection);
  assert.equal(item.gear.at(-1).effectId,effectId);
  assert.equal(current.coins-item.coins,12000);
  assert.equal(current.prismaFragments-item.prismaFragments,2400);
 }
});

test('hearth uses the strongest living wearer, once per team at each main round start',()=>{
 const {b,c,a}=setup({arthur:['north_hearth_brooch'],iris:['north_hearth_brooch']});
 const iris=getActor(b,'iris'),elaine=getActor(b,'elaine');
 close(a.stats.maxHp,c.characters.arthur.stats.maxHp*1.25);
 assert.ok(a.stats.maxHp>iris.stats.maxHp);
 const endRound=()=>{b.queue=[elaine.id];b.cursor=0;b.phase='main';executeAction(b,{actorId:elaine.id,abilityId:'$defend',targetId:elaine.id});};
 const hp=elaine.hp-50;elaine.hp=hp;
 endRound();
 assert.equal(elaine.hp-hp,Math.ceil(a.stats.maxHp*.05));
 assert.equal(b.events.filter(e=>e.gearEffectId==='north_hearth_brooch').length,1);
 a.hp=0;elaine.hp=hp;
 endRound();
 assert.equal(elaine.hp-hp,Math.ceil(iris.stats.maxHp*.05));
});

test('shielded offense doubles only while shielded and flat gear is counted in sheet base stats',()=>{
 const {b,c,s,a}=setup({arthur:['north_warded_blade','north_steadfast_attack','north_crit_fire_magic']});
 const base=c.characters.arthur.stats;
 const sheet=characterBaseStats(c,'arthur',s.characters.arthur,s);
 assert.equal(sheet.attack,base.attack+16);
 assert.equal(sheet.magic,base.magic+5);
 close(battleStat(c,a,'attack'),(base.attack+16)*1.15);
 a.shield=20;
 close(battleStat(c,a,'attack'),(base.attack+16)*1.30);
 close(battleStat(c,a,'magic'),(base.magic+5)*1.30);
 a.shield=0;
 close(battleStat(c,a,'attack'),(base.attack+16)*1.15);
 assert.equal(criticalChance(a,true,c),0);
 const prepared=resolveCharacter(c,s,'arthur');
 assert.ok(baseStatValue(prepared,'attack')>sheet.attack);
});

test('element Crit gear observes both affinities and shares the global Crit damage cap',()=>{
 const {b,c,a}=setup({arthur:['north_crit_fire_attack','north_crit_sword_soul_magic','north_crit_fire_magic']},.01);
 const mixed={element:'fire',additionalElements:['sword_soul']};
 close(criticalDamageMultiplier(a,c,{element:'water'}),1.5);
 close(criticalDamageMultiplier(a,c,{element:'sword_soul'}),1.7);
 close(resolveCritical(b,a,mixed,{},true).multiplier,2.1);
 a.statuses.push({id:'clara_focus',remaining:2,appliedModifiers:{criticalDamageBonus:.5}});
 assert.equal(resolveCritical(b,a,mixed,{},true).multiplier,2.5);
 assert.equal(resolveCritical(b,a,{element:'fire',additionalElements:['moon']},{},true).critical,false);
});

test('precast shield gear modifies the casting stat before scaling and uses one bonus for the series',()=>{
 const {b,c,a}=setup({arthur:['north_ward_defense','north_ward_resistance']});
 const shield=addSkill(b,a,{id:'test.ke3_shield',name:'Khiên thử',target:'self',effects:[{type:'shield',scalingStat:'defense',multiplier:2}]});
 const baseDefense=battleStat(c,a,'defense');
 const baseResistance=battleStat(c,a,'resistance');
 act(b,a,shield);
 close(battleStat(c,a,'defense'),baseDefense*1.3);
 close(battleStat(c,a,'resistance'),baseResistance*1.3);
 assert.equal(a.shield,Math.round(Math.round(baseDefense*1.3*2)*1.3));
 assert.equal(a.statuses.find(s=>s.id==='ke3_ward_defense').remaining,3);
 for(let n=2;n>=0;n--){
  act(b,a,'$defend');
  assert.equal(a.statuses.find(s=>s.id==='ke3_ward_defense')?.remaining??0,n);
 }
});

test('Soul guard doubles its stat bonus on natural creation and refreshes taunt on explicit creation',()=>{
 const {b,c,a,target}=setup({tsukiha:['north_soul_vigil']},.99,['tsukiha','iris','elaine','garrek']);
 const base=c.characters.tsukiha.stats.defense;
 close(battleStat(c,a,'defense'),base*1.25);
 act(b,a,'tsukiha.ember',target.id);
 close(battleStat(c,a,'defense'),base*1.5);
 assert.equal(a.statuses.find(s=>s.id==='ke3_soul_vigil')?.remaining,3);
 b.teamResources.party.sword_soul.value=b.teamResources.party.sword_soul.max;
 const offering=addSkill(b,a,{id:'test.soul_offering',name:'Tạo Hồn Kiếm',target:'self',effects:[{type:'team_resource',resource:'sword_soul',amount:1}]});
 act(b,a,offering);
 assert.equal(a.statuses.filter(s=>s.id==='ke3_soul_vigil').length,1);
 assert.equal(a.statuses.find(s=>s.id==='ke3_soul_vigil')?.remaining,3);
 assert.ok(c.statuses.ke3_soul_vigil.taunt);
});

test('coin branches are exclusive and proc once per party across the same round',()=>{
 for(const [roll,dispel,enfeeble] of [[.1,true,false],[.5,false,true],[.95,true,true]]){
  const {b,a,target}=setup({arthur:['north_ruse'],iris:['north_ruse']},roll);
  const buff={id:'guard',stacks:1,remaining:3,sourceId:target.id};
  target.statuses.push(buff);
  act(b,a,'$attack',target.id);
  assert.equal(!target.statuses.includes(buff),dispel);
  assert.equal(target.statuses.some(s=>s.id==='ke3_enfeeble'),enfeeble);
  assert.equal(b.events.filter(e=>e.gearEffectId==='north_ruse').length,1);
  act(b,getActor(b,'iris'),'$attack',target.id);
  assert.equal(b.events.filter(e=>e.gearEffectId==='north_ruse').length,0);
 }
});
