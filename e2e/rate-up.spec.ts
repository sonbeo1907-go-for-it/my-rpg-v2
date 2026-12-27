import {writeFile} from 'node:fs/promises';
import {test,expect,type Page} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';
import {activeRecruitmentBanners,rotationSchedule} from '../src/core/rate-up.js';
const c:any=await loadContent();
const thursday=new Date('2026-11-05T05:00:00Z'),sunday=new Date('2026-11-08T05:00:00Z');
async function seed(page:Page,now=thursday,prisma=20){await page.clock.setFixedTime(now);const s=createGameSave(c);s.prisma=prisma;s.crimsonPrisma=prisma;s.coins=10000;await page.addInitScript(raw=>{localStorage.setItem('northern-prisma.campaign.v7',raw);sessionStorage.setItem('northern-prisma.entered','1');Math.random=()=>.9;localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse'}));},encodeGameSave(s,c));}
test('weekday faction artwork and exact odds are readable at desktop, tablet and phone',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await seed(page);const b=rotationSchedule(c,thursday).banners[0];await page.goto('/recruitment?banner='+b.id);
 await expect(page.locator('[data-active-banner]')).toHaveAttribute('data-active-banner',b.id);await expect(page.locator('.rateup-featured a')).toHaveCount(3);await expect(page.locator('.banner-card')).toHaveCount(3);await expect(page.locator('.pity-panel')).toContainText('0/100');await expect(page.locator('.rateup-terms')).toContainText('Sau 99 lượt');
 await page.getByText('Tỷ lệ nhận thưởng',{exact:true}).click();await expect(page.locator('.rateup-odds')).toContainText('0,25%');await expect(page.locator('.rateup-odds')).toContainText('0,125%');
 for(const width of [1440,768,390]){await page.setViewportSize({width,height:960});await page.locator('.rateup-layout').scrollIntoViewIfNeeded();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);if(width===390){const sidebar=await page.locator('.banner-sidebar').boundingBox(),layout=await page.locator('.rateup-layout').boundingBox();expect(Math.abs(sidebar!.width-layout!.width)).toBeLessThan(2);}await page.screenshot({path:'test-results/rateup-'+width+'.png',fullPage:true});}
 expect(errors).toEqual([]);let html=await page.content();html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace('<head>','<head><base href="'+new URL(page.url()).origin+'">');await writeFile('out/rateup-inspect.html',html);
});
test('Tavern opens the displayed faction banner and Sunday has two independently selectable invitations',async({page})=>{
 await seed(page,sunday);await page.goto('/home');const banners=activeRecruitmentBanners(c,sunday);
 await expect(page.locator('.home-rateup-slide')).toHaveCount(3);await page.locator('.carousel-dot').nth(1).click();await expect(page.locator('.carousel-dot').nth(1)).toHaveAttribute('aria-current','true');await expect(page.locator('.home-rateup-controls')).not.toContainText('2 / 2');await expect(page.locator('.home-rateup-slide').nth(1)).toHaveAttribute('aria-hidden','false');
 await page.locator('.home-rateup-slide').nth(1).click();await expect(page.locator('[data-active-banner]')).toHaveAttribute('data-active-banner',banners[1].id);await expect(page.locator('.banner-card')).toHaveCount(4);
 await page.screenshot({path:'test-results/rateup-sunday.png',fullPage:true});
});
test("home keeps every menu link above its recruitment card as the window scales", async ({page}) => {
  await seed(page, sunday);
  await page.goto("/home");
  await expect(page.locator(".home-menu-link")).toHaveCount(10);
  await expect(page.locator(".home-rateup-carousel")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  for (const [width, height, fits] of [
    [2553, 1558, true], [1920, 1080, true], [1366, 768, true], [1280, 720, true],
    [1280, 550, false], [768, 800, false], [390, 844, false], [320, 568, false],
  ] as const) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const layout = await page.locator(".home-screen").evaluate(home => {
      const rect = (selector: string) => home.querySelector(selector)!.getBoundingClientRect();
      const toolbar = rect(".home-toolbar"), left = rect(".home-nav-left"), right = rect(".home-nav-right");
      const invite = rect(".home-rateup-carousel"), footer = rect(".home-footer");
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        sameStart: Math.abs(left.top - right.top) < 1,
        clear: toolbar.bottom <= Math.min(left.top,right.top) &&
          Math.max(left.bottom,right.bottom) <= invite.top && invite.bottom <= footer.bottom+1,
        fits: document.documentElement.scrollHeight <= innerHeight+1,
      };
    });
    expect(layout.overflow, `Horizontal overflow at ${width}×${height}`).toBeLessThanOrEqual(1);
    expect(layout.sameStart && layout.clear, `Home overlap at ${width}×${height}`).toBe(true);
    if (fits) expect(layout.fits, `Unexpected scroll at ${width}×${height}`).toBe(true);
  }
  await page.setViewportSize({width:1366,height:768});
  const rightMenu=page.locator(".home-nav-right");
  const rightBefore=await rightMenu.boundingBox();
  await page.locator(".home-nav-left .home-menu-link").first().evaluate(link => {
    link.style.minHeight = "12rem";
  });
  expect(await rightMenu.boundingBox()).toEqual(rightBefore);

  await page.locator('.home-menu-link[href^="/characters"]').scrollIntoViewIfNeeded();
  await expect(page.locator('.home-menu-link[href^="/characters"]')).toBeInViewport();
  await page.getByRole("button",{name:"Ủy Thác Hằng Ngày",exact:false}).click();
  await expect(page.getByRole("dialog",{name:"Ủy Thác Hằng Ngày"})).toBeVisible();
});

