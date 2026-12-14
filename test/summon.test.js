import {characterBanner,summonDate} from './summon-fixtures.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadContent } from '../scripts/load-content.mjs';
import { createGameSave, encodeGameSave, decodeGameSave } from '../src/core/game-save.js';
import { pullGacha, recruitCharacter, claimBattleReward } from '../src/core/economy.js';
import { standardRecruitmentBanner, drawBannerCharacter } from '../src/core/rate-up.js';
import { bannerRates, highestSummonRarity, SUMMON_RARITIES } from '../src/core/summon-presentation.js';

const content = await loadContent();
const banner = characterBanner(content);
function funded(streak = 0) {
  const save = createGameSave(content);
  save.coins = 100000; save.prisma = 1000; save.crimsonPrisma = 1000;
  save.gacha.totalPulls = streak; save.gacha.pity.character = streak;
  return save;
}
const restore = save => decodeGameSave(encodeGameSave(save, content), content);
function sequence(values) { let i = 0; return () => { assert.ok(i < values.length, 'Unexpected RNG call'); return values[i++]; }; }

test('Standard rates are 23.5/50/18.5/1.5/5/1.5 for T1/T2/T3/T4/filler/official', () => {
  const rates = bannerRates(content.banners.standard);
  for (const [key, expected] of Object.entries({ low: .235, mid: .5, high: .185, filler: .05, character: .015 })) assert.ok(Math.abs(rates[key] - expected) < 1e-12);
  assert.ok(Math.abs(rates.byType.t3_focused - .148) < 1e-12);
  assert.ok(Math.abs(rates.byType.t3_dual - .037) < 1e-12);
  assert.equal(highestSummonRarity([{ kind: 'gear', gear: { typeId: 't1' } }]), 'low');
  assert.equal(highestSummonRarity([{ kind: 'gear', gear: { typeId: 't2' } }, { kind: 'gear', gear: { typeId: 't3_dual' } }]), 'high');
  assert.equal(highestSummonRarity([...Array.from({ length: 9 }, () => ({ kind: 'gear', gear: { typeId: 't3_focused' } })), { kind: 'character' }]), 'character');
});

test('99 consecutive fillers guarantee an official on pull 100 and reset pity, including duplicates', () => {
  let save = funded();
  for (let i = 0; i < 99; i++) save = pullGacha(save, content, banner.id, 1, () => .9, summonDate).campaign;
  assert.equal(save.gacha.pity.character, 99);
  const forced = pullGacha(save, content, banner.id, 1, sequence([0]), summonDate);
  assert.equal(forced.results[0].characterId, banner.featured[0]);
  assert.equal(forced.results[0].guaranteed, true);
  assert.equal(forced.campaign.gacha.pity.character, 0);
  assert.equal(forced.campaign.gacha.totalPulls, 100);
  assert.equal(save.gacha.pity.character, 99);
  const duplicateInput = structuredClone(forced.campaign);
  duplicateInput.gacha.totalPulls += 99; duplicateInput.gacha.pity.character = 99;
  const dupe = pullGacha(duplicateInput, content, banner.id, 1, sequence([0]), summonDate);
  assert.equal(dupe.results[0].duplicate, true);
  assert.equal(dupe.campaign.gacha.pity.character, 0);
  assert.equal(dupe.campaign.extraGearSlots[banner.featured[0]], 1);
});

test('a natural official resets pity and ten pulls process pity in order', () => {
  const natural = pullGacha(funded(20), content, banner.id, 1, sequence([0, 0]), summonDate);
  assert.equal(natural.results[0].guaranteed, false);
  assert.equal(natural.campaign.gacha.pity.character, 0);
  const batch = pullGacha(funded(95), content, banner.id, 10, () => .9, summonDate);
  assert.equal(batch.results.filter(item => item.filler).length, 9);
  assert.equal(batch.results[4].guaranteed, true);
  assert.equal(batch.campaign.gacha.pity.character, 5);
  assert.equal(batch.campaign.gacha.totalPulls, 105);
  assert.equal(batch.campaign.prisma, 1000);
  assert.equal(batch.campaign.crimsonPrisma, 990);
  assert.deepEqual(restore(batch.campaign).gacha.lastSummon,batch.campaign.gacha.lastSummon);
});

test('redemption and first-clear characters leave summon pity and last batch unchanged', () => {
  let save = pullGacha(funded(7), content, 'standard', 1, () => 0).campaign;
  save.recruitmentShards = 120;save.recruitmentTickets=1;
  const recruited = recruitCharacter(save, content, 'standard', 'dain');
  assert.deepEqual(recruited.gacha, save.gacha);
  const rewarded = claimBattleReward(recruited, { outcome: 'victory', encounterId: 'goblin_forest_ambush' }, content);
  assert.ok(rewarded.unlockedCharacterIds.includes('kai'));
  assert.deepEqual(rewarded.gacha, save.gacha);
});

