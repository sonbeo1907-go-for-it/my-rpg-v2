import {test,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';
const content:any=await loadContent();
async function setup(page:any,unlocked=true,medal=false){
 const s=createGameSave(content);if(unlocked)s.claimedFirstClearRewards.push('north_ke_01','north_ke_02');
 if(medal)s.imprisonedLedger={week:'2026-11-23',earned:12,lastSerial:4,best:{imprisoned_protomut:40},selectedFrame:null};
 await page.addInitScript((raw:string)=>{localStorage.setItem('northern-prisma.campaign.v7',raw);sessionStorage.setItem('northern-prisma.entered','1');localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse',battleLogs:false}));},encodeGameSave(s,content));
}
test('locked encounter explains northern prerequisite',async({page})=>{await setup(page,false);await page.goto('/chronicles/imprisoned/protomut');await expect(page.getByText('Hoàn thành Đêm Không Yên Dưới Mái Trọ để mở thử thách.')).toBeVisible();await expect(page.getByRole('button',{name:'Bắt đầu thử thách'})).toHaveCount(0);});
test('builder 60-point range, exact HP scouting, return path, responsive view and battle gauge',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await setup(page);await page.goto('/chronicles');await page.locator('a[href="/chronicles/imprisoned/protomut"]').click();
 await expect(page.locator('h1')).toHaveText('Đối Đầu Thần Bị Giam Cầm');await expect(page.locator('.trial-condition')).toHaveCount(9);
 await page.getByRole('button',{name:'Cấp 90'}).click();await page.getByRole('radio',{name:'Sinh lực dị thường · Mức 3',exact:true}).click();await page.locator('.trial-scout summary').click();
 await expect(page.locator('.trial-scout')).toContainText('70.163');await expect(page.locator('.trial-scout')).toContainText('39.993');
 await page.getByRole('button',{name:'Đặc trưng siêu trùm'}).click();await page.getByRole('radio',{name:'Huyết Nguyệt Cuộn Trào · Mức 3',exact:true}).click();await expect(page.locator('.trial-score strong')).toHaveText('12');
 for(const width of [1440,768,390]){await page.setViewportSize({width,height:960});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await page.screenshot({path:`test-results/protomut-builder-${width}.png`,fullPage:true});}
 await page.setViewportSize({width:1440,height:960});
 await writeFile('test-results/protomut-inspect.html',await page.evaluate(()=>{const clone=document.documentElement.cloneNode(true) as HTMLElement;clone.querySelectorAll('script').forEach(e=>e.remove());const base=document.createElement('base');base.href=location.origin;clone.querySelector('head')!.prepend(base);return '<!doctype html>'+clone.outerHTML;}));
 await page.getByRole('link',{name:'Đội hình',exact:true}).click();await expect(page).toHaveURL(/\/party\?/);await expect(page.locator('.trial-enter')).toHaveCount(0);await page.getByRole('link',{name:'Trở về',exact:true}).click();await expect(page).toHaveURL(/imprisoned\/protomut.*blood_moon=3/);await expect(page.locator('h1')).toHaveText('Đối Đầu Thần Bị Giam Cầm');
 await page.getByRole('button',{name:'Bắt đầu thử thách',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Đi vào',exact:true}).click();await expect(page).toHaveURL(/\/battle/);
 await expect(page.locator('.god-combat-gauge')).toContainText('/ 30');await expect(page.locator('[data-god-part]')).toHaveCount(3);await page.screenshot({path:'test-results/protomut-battle.png',fullPage:true});expect(errors).toEqual([]);
});
test('permanent nameframes can be selected, saved and unavailable tiers stay locked',async({page})=>{
 await setup(page,true,true);await page.goto('/home');await page.getByRole('button',{name:'Hồ sơ người chơi',exact:true}).click();await page.getByRole('button',{name:'Đổi khung tên',exact:true}).click();
 const dialog=page.getByRole('dialog');await expect(dialog.getByRole('button',{name:/Vàng/})).toBeDisabled();await dialog.getByRole('button',{name:/Bạc/}).click();await dialog.getByRole('button',{name:'Áp dụng',exact:true}).click();await expect(page.locator('h1')).toHaveClass(/name-frame-silver/);await page.reload();await expect(page.locator('h1')).toHaveClass(/name-frame-silver/);
});
