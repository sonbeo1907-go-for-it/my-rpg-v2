import { test, expect } from '@playwright/test';
import { loadContent } from '../scripts/load-content.mjs';
import { createGameSave, encodeGameSave } from '../src/core/game-save.js';

import {unlockedMirageSave} from '../scripts/fixtures/mirage.mjs';
import {startMirage, createMirageBattle, checkpointMirage} from '../src/core/mirage-combat.js';
import {WEEKLY_MIRAGE_TICKETS} from '../src/core/mirage-rewards.js';
import {selectMirageRoom} from '../src/core/mirage.js';

const content=await loadContent();
test.beforeEach(async({page},info)=>{
  let save=info.title.startsWith('locked')?createGameSave(content):unlockedMirageSave(content);
  if(info.title.startsWith('studies'))save.mirage.dust=100;
  if(info.title.startsWith('difficulty')) save.mirage.wallet.mirage3=8;
  if(info.title.startsWith('victory')||info.title.startsWith('final boss')){
    save=startMirage(save,content,42);
    if(info.title.startsWith('final boss')) save.mirage.run.path=Array(24).fill(0);
    save=selectMirageRoom(save,0);
    const fight=createMirageBattle(content,save);
    for(const actor of fight.actors.filter((a:any)=>a.team==='enemy'))actor.hp=1;
    save=checkpointMirage(save,fight);
  }
  Object.assign(save,{coins:345,recruitmentShards:8,crimsonPrisma:5,prismaCore:12});
  await page.addInitScript(raw=>{
    if(!localStorage.getItem('northern-prisma.profiles.v1'))
      localStorage.setItem('northern-prisma.campaign.v4',raw);
    sessionStorage.setItem('northern-prisma.entered','1');
    localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({controlMode:'mouse',musicEnabled:false}));
  },encodeGameSave(save,content));
  await page.emulateMedia({reducedMotion:'reduce'});
});

test('header, stepper bounds, numeric quote and exchange persistence',async({page})=>{
  await page.goto('/shop?tab=prisma');
  const wallet=page.locator('.utility-wallet');
  await expect(wallet.locator('[data-currency]')).toHaveCount(3);
  expect(await wallet.locator('[data-currency]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-currency')))).toEqual(['coin','crimson','core']);
  await page.getByRole('button',{name:'Đổi Pure Prisma lấy Coin'}).click();
  const modal=page.getByRole('dialog'),minus=modal.getByRole('button',{name:'Giảm số lượng'}),plus=modal.getByRole('button',{name:'Tăng số lượng'});
  await expect(minus).toBeDisabled();
  await plus.click();
  await expect(modal.getByRole('spinbutton')).toHaveValue('2');
  await modal.getByRole('button',{name:'Tối đa'}).click();
  await expect(plus).toBeDisabled();
  await minus.click();
  await expect(modal.locator('[data-currency="coin"]')).toHaveAttribute('aria-label','2.100 Coin');
  await page.screenshot({path:'test-results/mirage-exchange.png'});
  await modal.getByRole('button',{name:'Xác nhận đổi'}).click();
  await expect(modal).toHaveCount(0);
  await page.reload();
  await expect(wallet.locator('[data-currency="coin"]')).toHaveAttribute('aria-label','2.445 Coin');
  await page.getByRole('button',{name:'Đổi Pure Prisma lấy Vụn Prisma'}).click();
  await expect(modal.locator('[data-currency="fragments"]')).toHaveAttribute('aria-label','30 Vụn Prisma');
  await modal.getByRole('button',{name:'Xác nhận đổi'}).click();
  await expect(modal).toHaveCount(0);
  await expect(page.locator('.pure-exchange .core-exchange-heading [data-currency="pure"]')).toHaveAttribute('aria-label','0 Pure Prisma');
});

