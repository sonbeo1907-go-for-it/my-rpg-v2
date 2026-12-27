import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {upgradeSkill,skillUpgradeQuote} from '../src/core/skill-progression.js';
import {skillPresentation} from '../src/ui/skill-copy.js';
import {createGameSave} from '../src/core/game-save.js';
import {activeActor,createBattle,executeAction,getActor,targetsFor,DEFEND} from '../src/core/battle.js';
import {battleBaseStat,battleMaxMp,battleStat} from '../src/core/stat-values.js';
import {criticalChance,resolveCritical} from '../src/core/critical.js';
import {skillDamageBonus} from '../src/core/damage-amplification.js';
import {activeStatuses} from '../src/core/status-state.js';
import {resolveCharacter} from '../src/core/progression.js';
import {gearRecipeUnlocked,gearItemStatBonuses} from '../src/core/gear-rules.js';

const definitions=await loadContent();
function fixture(party=['ellen','sabrina','lucien','lyon'],prepare=save=>save){
 const content=structuredClone(definitions);
 const save=createGameSave(content);
 save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];
 save.party=party;
 save.partyPresets[0].slots=[...party];
 const battle=createBattle(content,prepare(save,content),'forest_patrol',()=>.99);
 const enemies=battle.actors.filter(actor=>actor.team==='enemy');
 for(const enemy of enemies){enemy.hp=enemy.stats.maxHp=10000;enemy.stats.attack=8;}
 content.abilities['test.two_hits']={id:'test.two_hits',name:'Đòn kép',target:'enemy',effects:[{
  type:'damage',damageType:'physical',element:'plain',multiplier:1,hits:2,unavoidable:true,
 }]};
 for(const enemy of enemies)enemy.abilities.push('test.two_hits');
 return {battle,content,save,enemies,ellen:getActor(battle,'ellen'),sabrina:getActor(battle,'sabrina')};
}
function cast(battle,actor,abilityId,target=actor,allyTargetId){
 battle.queue=[actor.id,...battle.actors.filter(other=>other.id!==actor.id).map(other=>other.id)];
 battle.cursor=0;
 executeAction(battle,{actorId:actor.id,abilityId,targetId:target.id,allyTargetId});
 return battle.events;
}
function nextRound(battle){
 const next=battle.round+1;
 for(let n=0;n<20&&battle.round<next;n++){
  const actor=activeActor(battle);
  executeAction(battle,{actorId:actor.id,abilityId:DEFEND.id,targetId:actor.id});
 }
 assert.equal(battle.round,next);
}
const status=(actor,id)=>actor.statuses.find(item=>item.id===id);
const counters=events=>events.filter(event=>event.type==='reaction'&&event.kind==='counter');

test('Valmont stat passives and the Valmont signet recognize both household staff',()=>{
 const {content,save,ellen,sabrina}=fixture();
 const withoutStaff=fixture(['arthur','fiona','lucien','lyon']).save;
 const magic=campaign=>resolveCharacter(content,campaign,'lucien').stats.magic;
 assert.equal(magic(save),magic(withoutStaff)+4);
 for(const actor of [ellen,sabrina]){
  assert.equal(actor.affiliation,'house_valmont');
  assert.ok(actor.tags.includes('valmont'));
  assert.equal(gearItemStatBonuses(content,{effectId:'north_valmont_signet'},actor.affiliation).attack,12);
 }
});