test('Sunday invitation slides after ten seconds and can be paused without changing navigation',async({page})=>{
 await page.clock.install({time:sunday});await seed(page,sunday);await page.goto('/home');await expect(page.locator('.home-rateup-slide').first()).toHaveAttribute('aria-hidden','false');
 await page.clock.runFor(10020);await expect(page.locator('.home-rateup-slide').nth(1)).toHaveAttribute('aria-hidden','false');
 await page.getByRole('button',{name:'Tạm dừng chuyển banner tự động'}).click();await page.mouse.move(900,500);await page.locator('body').click({position:{x:900,y:500}});await page.clock.runFor(20000);await expect(page.locator('.home-rateup-slide').nth(1)).toHaveAttribute('aria-hidden','false');
 await page.screenshot({path:'test-results/rateup-tavern-sunday.png'});
});
test('roll commits the selected banner history and uses the rate-up pity lane, results survive reload',async({page})=>{
 await seed(page);const b=rotationSchedule(c,thursday).banners[0];await page.goto('/recruitment?banner='+b.id);await page.getByRole('button',{name:'Chiêu mộ 1 lần'}).click();await expect(page.getByRole('button',{name:'Bỏ qua → Kết quả'})).toBeVisible();await page.getByRole('button',{name:'Bỏ qua → Kết quả'}).click();
 await expect(page).toHaveURL(/results/);const s=await page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('northern-prisma.profiles.v1')!).entries[0].text));expect(s.prisma).toBe(20);expect(s.crimsonPrisma).toBe(19);expect(s.gacha.lastSummon.rateUp.id).toBe(b.id);expect(s.gacha.pity.character).toBe(1);await page.reload();await expect(page.getByRole('heading',{name:'Những hồi đáp từ Prisma'})).toBeVisible();
});
test('midnight keeps the selected gear conversion and updates character banners',async({page})=>{
 await seed(page,new Date('2026-11-07T16:59:59Z'),0);await page.goto('/recruitment');await page.getByRole('button',{name:'Chiêu mộ 1 lần'}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.clock.setFixedTime(new Date('2026-11-07T17:00:01Z'));await page.evaluate(()=>window.dispatchEvent(new Event('focus')));await expect(page.getByRole('dialog')).toBeVisible();await expect(page.locator('.banner-card')).toHaveCount(4);await page.getByRole('button',{name:'Hủy',exact:true}).click();const s=await page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('northern-prisma.profiles.v1')!).entries[0].text));expect(s.coins).toBe(10000);expect(s.prisma).toBe(0);
});

test('all six faction scenes render their own artwork with three live names',async({page})=>{
 await seed(page);const found=new Map<string,any>();for(let i=0;i<240&&found.size<6;i++){const date=new Date(thursday.getTime()+i*86400000);for(const b of rotationSchedule(c,date).banners)if(!found.has(b.groupId))found.set(b.groupId,{date,b});}
 expect(found.size).toBe(6);for(const [group,{date,b}]of found){await page.clock.setFixedTime(date);await page.goto('/recruitment?banner='+b.id);await expect(page.locator('[data-active-banner]')).toHaveAttribute('data-active-banner',b.id);await expect(page.locator('.rateup-stage .faction-scene')).toHaveAttribute('src',b.art);await expect(page.locator('.rateup-featured a')).toHaveCount(3);await page.locator('.rateup-stage').screenshot({path:'test-results/rateup-scene-'+group+'.png'});}
});