test('prepare a party, open the map, resume a real battle and abandon the run',async({page})=>{
  await page.goto('/dungeon');
  await page.locator('.mirage-portal').click();
  await expect(page.locator('.mirage-party li')).toHaveCount(4);
  await page.screenshot({path:'test-results/mirage-entry.png',fullPage:true});
  await page.getByRole('link',{name:'Chỉnh đội hình'}).click();
  await expect(page).toHaveURL(/party\?back=/);
  await page.locator('.page-header .back-button').first().click();
  await page.getByRole('button',{name:'Bắt đầu thám hiểm'}).click();
  await expect(page.locator('.mirage-node')).toHaveCount(9);
  await expect(page.locator('.mirage-node:enabled')).toHaveCount(1);
  await page.screenshot({path:'test-results/mirage-route.png',fullPage:true});
  await page.setViewportSize({width:960,height:600});
  await page.screenshot({path:'test-results/mirage-small.png',fullPage:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(960);
  await page.locator('.mirage-node:enabled').click();
  await expect(page.locator('.battle-page')).toBeVisible();
  await page.reload();
  await expect(page.locator('.battle-page h1')).toContainText('Rừng Gương');
  await page.getByRole('button',{name:'Menu trận đấu'}).click();
  await page.getByRole('button',{name:'Thoát trận',exact:true}).click();
  await page.getByRole('button',{name:'Xác nhận thoát trận'}).click();
  await expect(page.getByRole('button',{name:'Bắt đầu thám hiểm'})).toBeVisible();
});

test('victory grants a saved choice, no ordinary quest loot, and unlocks two paths',async({page})=>{
  await page.goto('/battle');
  await page.locator('.auto-battle-toggle').click();
  await page.getByRole('link',{name:/Chọn di vật/}).click({timeout:30000});
  const choices=page.locator('.mirage-options button');
  await expect(choices).toHaveCount(3);
  const names=await choices.locator('strong').allTextContents();
  await page.reload();
  await expect(choices.locator('strong')).toHaveText(names);
  await expect(page.locator('.utility-wallet [data-currency=coin]')).toHaveAttribute('aria-label','345 Coin');
  await choices.first().click();
  await expect(page.locator('.mirage-node:enabled')).toHaveCount(2);
  await expect(page.locator('.mirage-collection')).toContainText(names[0]);
  await page.screenshot({path:'test-results/mirage-paths.png',fullPage:true});
});

test('difficulty, two seals and the exchange counter persist across navigation',async({page})=>{
  await page.goto('/dungeon/mirage');
  const levels=page.locator('.mirage-levels button');
  await expect(levels).toHaveCount(7);
  await levels.last().click();
  await expect(levels.last()).toHaveAttribute('aria-pressed','true');
  const reward=page.locator('.mirage-reward');
  await expect(reward.locator('[data-currency=mirage1]')).toHaveCount(0);
  await expect(reward.locator('[data-currency=mirage2]')).toHaveAttribute('aria-label','16 Ấn Gương Bạc');
  await expect(reward.locator('[data-currency=mirage3]')).toHaveAttribute('aria-label','8 Ấn Gương Vàng');
  await page.getByRole('link',{name:'Chỉnh đội hình'}).click();
  await expect(page).toHaveURL(/party\?back=/);
  await page.locator('.page-header .back-button').first().click();
  await expect(levels.last()).toHaveAttribute('aria-pressed','true');
  await page.setViewportSize({width:960,height:600});
  await page.screenshot({path:'test-results/mirage-levels.png',fullPage:true});
  await page.getByRole('button',{name:'Bắt đầu thám hiểm'}).click();
  await expect(page.locator('.page-header')).toContainText('Tuyệt Cảnh · Lv.90');
  await page.reload();
  await expect(page.locator('.page-header')).toContainText('Tầng 1/5');
  await page.goto('/shop?tab=mirage');
  await expect(page.locator('.mirage-shop .core-exchange-item')).toHaveCount(6);
  await page.screenshot({path:'test-results/mirage-shop.png',fullPage:true});
  await page.getByRole('button',{name:'Đổi Ấn Gương Vàng lấy Crimson Prisma'}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('button',{name:'Tối đa'}).click();
  await expect(dialog.getByRole('spinbutton')).toHaveValue('4');
  await dialog.getByRole('button',{name:'Xác nhận đổi'}).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.utility-wallet [data-currency=crimson]')).toHaveAttribute('aria-label','9 Crimson Prisma');
  await expect(page.locator('.mirage-shop .core-exchange-heading [data-currency=mirage3]')).toHaveAttribute('aria-label','0 Ấn Gương Vàng');
  await page.getByRole('link',{name:/Hầm Ngục Ảo Ảnh/}).click();
  await expect(page.locator('.page-header')).toContainText('Tuyệt Cảnh · Lv.90');
});

test('final boss consumes exactly one shared ticket and deposits the shown seals', async({page})=>{
  await page.goto('/battle');
  await page.locator('.auto-battle-toggle').click();
  const receipt=page.locator('.mirage-payout');
  await expect(receipt).toContainText('Đã dùng 1 vé nhận thưởng.',{timeout:30000});
  await expect(receipt.locator('[data-currency=mirage1]')).toHaveAttribute('aria-label','5 Ấn Gương Đồng');
  await expect(receipt).toContainText('30 Bụi Sao');
  await receipt.getByRole('link',{name:/Đổi Ấn Gương/}).click();
  await expect(page.locator('.mirage-shop')).toBeVisible();
  await page.reload();
  await expect(page.locator('.mirage-shop .core-exchange-heading [data-currency=mirage1]')).toHaveAttribute('aria-label','5 Ấn Gương Đồng');
  await page.getByRole('link',{name:/Hầm Ngục Ảo Ảnh/}).click();
  await expect(page.locator('.mirage-tickets')).toContainText((WEEKLY_MIRAGE_TICKETS-1)+'/'+WEEKLY_MIRAGE_TICKETS);
  await page.locator('.mirage-levels button').last().click();
  await expect(page.locator('.mirage-tickets')).toContainText((WEEKLY_MIRAGE_TICKETS-1)+'/'+WEEKLY_MIRAGE_TICKETS);
});

test('studies use a separate persistent balance and scout hidden rooms',async({page})=>{
  await page.goto('/dungeon/mirage?level=90');
  await expect(page.locator('.mirage-tickets')).toContainText('5/5 vé');
  await expect(page.locator('.mirage-reward')).toContainText('100 Bụi Sao');
  await page.getByRole('link',{name:/Nâng cấp ·/}).click();
  await expect(page.locator('.study-tabs button')).toHaveCount(4);
  await page.getByRole('button',{name:/Thám hiểm/}).click();
  await page.screenshot({path:'test-results/mirage-studies.png',fullPage:true});
  await page.getByRole('button',{name:/Nâng La bàn sao/}).click();
  await page.getByRole('button',{name:'Xác nhận nâng cấp'}).click();
  await expect(page.locator('.page-header .mirage-dust')).toContainText('85 Bụi Sao');
  await page.reload();
  await expect(page.locator('.study-overview')).toContainText('1 / 100 cấp');
  await page.locator('.page-header .back-button').first().click();
  await expect(page.locator('.mirage-danger')).toContainText('La bàn hé lộ 1 phòng');
  await page.getByRole('button',{name:'Bắt đầu thám hiểm'}).click();
  await expect(page.locator('.mirage-node[data-kind=hidden]')).toHaveCount(5);
  await expect(page.locator('.mirage-forecast')).toContainText('Quái được');
  await page.screenshot({path:'test-results/mirage-fog.png',fullPage:true});
  await page.locator('.mirage-node:enabled').click();
  await expect(page.locator('.battle-page .page-header')).toContainText('Quái được');
  await page.screenshot({path:'test-results/mirage-battle.png',fullPage:true});
});

test('locked dungeon shows story links and blocks direct study access',async({page})=>{
  await page.goto('/dungeon');
  await expect(page.locator('.mirage-portal')).toContainText('0/3');
  await page.goto('/dungeon/mirage?upgrades=1');
  for(const id of ['takeshi','iris','fiona'])
    await expect(page.locator('.mirage-story-list a[href="/stories/'+id+'"]')).toBeVisible();
  await expect(page.locator('.study-tabs')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Bắt đầu thám hiểm'})).toHaveCount(0);
});