test('Ellen stacks per action, forces single-target hits and counters twice per round with the actual anchor',()=>{
 const {battle,content,ellen,enemies}=fixture();
 cast(battle,enemies[1],'test.two_hits',ellen);
 assert.equal(status(ellen,'ellen_watchful').stacks,1);
 assert.equal(status(ellen,'ellen_watchful').expiresAfterRound,4);
 assert.equal(criticalChance(ellen,false,content),.12);
 const defense=battleBaseStat(content,ellen,'defense');
 cast(battle,ellen,'ellen.watch');
 assert.equal(battleBaseStat(content,ellen,'defense'),defense+8);
 assert.equal(ellen.modeExpiresAfterRound,5);
 assert.ok(activeStatuses(ellen).some(item=>item.id==='taunt'&&item.modeBound));
 assert.deepEqual(targetsFor(battle,enemies[1],content.abilities['test.two_hits']).map(actor=>actor.id),[ellen.id]);
 const events=cast(battle,enemies[1],'test.two_hits',ellen);
 assert.equal(counters(events).length,1);
 const hits=events.filter(event=>event.type==='damage'&&event.abilityId==='ellen.riposte');
 assert.equal(hits.length,3);
 assert.equal(hits.filter(event=>event.primary).length,1);
 assert.equal(hits.find(event=>event.primary).targetId,enemies[1].id);
 assert.equal(criticalChance(ellen,false,content),.24);
 assert.equal(counters(cast(battle,enemies[1],'test.two_hits',ellen)).length,1);
 assert.equal(counters(cast(battle,enemies[1],'test.two_hits',ellen)).length,0);
 nextRound(battle);
 assert.equal(counters(cast(battle,enemies[1],'test.two_hits',ellen)).length,1);
});

test('Ellen Skill 1 can be upgraded and raises both counter coefficients in preview and battle',()=>{
 const run=(rank)=> {
  const {battle,content,ellen,enemies}=fixture(undefined,(save,content)=>{
   save.characters.ellen.level=50;
   save.characters.ellen.limitBreakRank=3;
   save.coins=100000;
   const quote=skillUpgradeQuote(save,content,'ellen','ellen.watch');
   assert.ok(quote.ok);
   assert.ok(skillPresentation(quote.next,content.characters.ellen,content).facts.some(fact=>/605%.*396%/.test(fact)));
   for(let i=1;i<rank;i++)save=upgradeSkill(save,content,'ellen','ellen.watch');
   return save;
  });
  for(const enemy of enemies){
   enemy.stats.defense=0;
   if(enemy.baseStats)enemy.baseStats.defense=0;
  }
  const info=skillPresentation(content.abilities['ellen.watch'],ellen,content);
  const coefficients=info.facts.find(fact=>fact.startsWith('Phản công '));
  cast(battle,ellen,'ellen.watch');
  const hits=cast(battle,enemies[1],'test.two_hits',ellen)
    .filter(event=>event.type==='damage'&&event.abilityId==='ellen.riposte');
  return {coefficients,main:hits.find(event=>event.primary).amount,side:hits.find(event=>!event.primary).amount};
 };
 const base=run(1),upgraded=run(5),factor=1.1**4;
 assert.match(base.coefficients,/550%.*360%/);
 assert.match(upgraded.coefficients,/805,26%.*527,08%/);
 for(const key of ['main','side'])assert.ok(Math.abs(upgraded[key]-base[key]*factor)<2,JSON.stringify({key,base,upgraded}));
});

test('Sabrina responds to enemy skills, raises and refreshes her aura on counters, and spends amp per counter',()=>{
 const {battle,content,ellen,sabrina,enemies}=fixture();
 cast(battle,ellen,'ellen.watch');
 const baseAttack=battleBaseStat(content,ellen,'attack');
 cast(battle,sabrina,'sabrina.lead');
 cast(battle,sabrina,'sabrina.cue',ellen);
 assert.equal(battleBaseStat(content,ellen,'attack'),baseAttack+4);
 const charge=()=>status(ellen,'sabrina_counter_orders')?.charges;
 cast(battle,ellen,'ellen.edge',enemies[1]);
 assert.equal(charge(),3);
 assert.equal(skillDamageBonus(content,ellen,enemies[1],false,'physical',['water'],content.abilities['ellen.riposte'],'counter'),.4);
 nextRound(battle);
 assert.equal(status(sabrina,'sabrina_team_order'),undefined);
 cast(battle,enemies[1],'test.two_hits',ellen);
 assert.equal(status(sabrina,'sabrina_team_order').expiresAfterRound,4);
 assert.ok(battleStat(content,sabrina,'attack')>battleBaseStat(content,sabrina,'attack'));
 assert.equal(charge(),2);
 assert.equal(battleBaseStat(content,ellen,'attack'),baseAttack+8);
 assert.equal(sabrina.modeExpiresAfterRound,4);
 cast(battle,enemies[1],'test.two_hits',ellen);
 assert.equal(charge(),1);
 assert.equal(battleBaseStat(content,ellen,'attack'),baseAttack+12);
 nextRound(battle);
 cast(battle,enemies[1],'test.two_hits',ellen);
 assert.equal(charge(),undefined);
 assert.equal(sabrina.modeExpiresAfterRound,5);
 assert.equal(battleBaseStat(content,ellen,'attack'),baseAttack+12);
 for(let n=0;n<3;n++)nextRound(battle);
 assert.equal(sabrina.activeMode,undefined);
 assert.equal(battleBaseStat(content,ellen,'attack'),baseAttack);
});

