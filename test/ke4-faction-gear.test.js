import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {createBattle,getActor,activeActor,executeAction,forecastBattleAction} from '../src/core/battle.js';
import {claimBattleReward} from '../src/core/economy.js';
import {gearRecipeUnlocked} from '../src/core/gear-rules.js';
import {craftGear} from '../src/core/gear-forge.js';
import {battleBaseStat,battleStat,battleMaxMp,statusModifier} from '../src/core/stat-values.js';
import {criticalChance,resolveCritical} from '../src/core/critical.js';
import {characterBaseStats} from '../src/ui/character-base-stats.js';

import {moonlightStat} from '../src/core/moonlight-blessings.js';

const content=await loadContent();
const lamp='north_lampkeeper_insignia',witch='north_witch_grimoire',knight='north_knightly_standard';
const valmont='north_valmont_signet',moon='north_moonblood_relic';
const fracture='north_spirit_fracture',banner='north_vanguard_banner';
const hunter='north_hunter_badge';
const items=[lamp,witch,knight,valmont,moon,hunter,fracture,banner];

function setup(party,effects={}){
  const s=createGameSave(content);
  s.party=party;
  s.partyPresets[0].slots=[...party];
  s.unlockedCharacterIds=[...new Set([...s.unlockedCharacterIds,...party])];
  for(const [actorId,recipes] of Object.entries(effects)){
    s.equipment[actorId]=recipes.map(effectId=>{
      const id='rune_'+(++s.craftedGearSerial);
      s.gear.push({id,typeId:'t4_effect',effectId,stats:{}});
      return id;
    });
  }
  const b=createBattle(content,s,'forest_patrol',()=>.99);
  for(const enemy of b.actors.filter(a=>a.team==='enemy')){
    enemy.hp=enemy.stats.maxHp=10000;
    enemy.weaknesses=[];
  }
  return {b,s};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
function compare(actorId,effectId,check){
  const party=[actorId,'elaine','garrek','iris'];
  const normal=setup(party),equipped=setup(party,{[actorId]:[effectId]});
  check(getActor(normal.b,actorId),getActor(equipped.b,actorId),equipped.s);
}
const basic=(b,actorId)=>executeAction(b,{actorId,abilityId:'$attack',targetId:'enemy_0'});

test('KE4 first clear unlocks all eight gear recipes and existing claimed clears can use them',()=>{
  const s=createGameSave(content);
  s.claimedFirstClearRewards=['east_ke_08','north_ke_01','north_ke_02','north_ke_03'];
  s.party=['arthur','iris','elaine','garrek'];
  s.partyPresets[0].slots=[...s.party];
  assert.deepEqual(content.encounters.north_ke_04.firstClearRewards.filter(r=>r.type==='gear_recipe').map(r=>r.recipeId),items);
  s.coins=50000;s.prismaFragments=10000;s.gacha.totalPulls=1;
  s.gear=[{id:'gear_1',typeId:'t3_focused',stats:{attack:5}}];
  const craft={materialId:'gear_1',effectId:lamp};
  assert.ok(items.every(id=>!gearRecipeUnlocked(s,content.gearEffects[id])));
  assert.throws(()=>craftGear(s,content,craft));
  const b=createBattle(content,s,'north_ke_04');
  b.outcome='victory';
  const cleared=claimBattleReward(s,b,content);
  assert.ok(items.every(id=>gearRecipeUnlocked(cleared,content.gearEffects[id])));
  const existing=decodeGameSave(encodeGameSave({...s,claimedFirstClearRewards:[...s.claimedFirstClearRewards,'north_ke_04']},content),content);
  assert.ok(items.every(id=>gearRecipeUnlocked(existing,content.gearEffects[id])));
  const forged=craftGear(existing,content,craft);
  assert.equal(forged.gear.at(-1).effectId,lamp);
});

test('faction gear applies basic stats to all wearers and the enhanced stats only to matching factions',()=>{
  compare('flynn',lamp,(a,z,s)=>{
    assert.equal(battleBaseStat(content,z,'attack')-battleBaseStat(content,a,'attack'),12);
    assert.equal(characterBaseStats(content,'flynn',s.characters.flynn,s).attack,content.characters.flynn.stats.attack+12);
    near(battleStat(content,z,'attack'),(battleStat(content,a,'attack')+12)*1.30);
  });
  compare('arthur',lamp,(a,z)=>{
    assert.equal(battleBaseStat(content,z,'attack')-battleBaseStat(content,a,'attack'),6);
    near(battleStat(content,z,'attack')-battleStat(content,a,'attack'),6);
  });
  compare('skadi',witch,(a,z)=>{
    assert.equal(battleBaseStat(content,z,'magic')-battleBaseStat(content,a,'magic'),16);
    assert.equal(battleMaxMp(content,z),270);
  });
  compare('arthur',witch,(a,z)=>{
    assert.equal(battleBaseStat(content,z,'magic')-battleBaseStat(content,a,'magic'),8);
    assert.equal(battleMaxMp(content,z),battleMaxMp(content,a));
  });
  for(const actorId of ['magaret','hildegard','arthur'])compare(actorId,knight,(a,z)=>{
    const isKnight=actorId!=='arthur';
    const percent=isKnight?1.4:1.2;
    near(battleStat(content,z,'attack'),battleStat(content,a,'attack')*percent);
    near(battleStat(content,z,'magic'),battleStat(content,a,'magic')*percent);
    near(criticalChance(z,false,content)-criticalChance(a,false,content),isKnight?.12:0);
  });
  for(const actorId of ['shashthi','luna','arthur'])compare(actorId,moon,(a,z)=>{
    assert.equal(battleBaseStat(content,z,'magic')-battleBaseStat(content,a,'magic'),actorId==='arthur'?6:12);
  });
});

test('Valmont receives +12 ATK/MAG while other wearers receive +6 and both retain guaranteed Crits',()=>{
  for(const actorId of ['bianca','arthur'])compare(actorId,valmont,(a,z)=>{
    const member=actorId==='bianca';
    for(const stat of ['attack','magic'])assert.equal(battleBaseStat(content,z,stat)-battleBaseStat(content,a,stat),member?12:6);
    assert.equal(criticalChance(z,true,content,1),1);
    const result=resolveCritical({content,random:()=>0,actors:[z]},z,{element:'plain'},{},true,false,true);
    assert.equal(result.critical,true);
  });
});

test('Witch recovers MP on both turns while the Moonblood gear has no MP recovery',()=>{
  const {b}=setup(['skadi','shashthi','arthur','garrek'],{skadi:[witch],shashthi:[moon],arthur:[witch,moon]});
  const skadi=getActor(b,'skadi'),shashthi=getActor(b,'shashthi'),arthur=getActor(b,'arthur');
  skadi.mp=shashthi.mp=arthur.mp=0;
  b.queue=['arthur','skadi'];b.cursor=0;
  b.extraTurnGrants.add(skadi.id);
  b.extraPhaseRequired=true;
  basic(b,'arthur');
  assert.equal(arthur.mp,0);
  assert.equal(skadi.mp,0);
  const forecast=forecastBattleAction(b,{actorId:skadi.id,abilityId:'$attack',targetId:'enemy_0'});
  assert.equal(getActor(forecast,'skadi').mp,0);
  basic(b,skadi.id);
  assert.equal(b.phase,'extra');
  assert.equal(skadi.mp,27);
  assert.equal(shashthi.mp,0);
  basic(b,skadi.id);
  assert.equal(b.round,2);
  assert.equal(skadi.mp,54);
  assert.equal(shashthi.mp,0);
  assert.equal(arthur.mp,0);
});

test('Witch regeneration follows a skipped turn and never revives a defeated wearer',()=>{
  const {b}=setup(['skadi','arthur','iris','garrek'],{skadi:[witch]});
  const skadi=getActor(b,'skadi');
  skadi.mp=0;
  skadi.statuses.push({id:'north_geogre_stun',remaining:1,stacks:1});
  b.queue=['arthur','skadi','iris'];b.cursor=0;
  basic(b,'arthur');
  assert.equal(skadi.mp,27);
  assert.equal(b.queue[b.cursor],'iris');
  skadi.hp=0;skadi.mp=0;
  b.queue=['arthur','skadi','iris'];b.cursor=0;
  basic(b,'arthur');
  assert.equal(b.queue[b.cursor],'iris');
  assert.equal(skadi.mp,0);
});

function cast(b,actorId,abilityId,targetId='enemy_0'){
 b.queue=[actorId,...b.actors.filter(a=>a.id!==actorId&&a.hp>0).map(a=>a.id)];
 b.cursor=0;
 executeAction(b,{actorId,abilityId,targetId});
}

test('correct living wearers add 20% and 15% to Seed MAG once per recipe',()=>{
 const {b}=setup(['bianca','shashthi','luna','arthur'],{
  bianca:[valmont],shashthi:[moon],luna:[moon],arthur:[valmont],
 });
 b.moonlight.party.active={id:'bountiful_seed'};
 const stat=()=>moonlightStat(b,'party',()=>100);
 near(stat(),120*1.35);
 getActor(b,'shashthi').hp=0;
 near(stat(),120*1.35);
 getActor(b,'luna').hp=0;
 near(stat(),120*1.2);
 getActor(b,'bianca').hp=0;
 getActor(b,'shashthi').hp=10;
 near(stat(),120*1.15);
 b.moonlight.party.active.id='nameless_song';
 near(stat(),50);
});

test('Spirit Fracture raises HP, refreshes from other wearers, and only amplifies effect damage',()=>{
 const party=['bianca','shashthi','elaine','arthur'];
 const {b}=setup(party,{bianca:[fracture],shashthi:[fracture]});
 const enemy=getActor(b,'enemy_0'),bianca=getActor(b,'bianca');
 assert.equal(bianca.stats.maxHp,setup(party).b.actors.find(a=>a.id==='bianca').stats.maxHp*1.25);
 cast(b,'bianca','bianca.opening');
 assert.ok(!enemy.statuses.some(s=>s.id==='gear_spirit_fracture'));
 b.moonlight.party.active={id:'bountiful_seed',startedRound:b.round,expiresAfterRound:b.round+2,targets:[enemy.id],followUps:{},pulses:{}};
 bianca.cooldowns['bianca.opening']=0;
 cast(b,'bianca','bianca.opening');
 let status=enemy.statuses.find(s=>s.id==='gear_spirit_fracture');
 assert.equal(status.sourceId,'bianca');
 assert.equal(status.remaining,2);
 b.queue=['enemy_0','shashthi'];b.cursor=0;
 executeAction(b,{actorId:'enemy_0',abilityId:'$defend',targetId:'enemy_0'});
 assert.equal(status.remaining,1);
 const command={actorId:'shashthi',abilityId:'$attack',targetId:enemy.id};
 const marked=forecastBattleAction(b,command);
 assert.equal(enemy.statuses.find(s=>s.id==='gear_spirit_fracture'),status);
 enemy.statuses=enemy.statuses.filter(s=>s!==status);
 const fresh=forecastBattleAction(b,command);
 const dealt=result=>result.events.find(e=>e.type==='damage'&&e.targetId===enemy.id).amount;
 assert.ok(Math.abs(dealt(marked)-dealt(fresh)*1.2)<=1);
 enemy.statuses.push(status);
 const normal={actorId:'arthur',abilityId:'$attack',targetId:enemy.id};
 b.queue=['arthur','shashthi'];b.cursor=0;
 const normalMarked=dealt(forecastBattleAction(b,normal));
 enemy.statuses=enemy.statuses.filter(s=>s!==status);
 assert.equal(normalMarked,dealt(forecastBattleAction(b,normal)));
 enemy.statuses.push(status);
 const area=content.characters.shashthi.abilities.find(id=>content.abilities[id].effects.some(e=>e.type==='damage'||e.type==='enter_mode'));
 cast(b,'shashthi',area,'shashthi');
 status=enemy.statuses.find(s=>s.id==='gear_spirit_fracture');
 assert.equal(status.sourceId,'shashthi');
 assert.equal(status.remaining,2);
 assert.equal(status.stacks,1);
 assert.equal(statusModifier(content,enemy,'effectDamageTakenBonus'),.20);
});

test('Noelle can mark every enemy hit by an effect-damage follow-up',()=>{
 const {b}=setup(['noelle','elaine','iris','arthur'],{noelle:[fracture]});
 cast(b,'noelle','noelle.thunder');
 cast(b,'elaine','$attack');
 assert.equal(b.moonlight.party.active.id,'thunder_wrath');
 const round=b.round;
 for(let i=0;b.round===round&&i<20;i++){
  const actor=activeActor(b);
  executeAction(b,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 }
 assert.ok(b.events.some(e=>e.type==='reaction'&&e.sourceId==='noelle'));
 const foes=b.actors.filter(a=>a.team==='enemy');
 assert.ok(foes.length>1);
 for(const foe of foes)assert.equal(foe.statuses.find(s=>s.id==='gear_spirit_fracture')?.sourceId,'noelle');
});

test('the Vanguard banner buffs its team on the first eligible main turn and expires after Extra',()=>{
 const {b}=setup(['chelsea','arthur','iris','garrek'],{chelsea:[banner],arthur:[banner]});
 const chelsea=getActor(b,'chelsea'),arthur=getActor(b,'arthur');
 assert.equal(activeActor(b).id,'chelsea');
 near(battleStat(content,chelsea,'speed'),content.characters.chelsea.stats.speed*1.15);
 const affected=id=>getActor(b,id).statuses.find(s=>s.id==='gear_vanguard_banner');
 assert.equal(affected('arthur').sourceId,'chelsea');
 assert.deepEqual(affected('arthur').baseStatModifiers,{attack:8,magic:8});
 assert.equal(battleBaseStat(content,arthur,'attack'),content.characters.arthur.stats.attack+8);
 assert.ok(!affected('enemy_0'));
 b.extraTurnGrants.add(arthur.id);
 b.extraPhaseRequired=true;
 executeAction(b,{actorId:chelsea.id,abilityId:'$defend',targetId:chelsea.id});
 chelsea.hp=0;
 for(let i=0;b.phase==='main'&&i<20;i++){
  const actor=activeActor(b);
  executeAction(b,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
 }
 assert.equal(b.phase,'extra');
 assert.equal(affected('arthur').sourceId,'chelsea');
 arthur.stats.speed=1;
 executeAction(b,{actorId:arthur.id,abilityId:'$defend',targetId:arthur.id});
 assert.equal(b.round,2);
 assert.ok(!affected('arthur'));
});

test('Huy Chương Truy Săn gives the base pair to all and 18% gear crit to each hunter',()=>{
  const hunters=Object.values(content.characters).filter(c=>c.affiliation==='hunter_guild');
  assert.equal(hunters.length,27);
  for(const actor of [...hunters,content.characters.qilin,content.characters.arthur,content.characters.stella]){
    const party=[actor.id,'garrek','elaine','fiona'];
    const base=setup(party),equipped=setup(party,{[actor.id]:[hunter]});
    const a=getActor(base.b,actor.id),z=getActor(equipped.b,actor.id);
    for(const key of ['attack','magic']){
      assert.equal(battleBaseStat(content,z,key)-battleBaseStat(content,a,key),6,actor.id);
      assert.equal(characterBaseStats(content,actor.id,equipped.s.characters[actor.id],equipped.s)[key],actor.stats[key]+6,actor.id);
    }
    near(criticalChance(z,false,content)-criticalChance(a,false,content),hunters.includes(actor)?.18:0);
  }
  const {b}=setup(['ares','arthur','iris','elaine'],{ares:[hunter]});
  near(criticalChance(getActor(b,'ares'),false,content,.12),.18);
  near(criticalChance(getActor(b,'ares'),false,content,.20),.20);
});
