import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {changePresetSlot,createGameSave,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {abilityAvailability,activeActor,createBattle,executeAction,getActor} from '../src/core/battle.js';
import {battleStat} from '../src/core/stat-values.js';
import {criticalChance} from '../src/core/critical.js';
import {skillPresentation} from '../src/ui/skill-copy.js';

const original=await loadContent();
const mark='stella_res_mark';
const purge='stella.purge';
const finisher='stella.finisher';
const tide='stella.tide';

function setup(configure=()=>{},random=()=>.99){
 const content=structuredClone(original);
 for(const id of ['goblin','elder_frog']) Object.assign(content.enemies[id].stats,{maxHp:10000,resistance:0,speed:6});
 for(const id of ['goblin','elder_frog']){
  content.enemies[id].weaknesses=[];
  content.enemies[id].damageTypeWeaknesses=[];
 }
 configure(content);
 const campaign=createGameSave(content);
 campaign.unlockedCharacterIds.push('stella');
 campaign.party=['stella',null,null,null];
 campaign.partyPresets[0].slots=[...campaign.party];
 const battle=createBattle(content,campaign,'forest_patrol',random,{enemyLevel:1});
 return {content,battle,stella:getActor(battle,'stella'),enemies:battle.actors.filter(a=>a.team==='enemy')};
}
function act(battle,abilityId='$defend',target=activeActor(battle)){
 executeAction(battle,{actorId:activeActor(battle).id,abilityId,targetId:target.id});
 return battle.events;
}
function advanceUntil(battle,predicate){
 for(let i=0;!predicate()&&i<40;i++)act(battle);
 assert.ok(predicate());
}
const marked=enemies=>enemies.filter(a=>a.statuses.some(s=>s.id===mark));

test('Stella is an exclusive KE4 first-clear reward and old cleared saves gain her exactly once',()=>{
 const stella=original.characters.stella;
 assert.equal(stella.element,'water');
 assert.deepEqual(stella.stats,{maxHp:160,maxMp:100,attack:10,magic:34,defense:14,resistance:20,speed:16});
 assert.ok(Object.values(original.banners).every(b=>!b.characterPool.includes('stella')));
 const save=createGameSave(original);
 const oldSave=JSON.parse(encodeGameSave(save,original));
 delete oldSave.characters.stella;
 const read=()=>decodeGameSave(JSON.stringify(oldSave),original);
 assert.ok(!read().unlockedCharacterIds.includes('stella'));
 oldSave.claimedFirstClearRewards.push('north_ke_01','north_ke_02','north_ke_03','north_ke_04');
 const migrated=read();
 assert.equal(migrated.characters.stella.level,1);
 const picked=changePresetSlot(migrated,0,'stella');
 const roundTrip=decodeGameSave(encodeGameSave(picked,original),original);
 assert.equal(roundTrip.party[0],'stella');
 assert.equal(roundTrip.unlockedCharacterIds.filter(id=>id==='stella').length,1);
});

test('Stella marks the highest HP percentage at turn entry, keeps the mark through the extra phase and expires it at round end',()=>{
 const {battle,content,stella,enemies}=setup(c=>{
  Object.assign(c.enemies.goblin.stats,{maxHp:5000,speed:20,resistance:20});
  c.enemies.elder_frog.stats.resistance=20;
 });
 assert.equal(activeActor(battle),enemies[0]);
 assert.deepEqual(marked(enemies),[]);
 enemies[0].hp=Math.floor(enemies[0].stats.maxHp*.95);
 enemies[1].hp=Math.floor(enemies[1].stats.maxHp*.6);
 enemies[2].hp=Math.floor(enemies[2].stats.maxHp*.9);
 assert.ok(enemies[2].hp>enemies[0].hp);
 advanceUntil(battle,()=>activeActor(battle)===stella);
 assert.deepEqual(marked(enemies),[enemies[0]]);
 assert.ok(Math.abs(battleStat(content,enemies[0],'resistance')-16)<1e-8);
 battle.extraTurnGrants.add(stella.id);
 battle.extraPhaseRequired=true;
 enemies[0].hp=Math.floor(enemies[0].stats.maxHp*.7);
 act(battle);
 advanceUntil(battle,()=>battle.phase==='extra');
 assert.deepEqual(marked(enemies),[enemies[0],enemies[2]]);
 assert.ok(enemies[2].statuses.some(s=>s.id===mark&&s.expiresAfterRound===1));
 act(battle);
 assert.equal(battle.round,2);
 assert.deepEqual(marked(enemies),[]);
});

test('Stella combat mode boosts magic and crit for three shared rounds and uses activation cooldown',()=>{
 const {content,battle,stella,enemies}=setup(()=>{},()=>.1);
 assert.equal(activeActor(battle),stella);
 act(battle,tide);
 assert.equal(stella.mp,85);
 assert.equal(stella.activeMode,'rising_tide');
 assert.equal(stella.modeExpiresAfterRound,3);
 assert.ok(Math.abs(battleStat(content,stella,'magic')-45.9)<1e-8);
 assert.equal(criticalChance(stella,false,content),.12);
 assert.equal(criticalChance(stella,true,content),.27);
 advanceUntil(battle,()=>battle.round===2);
 const events=act(battle,purge,enemies[0]);
 assert.ok(events.some(e=>e.abilityId===purge&&e.type==='damage'&&e.critical));
 advanceUntil(battle,()=>battle.round===4);
 assert.equal(stella.activeMode,undefined);
 assert.equal(battleStat(content,stella,'magic'),34);
 assert.equal(criticalChance(stella,false,content),0);
 assert.equal(abilityAvailability(battle,stella,content.abilities[tide]).ok,false);
 advanceUntil(battle,()=>battle.round===5);
 assert.equal(abilityAvailability(battle,stella,content.abilities[tide]).ok,true);
 const facts=skillPresentation(content.abilities[tide],content.characters.stella,content).facts.join(' ');
 assert.match(facts,/\+12% tỷ lệ Bạo Kích/);
});

test('Stella dispels one buff and amplifies her finisher only above half HP',()=>{
 const {battle,stella,enemies}=setup();
 const [target]=enemies;
 target.statuses.push({id:'guard',remaining:1,sourceId:target.id,stacks:1},{id:'guard',remaining:1,sourceId:target.id,stacks:1});
 const events=act(battle,purge,target);
 assert.ok(events.some(e=>e.type==='damage'&&e.abilityId===purge&&e.targetId===target.id));
 assert.equal(target.statuses.filter(s=>s.id==='guard').length,1);
 assert.equal(stella.mp,94);
 assert.equal(stella.cooldowns[purge]??0,0);
 for(const [ratio,expected] of [[.51,243],[.5,187],[.49,187]]){
  const testBattle=setup();
  const enemy=testBattle.enemies[0];
  enemy.hp=enemy.stats.maxHp*ratio;
  const damage=act(testBattle.battle,finisher,enemy).find(e=>e.type==='damage'&&e.abilityId===finisher);
  assert.equal(damage?.amount,expected);
  assert.equal(testBattle.stella.mp,88);
 }
});