test('save import/export preserves pity and last rewards; older saves start with no inferred pity', () => {
  const save = pullGacha(funded(0), content, 'standard', 10, () => 0).campaign;
  assert.deepEqual(restore(save).gacha.lastSummon, save.gacha.lastSummon);
  const old = funded(200); delete old.gacha.pity; delete old.gacha.lastSummon;
  const upgraded = restore(old);
  assert.equal(upgraded.gacha.totalPulls, 200); assert.deepEqual(upgraded.gacha.pity, {}); assert.equal(upgraded.gacha.lastSummon, null);
  for (const mutate of [
    state => { state.pity.standard = 100; }, state => { state.pity.standard = -1; }, state => { state.pity.standard = .5; },
    state => { state.pity.unknown = 1; }, state => { state.lastSummon.id = 'summon_1'; },
    state => { state.lastSummon.results[0].gear.stats.attack = 999; }, state => { state.lastSummon.results[1].gear.id = 'gear_1'; }
  ]) { const bad = structuredClone(save); mutate(bad.gacha); assert.throws(() => restore(bad)); }
});

test('Standard draws Garrek and Elaine, guarantees an official on pull 100 and persists separate pity', () => {
  const standard = standardRecruitmentBanner(content);
  for (const id of ['garrek','elaine']) {
    assert.ok(standard.characterPool.includes(id));
    assert.ok(!banner.characterPool.includes(id));
    const charRoll = (standard.characterPool.indexOf(id)+.5)/standard.characterPool.length;
    const save = funded(98);
    save.gacha.pity.standard = 98;
    const miss = pullGacha(save,content,standard.id,1,sequence([.93499,0,0]));
    assert.equal(miss.results[0].gear.typeId,'t4_stats');
    assert.equal(miss.campaign.gacha.pity.standard,99);
    const restored = restore(miss.campaign);
    const hit = pullGacha(restored,content,standard.id,1,sequence([charRoll]));
    assert.equal(hit.results[0].characterId,id);
    assert.equal(hit.results[0].guaranteed,true);
    assert.equal(hit.results[0].duplicate,true);
    assert.equal(hit.campaign.extraGearSlots[id],1);
    assert.equal(hit.campaign.gacha.pity.standard,0);
    assert.equal(hit.campaign.gacha.pity.character,98);
    assert.deepEqual(restore(hit.campaign),hit.campaign);
    const natural = pullGacha(save,content,standard.id,1,sequence([.985,charRoll]));
    assert.equal(natural.results[0].characterId,id);
    assert.equal(natural.results[0].guaranteed,false);
    assert.equal(natural.campaign.gacha.pity.standard,0);
  }
});

test('Standard fillers survive save reload, grant one Pure on duplicate and count toward official pity', () => {
  const initial = funded(97);
  initial.gacha.pity.standard = 97;
  const first = pullGacha(initial, content, 'standard', 1, sequence([.935, 0]));
  assert.equal(first.results[0].filler, true);
  assert.equal(SUMMON_RARITIES.filler.color, SUMMON_RARITIES.high.color);
  assert.equal(highestSummonRarity([{ kind: 'gear', gear: { typeId: 't1' } }, first.results[0]]), 'filler');
  assert.equal(first.results[0].guaranteed, false);
  assert.equal(first.campaign.gacha.pity.standard, 98);
  assert.deepEqual(restore(first.campaign), first.campaign);
  const duplicate = pullGacha(first.campaign, content, 'standard', 1, sequence([.98499, 0]));
  assert.equal(duplicate.results[0].shards, 1);
  assert.equal(duplicate.results[0].slotUnlocked, true);
  assert.equal(duplicate.campaign.gacha.pity.standard, 99);
  const guaranteed = pullGacha(restore(duplicate.campaign), content, 'standard', 1, sequence([0]));
  assert.equal(guaranteed.results[0].guaranteed, true);
  assert.equal(guaranteed.results[0].filler, undefined);
  assert.equal(guaranteed.campaign.gacha.pity.standard, 0);
  assert.equal(guaranteed.campaign.gacha.pity.character, 97);
});

test('Standard checks only the curated roster while retaining legacy receipts and ticket access', () => {
  const standard = standardRecruitmentBanner(content);
  assert.ok(standard.characterPool.length<banner.characterPool.length);
  assert.ok(standard.characterPool.every(id=>drawBannerCharacter(standard,(standard.characterPool.indexOf(id)+.5)/standard.characterPool.length)===id));
  for(const id of ['flynn','luna','bianca']) {
    assert.ok(banner.characterPool.includes(id));
    assert.ok(!standard.characterPool.includes(id));
  }
  const previous=structuredClone(content);
  delete previous.banners.standard.standardDrawPool;
  const previousPool=previous.banners.standard.characterPool;
  const fromOldPool=pullGacha(funded(),previous,'standard',1,sequence([.99,(previousPool.indexOf('flynn')+.5)/previousPool.length]));
  assert.equal(restore(fromOldPool.campaign).gacha.lastSummon.results[0].characterId,'flynn');
  const ticket=funded();ticket.recruitmentTickets=1;
  assert.ok(recruitCharacter(ticket,content,'standard','flynn').unlockedCharacterIds.includes('flynn'));
});
