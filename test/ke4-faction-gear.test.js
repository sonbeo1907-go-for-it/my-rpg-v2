import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {createBattle,getActor,executeAction,forecastBattleAction} from '../src/core/battle.js';
import {claimBattleReward} from '../src/core/economy.js';
import {gearRecipeUnlocked} from '../src/core/gear-rules.js';
import {craftGear} from '../src/core/gear-forge.js';
import {battleBaseStat,battleStat,battleMaxMp} from '../src/core/stat-values.js';
import {criticalChance,resolveCritical} from '../src/core/critical.js';
import {characterBaseStats} from '../src/ui/character-base-stats.js';

const content=await loadContent();
const lamp='north_lampkeeper_insignia',witch='north_witch_grimoire',knight='north_knightly_standard';
const valmont='north_valmont_signet',moon='north_moonblood_relic';
const items=[lamp,witch,knight,valmont,moon];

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

test('KE4 first clear unlocks exactly five faction recipes and existing claimed clears can use them',()=>{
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
    assert.equal(battleBaseStat(content,z,'magic')-battleBaseStat(content,a,'magic'),actorId==='arthur'?10:20);
  });
});

test('Valmont receives +30 ATK/MAG and cannot Crit, while another wearer gets +12 and keeps guaranteed Crits',()=>{
  for(const actorId of ['bianca','arthur'])compare(actorId,valmont,(a,z)=>{
    const member=actorId==='bianca';
    for(const stat of ['attack','magic'])assert.equal(battleBaseStat(content,z,stat)-battleBaseStat(content,a,stat),member?30:12);
    assert.equal(criticalChance(z,true,content,1),member?0:1);
    const result=resolveCritical({content,random:()=>0,actors:[z]},z,{element:'plain'},{},true,false,true);
    assert.equal(result.critical,!member);
  });
});

test('Witch recovers MP at the end of her main and extra turn and Moonlight bloodline only when the round closes',()=>{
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
  assert.equal(shashthi.mp,6);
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