test('Sabrina Skill 1 uses buff Rank for every counter aura tier',()=>{
 const {battle,content,ellen,sabrina,enemies}=fixture(undefined,(save,content)=>{
  save.characters.sabrina.level=50;
  save.characters.sabrina.limitBreakRank=3;
  save.coins=100000;
  const quote=skillUpgradeQuote(save,content,'sabrina','sabrina.lead');
  assert.ok(quote.ok);
  assert.ok(skillPresentation(quote.next,content.characters.sabrina,content).facts.some(fact=>/4,2 ATK.*12,6/.test(fact)));
  for(let rank=1;rank<5;rank++)save=upgradeSkill(save,content,'sabrina','sabrina.lead');
  return save;
 });
 const info=skillPresentation(content.abilities['sabrina.lead'],sabrina,content);
 assert.ok(info.facts.some(fact=>/4,86 ATK.*14,59/.test(fact)));
 const initialAttack=battleBaseStat(content,ellen,'attack');
 const expectedBonus=4*1.05**4;
 const verifyAura=tier=>assert.ok(Math.abs(battleBaseStat(content,ellen,'attack')-initialAttack-tier*expectedBonus)<1e-9);
 cast(battle,ellen,'ellen.watch');
 cast(battle,sabrina,'sabrina.lead');
 verifyAura(1);
 cast(battle,enemies[1],'test.two_hits',ellen);
 verifyAura(2);
 cast(battle,enemies[1],'test.two_hits',ellen);
 verifyAura(3);
 assert.equal(status(ellen,'sabrina_team_order').expiresAfterRound,3);
 for(let i=0;i<3;i++)nextRound(battle);
 verifyAura(0);
});

test('the KE6 recipes gate and counter gear keeps one strongest team restore and only boosts counter crit',()=>{
 const {battle,content,save,ellen,sabrina,enemies}=fixture();
 const restore=content.gearEffects.north_counter_chalice,crit=content.gearEffects.north_counter_edge;
 for(const gear of [restore,crit]){
  assert.equal(gearRecipeUnlocked(save,gear),false);
  assert.equal(gearRecipeUnlocked({...save,claimedFirstClearRewards:['north_ke_06']},gear),true);
 }
 ellen.gearEffects=[restore,crit];sabrina.gearEffects=[restore];
 cast(battle,ellen,'ellen.watch');
 for(const actor of battle.actors.filter(actor=>actor.team==='party'))actor.mp=0;
 cast(battle,enemies[1],'test.two_hits',ellen);
 assert.equal(ellen.mp,Math.ceil(battleMaxMp(content,sabrina)*.1));
 cast(battle,enemies[1],'test.two_hits',ellen);
 assert.equal(ellen.mp,Math.ceil(battleMaxMp(content,sabrina)*.1));
 const effect=content.abilities['ellen.riposte'].effects[0];
 assert.equal(resolveCritical(battle,ellen,effect,{reactionKind:'counter'},false,false,true).multiplier,1.8);
 assert.equal(resolveCritical(battle,ellen,effect,{},false,false,true).multiplier,1.5);
});