test('special offer is visible without developer access and its draw survives reload',async({page})=>{
 await seed(page,sunday);
 const p=activeRecruitmentBanners(c,sunday)[0];
 await page.goto('/recruitment?banner='+p.id);
 await expect(page.locator('[data-active-banner]')).toHaveAttribute('data-active-banner',p.id);
 await expect(page.locator('.rateup-period')).toContainText('Chiêu Mộ Đặc Biệt');
 await expect(page.locator('.rateup-stage .faction-scene')).toHaveAttribute('src',p.art);
 await expect(page.locator('.promotion-edit')).toHaveCount(0);
 await page.getByRole('button',{name:'Chiêu mộ 1 lần'}).click();
 await page.getByRole('button',{name:'Bỏ qua → Kết quả'}).click();
 await page.waitForURL('**/recruitment/results*');
 await page.reload();
 await expect(page.locator('a[href*="banner='+p.id+'"]').first()).toBeVisible();
});
test('desktop promotion editor saves the lineup, restores it and rechecks permissions', async ({page})=>{
 const save=createGameSave(c);
 await page.addInitScript(raw=>{
  sessionStorage.setItem("northern-prisma.entered","1");
  sessionStorage.setItem("northern-prisma.active-profile","1");
  const entry=()=>({id:1,username:"Arthur",revision:"0",updatedAt:1,text:raw});
  Object.assign(window,{isTauri:true,__TAURI_INTERNALS__:{
   invoke:async (command:string,args:any)=>{
    switch(command){
     case 'save_directory': return 'C:/Test/NorthernPrisma/saves';
     case 'list_profiles': return [entry()];
     case 'read_profile': return entry();
     case 'write_profile': raw=args.text;return entry();
     case 'developer_access':return args.id===1 && args.saveId===JSON.parse(raw).save_id && !localStorage.getItem('test.revoked');
     case 'read_promotion':return JSON.parse(localStorage.getItem('test.promotion')??'null');
     case 'write_promotion':localStorage.setItem('test.promotion',JSON.stringify(args.config));return;
     default:throw Error(command);
    }
   }
  }});
 },encodeGameSave(save,c));
 await page.goto('/home');
 async function openEditor(){
  await page.getByRole('button',{name:'Mở Settings',exact:true}).click();
  await page.getByRole('button',{name:'Chiêu Mộ Đặc Biệt',exact:true}).click();
 }
 await openEditor();
 const modal=page.getByRole('dialog',{name:'Chiêu Mộ Đặc Biệt'});
 await modal.locator('#promotion-group').selectOption('nobles');
 await expect(modal.locator('option[value="bianca"]')).toHaveCount(0);
 await modal.locator('#promotion-group').selectOption('moon');
 await modal.getByRole('checkbox').uncheck();
 await modal.locator('select').nth(1).selectOption('rhett');
 await modal.locator('select').nth(2).selectOption('luna');
 await modal.locator('select').nth(3).selectOption('chelsea');
 await modal.screenshot({path:'test-results/promotion-editor.png'});
 await modal.getByText('Lưu cấu hình').click();
 await expect(modal).toHaveCount(0);
 await page.goto('/recruitment?banner=characters');
 await expect(page.locator('.promotion-edit')).toHaveCount(0);
 await expect(page.locator('.rateup-featured strong')).toHaveText(['rhett','luna','chelsea'].map(id=>c.characters[id].name));
 await openEditor();
 await modal.getByRole('checkbox').check();
 await page.evaluate(()=>localStorage.setItem('test.revoked','1'));
 await modal.getByText('Lưu cấu hình').click();
 await expect(modal.getByRole('alert')).toContainText('Developer');
 await page.reload();
 await expect(page.locator('.rateup-featured strong').first()).toHaveText(c.characters.rhett.name);
 await page.getByRole('button',{name:'Mở Settings',exact:true}).click();
 await expect(page.locator('.promotion-edit')).toHaveCount(0);
});
test('the special tab keeps focus and drops a stale quote at midnight',async({page})=>{
 await seed(page,new Date("2026-12-27T16:59:59Z"),0);
 const group=c.promotion.groupId;
 test.skip(c.promotion.featured!==null,'Manual special lineup');
 await page.goto('/recruitment?banner=characters');
 const stage=page.locator('[data-active-banner]');
 await expect(stage).toHaveAttribute('data-active-banner','promo_'+group+'_2026-12-27');
 await page.getByRole('button',{name:'Chiêu mộ 1 lần'}).click();
 await expect(page.getByRole('dialog')).toBeVisible();
 await page.clock.setFixedTime(new Date("2026-12-27T17:00:00Z"));
 await page.evaluate(()=>window.dispatchEvent(new Event("focus")));
 await expect(stage).toHaveAttribute('data-active-banner','promo_'+group+'_2026-12-28');
 await expect(page.getByRole('dialog')).toHaveCount(0);
});
