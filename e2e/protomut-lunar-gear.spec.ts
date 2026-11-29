import {test,expect} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';
const content:any=await loadContent();
const names=['Bình Nguyệt Lộ','Ấn Nguyệt Hộ Mệnh','Chuông Nguyện Trăng'];
async function seed(page:any,score:number){
 const c=createGameSave(content);c.claimedFirstClearRewards.push('north_ke_01','north_ke_02');
 c.imprisonedLedger={week:'2026-11-23',earned:0,lastSerial:1,best:{imprisoned_protomut:score},selectedFrame:null};
 Object.assign(c,{coins:50000,prismaFragments:10000});
 c.gacha.totalPulls=1;c.gear=[{id:'gear_1',typeId:'t3_focused',stats:{attack:5}}];
 await page.addInitScript((raw:string)=>{localStorage.setItem('northern-prisma.campaign.v7',raw);sessionStorage.setItem('northern-prisma.entered','1');localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse'}));},encodeGameSave(c,content));
}
async function lastPage(page:any){await page.goto('/blacksmith?tab=effects');const next=page.getByRole('button',{name:'Trang sau',exact:true});while(await next.isEnabled())await next.click();}
test('Protomut 11 points keeps all three recipes locked and links to the right trial',async({page})=>{
 const errors:string[]=[];page.on('pageerror',(e:any)=>errors.push(e.message));await seed(page,11);await lastPage(page);
 for(const name of names){const card=page.getByRole('button',{name:new RegExp(name)});await expect(card).toHaveClass(/is-locked/);await card.click();await expect(page.getByRole('button',{name:'Rèn Gear Siêu Cấp',exact:true})).toBeDisabled();await expect(page.getByRole('link',{name:/Đạt 12 điểm tại/})).toHaveAttribute('href','/chronicles/imprisoned/protomut');}
 await page.goto('/chronicles/imprisoned/protomut');for(const name of names)await expect(page.getByText(name,{exact:false})).toBeVisible();expect(errors).toEqual([]);
});
test('Protomut 12 points unlocks recipes, craft confirmation/result and responsive cards',async({page})=>{
 const errors:string[]=[];page.on('pageerror',(e:any)=>errors.push(e.message));await seed(page,12);await lastPage(page);
 for(const name of names)await expect(page.getByRole('button',{name:new RegExp(name)})).not.toHaveClass(/is-locked/);
 await page.getByRole('button',{name:/Bình Nguyệt Lộ/}).click();await page.getByRole('button',{name:'Chọn nguyên liệu Gear T3',exact:true}).click();await page.getByRole('dialog').locator('.gear-card').first().click();await page.getByRole('button',{name:'Rèn Gear Siêu Cấp',exact:true}).click();await page.getByRole('button',{name:'Xác nhận chế tạo',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Bình Nguyệt Lộ');await expect(page.getByRole('dialog')).toContainText('Rèn thành công');await page.getByRole('button',{name:'Tiếp tục rèn',exact:true}).click();
 for(const width of [1440,390]){await page.setViewportSize({width,height:960});await lastPage(page);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await page.screenshot({path:`test-results/protomut-lunar-gear-${width}.png`,fullPage:true});}expect(errors).toEqual([]);
});