test('Bryan stacks guard once per enemy action and heals at round start while the buff lasts',()=>{
 const {battle,content,enemies,sabrina}=fixture(['bryan','sabrina','lucien','arthur']);
 const bryan=getActor(battle,'bryan');
 const base=battleBaseStat(content,sabrina,'defense');
 assert.equal(bryan.affiliation,'house_valmont');
 assert.ok(content.banners.standard.characterPool.includes(bryan.definitionId));
 assert.ok(!content.banners.standard.standardDrawPool.includes(bryan.definitionId));
 assert.ok(bryan.tags.includes('valmont')&&bryan.tags.includes('valmont_household_staff'));
 assert.equal(gearItemStatBonuses(content,{effectId:'north_valmont_signet'},bryan.affiliation).attack,12);
 cast(battle,enemies[0],'test.two_hits',sabrina);
 assert.equal(battleBaseStat(content,sabrina,'defense'),base+6);
 assert.equal(status(sabrina,'bryan_vigilance').stacks,1);
 cast(battle,enemies[0],DEFEND.id);
 assert.equal(battleBaseStat(content,sabrina,'defense'),base+12);
 assert.equal(status(sabrina,'bryan_vigilance').stacks,2);
 cast(battle,enemies[1],DEFEND.id);
 assert.equal(battleBaseStat(content,sabrina,'defense'),base+12);
 sabrina.hp=50;
 // Finish the last main turn without refreshing the guard at the end of the round.
 battle.queue=[bryan.id];battle.cursor=0;
 executeAction(battle,{actorId:bryan.id,abilityId:DEFEND.id});
 assert.equal(battle.round,2);
 assert.equal(sabrina.hp,50+Math.round(battleStat(content,bryan,'attack')*.8));
 assert.equal(status(bryan,'bryan_vigilance').remaining,3);
 for(let i=0;i<3;i++)cast(battle,bryan,DEFEND.id);
 assert.equal(status(bryan,'bryan_vigilance'),undefined);
 assert.equal(status(sabrina,'bryan_vigilance').remaining,4);
});

test('Bryan counters damage to a Valmont ally once per round and creates a team shield',()=>{
 const {battle,content,enemies,sabrina}=fixture(['bryan','sabrina','lucien','arthur']);
 const bryan=getActor(battle,'bryan'),arthur=getActor(battle,'arthur');
 assert.equal(battleStat(content,bryan,'attack'),28);
 cast(battle,bryan,'bryan.patrol');
 assert.equal(bryan.modeExpiresAfterRound,5);
 assert.equal(bryan.mp,82);
 assert.equal(bryan.cooldowns['bryan.patrol'],4);
 assert.ok(Math.abs(battleStat(content,bryan,'attack')-37.8)<1e-9);
 assert.equal(counters(cast(battle,enemies[0],'test.two_hits',arthur)).length,0);
 const events=cast(battle,enemies[0],'test.two_hits',sabrina);
 const [counter]=counters(events);
 assert.equal(counters(events).length,1);
 assert.equal(counter.sourceId,bryan.id);
 assert.equal(counter.targetId,enemies[0].id);
 assert.equal(events.filter(e=>e.type==='shield'&&e.sourceId===bryan.id).length,4);
 assert.equal(sabrina.shield,Math.round(1.2*battleStat(content,bryan,'attack')));
 assert.equal(counters(cast(battle,enemies[1],'test.two_hits',bryan)).length,0);
 nextRound(battle);
 assert.equal(counters(cast(battle,enemies[0],'test.two_hits',bryan)).length,1);
 for(let i=0;i<4;i++)nextRound(battle);
 assert.equal(bryan.activeMode,undefined);
 assert.equal(counters(cast(battle,enemies[0],'test.two_hits',bryan)).length,0);
});

test('Bryan can attack one enemy and shield and ward a separate ally',()=>{
 const {battle,content,enemies,sabrina}=fixture(['bryan','sabrina','lucien','arthur']);
 const bryan=getActor(battle,'bryan'),target=enemies[0];
 assert.throws(()=>cast(battle,bryan,'bryan.intercept',target),/đồng đội hợp lệ/);
 assert.equal(bryan.mp,100);
 const events=cast(battle,bryan,'bryan.intercept',target,sabrina.id);
 const damage=events.find(e=>e.type==='damage'&&e.sourceId===bryan.id);
 assert.equal(damage.targetId,target.id);
 assert.equal(sabrina.shield,Math.round(battleStat(content,bryan,'attack')*2.4));
 assert.equal(status(sabrina,'effect_ward').charges,1);
 assert.equal(status(bryan,'effect_ward'),undefined);
 assert.equal(bryan.mp,86);
 cast(battle,bryan,'bryan.sweep',target);
 assert.equal(status(target,'bryan_broken_stance').remaining,3);
 assert.equal(bryan.mp,81);
});
