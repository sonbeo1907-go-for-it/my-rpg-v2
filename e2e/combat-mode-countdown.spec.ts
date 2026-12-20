import {expect,test} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';

const content=await loadContent();
test('Xyannua shows a ring with the current mode rounds on the top-left of her card',async({page})=>{
  const save=createGameSave(content);
  save.party=['xyannua',null,null,null];
  save.partyPresets[0].slots=[...save.party];
  save.unlockedCharacterIds.push('xyannua');
  await page.addInitScript(raw=>{
    if(sessionStorage.getItem('mode-countdown-fixture'))return;
    sessionStorage.setItem('mode-countdown-fixture','1');
    sessionStorage.setItem('northern-prisma.entered','1');
    localStorage.setItem('northern-prisma.campaign.v7',raw);
    localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse'}));
    localStorage.setItem('northern-prisma.combat.speed','fast');
  },encodeGameSave(save,content));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/chronicles/training');
  await page.getByRole('button',{name:'Bắt đầu luyện tập',exact:true}).click();
  const card=page.locator('[data-actor-id="xyannua"]');
  const circle=card.locator('.combat-mode-countdown');
  await expect(card).toBeVisible();
  await expect(circle).toHaveCount(0);
  for(const skill of ['xyannua.analysis','xyannua.analysis','xyannua.rebuttal']){
    await page.locator('[data-gamepad-skill="'+skill+'"]').click();
    await page.locator('.execute').click();
  }
  await expect(circle).toHaveAttribute('aria-label',/Thấu Hiểu Nguyên Ngữ · còn [45] vòng/);
  await expect(circle).toBeVisible();
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:960});
    const bounds=await card.boundingBox();
    const badge=await circle.boundingBox();
    expect(bounds&&badge).toBeTruthy();
    expect(badge!.x-bounds!.x).toBeGreaterThanOrEqual(0);
    expect(badge!.x-bounds!.x).toBeLessThan(24);
    expect(badge!.y).toBeLessThan(bounds!.y);
    expect(badge!.y+badge!.height).toBeGreaterThan(bounds!.y);
  }
  await page.locator('[data-gamepad-skill="$defend"]').click();
  await page.locator('.execute').click();
  await expect(circle).toHaveAttribute('aria-label',/còn [34] vòng/);
});
