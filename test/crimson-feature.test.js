
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {claimBattleReward,pullGacha,convertCoinsToPrisma} from '../src/core/economy.js';
import {beginGearReforge,finishGearReforge} from '../src/core/gear-forge.js';
import {createGameSave,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {canDropCrimson} from '../src/core/crimson-farm.js';
import {recordDailyClear,claimDailyCommissions} from '../src/core/daily-commissions.js';
import {createBattle,executeAction,getActor} from '../src/core/battle.js';
import {characterBanner,summonDate} from './summon-fixtures.js';

const content = await loadContent();
const beforeMidnight = new Date('2026-12-12T23:59:59+07:00');
const midnight = new Date('2026-12-13T00:00:00+07:00');
const restore = save => decodeGameSave(encodeGameSave(save,content),content);
const winningQuest = (random=()=>.5) => ({
  outcome:'victory', encounterId:'forest_patrol', rewardRandom:()=>0, crimsonRewardRandom:random,
});
const claim = (save, battle, date=beforeMidnight) => claimBattleReward(save,battle,content,undefined,date);

test('Crimson farm persists seven misses through save and midnight, pays the eighth, and resets on a drop', () => {
  let save = createGameSave(content);
  for (let index=0; index<7; index++) save = claim(save,winningQuest(()=>.1));
  save = restore(save);
  assert.equal(save.crimsonPrisma,0);
  assert.equal(save.crimsonFarm.misses,7);
  const forced = winningQuest(()=>assert.fail('The guaranteed drop does not roll RNG'));
  save = claim(save,forced,midnight);
  assert.equal(forced.victoryReward.crimsonPrisma,1);
  assert.deepEqual(save.crimsonFarm,{day:'2026-12-13',drops:1,misses:0});
  assert.equal(claim(save,forced,midnight),save);
  save = claim(save,winningQuest(()=>.0999),midnight);
  assert.equal(save.crimsonPrisma,2);
});

test('farm cap excludes the daily task; retries do not reroll or duplicate payment', () => {
  let save = createGameSave(content), rolls = 0;
  const battle = winningQuest(()=>{rolls++;return 0;});
  assert.throws(()=>claimBattleReward(save,battle,content,()=>{throw Error('disk');},beforeMidnight),/disk/);
  assert.equal(save.crimsonPrisma,0);
  assert.equal(battle.rewardClaimed,undefined);
  save = claim(save,battle);
  assert.equal(rolls,1);
  save = claim(claim(save,winningQuest(()=>0)),winningQuest(()=>0));
  assert.equal(save.crimsonPrisma,3);
  for(let i=0;i<3;i++) save = claim(save,winningQuest(()=>assert.fail('Capped battles do not roll')));
  assert.equal(save.crimsonFarm.misses,0);
  assert.equal(save.dailyCommissions.questClears,5);
  save = claimDailyCommissions(save,['task:quest_5'],beforeMidnight);
  assert.equal(save.crimsonPrisma,4);
  assert.equal(save.crimsonFarm.drops,3);
  assert.equal(claim(save,winningQuest(()=>0),midnight).crimsonPrisma,5);
});

test('ordinary, Eastern and Northern quests are eligible; no Crimson for incomplete waves or other content', () => {
  for(const id of ['forest_patrol','north_ke_04','east_ke_01']) assert.ok(canDropCrimson(content.encounters[id]),id);
  for(const encounter of [{category:'chronicle'},{category:'trial'},{rewardPolicy:'none'},{travelerStory:'chapter'}]) {
    assert.equal(canDropCrimson(encounter),false);
  }
  const save = createGameSave(content);
  for(const battle of [
    {...winningQuest(),outcome:'defeat'},
    {...winningQuest(),dungeon:{}},
    {...winningQuest(),training:{}},
    {...winningQuest(),encounterId:'north_ke_01',storyWave:{waveIndex:0,totalWaves:2}},
  ]) assert.equal(claim(save,battle),save);
});

test('Crimson migration retains existing wallet and legacy history; Coin still funds only gear Prisma', () => {
  const save = createGameSave(content);
  save.coins=600;
  const old = JSON.parse(encodeGameSave(save,content));
  delete old.crimsonPrisma;
  delete old.crimsonFarm;
  const migrated = decodeGameSave(JSON.stringify(old),content);
  assert.equal(migrated.crimsonPrisma,0);
  assert.deepEqual(migrated.crimsonFarm,{day:null,drops:0,misses:0});
  const converted = convertCoinsToPrisma(migrated,content,1);
  assert.equal(converted.prisma,1);
  assert.equal(converted.crimsonPrisma,0);
});

test('a summoned T4 can be reforged while the previously revealed roll remains readable', () => {
  const original = createGameSave(content);
  original.prisma=1; original.coins=100000; original.prismaFragments=10000;
  const values = [.999,0,0];
  const pulled = pullGacha(original,content,'standard',1,()=>values.shift()).campaign;
  assert.equal(pulled.gear[0].typeId,'t4_stats');
  assert.equal(pulled.gear[0].secondaryStat,'maxHp');
  assert.equal(restore(pulled).gear[0].id,'gear_1');
  const pending = beginGearReforge(pulled,content,'gear_1',()=>.99);
  const reforged = finishGearReforge(pending,content,pending.pendingGearReforge.id,true);
  const restored = restore(reforged);
  assert.equal(restored.gear[0].secondaryStat,'speed');
  assert.equal(restored.gacha.lastSummon.results[0].gear.secondaryStat,'maxHp');
});

test('filler drops are playable, use a basic element and retain ownership after loading', () => {
  const original = createGameSave(content);
  const banner = characterBanner(content);
  assert.equal(banner.fillerPool.length,64);
  assert.equal(new Set(banner.fillerPool.map(id=>content.characters[id].element)).size,8);
  original.crimsonPrisma=1;
  const index = banner.fillerPool.indexOf('filler_mage_fire');
  const calls = [.5,(index+.5)/banner.fillerPool.length];
  const draw = pullGacha(original,content,banner.id,1,()=>calls.shift(),summonDate);
  const [result] = draw.results;
  const actor = content.characters[result.characterId];
  assert.equal(actor.roleGroup,'magical_dps');
  assert.equal(actor.releaseOrder,content.characters.arthur.releaseId);
  const save = restore(draw.campaign);
  save.party = [actor.id,null,null,null];
  const battle = createBattle(content,save,'forest_patrol',()=>.9);
  battle.queue = [actor.id];
  battle.cursor = 0;
  executeAction(battle,{actorId:actor.id,abilityId:actor.abilities[0],targetId:'enemy_0'});
  assert.ok(getActor(battle,'enemy_0').hp < getActor(battle,'enemy_0').stats.maxHp);
});

