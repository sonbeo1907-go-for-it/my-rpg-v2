import test from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,decodeGameSave,encodeGameSave} from '../src/core/game-save.js';
import {claimDailyCommissions,needsDailyVisit,visitDailyCommissions} from '../src/core/daily-commissions.js';
import {corePassView,exchangePrismaCore} from '../src/core/prisma-core.js';
import {settleDeveloperCoreOrder,settleVerifiedCoreOrder} from '../src/core/prisma-core-orders.js';
import {pullGacha} from '../src/core/economy.js';
import {characterBanner,summonDate} from './summon-fixtures.js';

const content=await loadContent();
const first=new Date('2026-12-12T00:00:00+07:00');
const daysFromFirst=day=>new Date(first.getTime()+day*86400000);
const restore=save=>decodeGameSave(encodeGameSave(save,content),content);
const receipt=(id,offerId,priceVnd)=>({id,offerId,priceVnd});

test('settles promotional Core packs once and rejects incorrect prices',()=>{
  const account=createGameSave(content);
  const purchase=receipt('pack_five','core_5',50000);
  const credited=restore(settleVerifiedCoreOrder(account,content,purchase,first));
  assert.equal(credited.prismaCore,6);
  assert.equal(account.prismaCore,0);
  assert.equal(settleVerifiedCoreOrder(credited,content,purchase,first),credited);
  assert.throws(()=>settleVerifiedCoreOrder(account,content,{...purchase,priceVnd:1},first),/số tiền/);
  assert.equal(settleVerifiedCoreOrder(credited,content,receipt('pack_one','core_1',10000),first).prismaCore,7);
});

test('local test purchase grants promotional Core and starts the normal monthly pass', () => {
  const initial = createGameSave(content);
  initial.coins = 100;
  const pack = settleDeveloperCoreOrder(initial, content, 'core_10', first);
  assert.equal(pack.prismaCore, 13);
  assert.equal(pack.coins, 100);
  assert.match(pack.coreCommerce.orderIds[0], /^dev_/);
  const pass = restore(settleDeveloperCoreOrder(pack, content, 'core_monthly', first));
  assert.equal(pass.prismaCore, 14);
  assert.equal(corePassView(pass, first).remainingDays, 30);
  assert.throws(() => settleDeveloperCoreOrder(pass, content, 'core_monthly', first), /hiệu lực/);
  assert.throws(() => settleDeveloperCoreOrder(initial, content, 'missing', first), /không hợp lệ/);
});

test('converts Core at the specified ratios in whole units and refuses insufficient balances',()=>{
  const original=createGameSave(content);
  original.prismaCore=5;
  const crimson=exchangePrismaCore(original,content,'crimsonPrisma',2);
  const pure=exchangePrismaCore(crimson,content,'recruitmentShards',1);
  const final=restore(exchangePrismaCore(pure,content,'originalPrisma',1));
  assert.equal(final.prismaCore,0);
  assert.equal(final.crimsonPrisma,2);
  assert.equal(final.recruitmentShards,5);
  assert.equal(final.originalPrisma,1);
  assert.throws(()=>exchangePrismaCore({...original,prismaCore:1},content,'originalPrisma',1),/Không đủ/);
  assert.throws(()=>exchangePrismaCore(original,content,'prisma',1),/không hợp lệ/);
  assert.throws(()=>exchangePrismaCore(original,content,'originalPrisma',.5),/không hợp lệ/);
});

test('monthly pass credits the first day and up to 30 daily logins, independently from daily missions',()=>{
  const purchase=receipt('month_first','core_monthly',110000);
  let save=visitDailyCommissions(createGameSave(content),first);
  save=restore(settleVerifiedCoreOrder(save,content,purchase,first));
  assert.equal(save.prismaCore,1);
  assert.equal(corePassView(save,first).remainingDays,30);
  assert.equal(needsDailyVisit(save,first),false);
  assert.throws(()=>settleVerifiedCoreOrder(save,content,receipt('month_early','core_monthly',110000),daysFromFirst(1)),/hiệu lực/);
  for(let day=1;day<30;day++){
    const now=daysFromFirst(day);
    assert.equal(needsDailyVisit(save,now),true);
    save=restore(visitDailyCommissions(save,now));
    assert.equal(save.prismaCore,day+1);
    assert.equal(visitDailyCommissions(save,now).prismaCore,day+1);
    assert.equal(needsDailyVisit(save,now),false);
  }
  const expires=daysFromFirst(30);
  assert.equal(corePassView(save,expires).active,false);
  assert.equal(visitDailyCommissions(save,expires).prismaCore,30);
  assert.equal(settleVerifiedCoreOrder(save,content,purchase,expires),save);
  assert.equal(settleVerifiedCoreOrder(save,content,receipt('month_second','core_monthly',110000),expires).prismaCore,31);
});

test('skipped pass days do not pay on return and clocks moving backwards do not pay twice',()=>{
  const start=settleVerifiedCoreOrder(createGameSave(content),content,receipt('month_single','core_monthly',110000),first);
  const save=claimDailyCommissions(start,['task:login'],daysFromFirst(3));
  assert.equal(save.prismaCore,2);
  assert.equal(save.prisma,1);
  assert.equal(corePassView(save,daysFromFirst(3)).claimedDays,2);
  assert.equal(visitDailyCommissions(save,daysFromFirst(2)).prismaCore,2);
});

test('filler duplicates grant one Pure Prisma and an equipment slot, while old receipts still load',()=>{
  const seed=createGameSave(content);
  const banner=characterBanner(content);
  seed.crimsonPrisma=2;
  const first=pullGacha(seed,content,banner.id,1,()=>.9,summonDate).campaign;
  const dupe=pullGacha(first,content,banner.id,1,()=>.9,summonDate);
  const result=dupe.results[0];
  assert.equal(result.filler,true);
  assert.equal(result.slotUnlocked,true);
  assert.equal(result.gearSlots,4);
  assert.equal(result.shards,1);
  assert.equal(restore(dupe.campaign).recruitmentShards,1);
  const old=structuredClone(dupe.campaign);
  old.recruitmentShards=10;
  old.gacha.lastSummon.results[0].shards=10;
  assert.equal(restore(old).gacha.lastSummon.results[0].shards,10);
});

