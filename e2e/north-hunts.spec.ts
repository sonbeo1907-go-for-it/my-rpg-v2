import {mkdir} from 'node:fs/promises';import {test,expect} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';import {createGameSave,encodeGameSave} from '../src/core/game-save.js';const c:any=await loadContent();
async function fixture(page:any,clears:string[]=[]){const s=createGameSave(c);s.claimedFirstClearRewards=clears;await page.addInitScript((raw:string)=>{if(sessionStorage.getItem('north-fixture'))return;sessionStorage.setItem('north-fixture','1');localStorage.setItem('northern-prisma.campaign.v7',raw);sessionStorage.setItem('northern-prisma.entered','1');localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse'}));},encodeGameSave(s,c));}
test('north locked route names Orochi; earned route shows two fixed-level quests and damage-class scouting',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await fixture(page);await page.goto('/quests?tab=north');await expect(page.getByRole('heading',{name:'Đường lên miền tuyết chưa mở'})).toBeVisible();await expect(page.getByRole('link',{name:'Đến Thảo Phạt Phương Đông →'})).toHaveAttribute('href','/quests?tab=east&selected=east_ke_08');expect(errors).toEqual([]);
});
test('north quest board remains legible at three viewport sizes and launches a Lv50 multiwave encounter',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await fixture(page,['east_ke_08','north_ke_01']);await page.goto('/quests?tab=north&selected=north_ke_02');await expect(page.locator('[aria-label="Cấp cố định"]')).toContainText('Level 50');await expect(page.locator('.quest-card')).toHaveCount(2);await expect(page.locator('.quest-details')).toContainText('70% sát thương thường');await expect(page.locator('.quest-details')).toContainText('110% sát thương hiệu ứng');
 await mkdir('.taste-skill/north-hunts',{recursive:true});for(const width of [1440,768,390]){await page.setViewportSize({width,height:960});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await page.screenshot({path:'.taste-skill/north-hunts/quests-'+width+'.png',fullPage:true});}
 await page.getByRole('button',{name:'Xuất chiến',exact:false}).click();await expect(page).toHaveURL(/battle/);await expect(page.locator('main')).toContainText('Bóng Đen Bám Đèn');expect(errors).toEqual([]);
});
test('snow-town home unlocks after KE2, applies and persists with its matching existing BGM asset',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await fixture(page,['east_ke_08','north_ke_01','north_ke_02']);await page.goto('/home');await page.getByRole('button',{name:'Hồ sơ người chơi',exact:true}).click();await page.getByRole('button',{name:'Đổi cảnh nền và nhạc'}).click();await page.locator('[data-home-option=snow_town]').click();await page.getByRole('button',{name:'Áp dụng cảnh nền'}).click();await expect(page.locator('[data-home-scene]')).toHaveAttribute('data-home-scene','snow_town');await page.reload();await expect(page.locator('[data-home-scene]')).toHaveAttribute('data-home-scene','snow_town');await expect(page.locator('.home-scene-background')).toHaveCSS('background-image',/home-snow-town.svg/);for(const width of [1440,768,390]){await page.setViewportSize({width,height:960});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await page.screenshot({path:'.taste-skill/north-hunts/home-'+width+'.png',fullPage:true});}const response=await page.request.get('/bgm/bgm_snow_town.mp3',{headers:{Range:'bytes=0-127'}});expect(response.status()).toBe(206);expect(errors).toEqual([]);
});

test('North third key event opens five contracts and the solo Crane launches from the board', async ({page}) => {
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await fixture(page,['east_ke_08','north_ke_01','north_ke_02','north_ke_03']);
 await page.goto('/quests?tab=north&selected=north_ke_03');
 await expect(page.locator('.quest-card')).toHaveCount(8);
 await expect(page.locator('.quest-details')).toContainText('19998');
 await expect(page.getByRole('heading',{name:/Hợp Đồng Hội Thợ Săn/})).toBeVisible();
 await page.locator('[data-encounter-id=north_hunt_01]').click();
 await expect(page.locator('.quest-details')).toContainText('3 đợt');
 await page.locator('[data-encounter-id=north_hunt_02]').click();
 await expect(page.locator('.quest-details')).toContainText('Cần Cẩu Mất Kiểm Soát');
 await page.getByRole('button',{name:'Xuất chiến',exact:false}).click();
 await expect(page).toHaveURL(/battle/);
 await expect(page.locator('main')).toContainText('Cần Cẩu Mất Kiểm Soát');
 expect(errors).toEqual([]);
});
