import {test,expect} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';

test('Ares shows his tier and the cleave shakes the battlefield on contact',async({page})=>{
 const content=await loadContent(),save=createGameSave(content);
 save.unlockedCharacterIds.push('ares');
 save.party=['ares',null,null,null];
 save.partyPresets[0].slots=[...save.party];
 await page.addInitScript((raw:string)=>{
  if(sessionStorage.getItem('ares-fixture'))return;
  sessionStorage.setItem('ares-fixture','1');
  localStorage.setItem('northern-prisma.campaign.v7',raw);
  sessionStorage.setItem('northern-prisma.entered','1');
  localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse'}));
 },encodeGameSave(save,content));
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/quests?tab=hunt&selected=forest_patrol');
 await page.getByRole('button',{name:/Xuất chiến/}).first().click();
 const owner=page.locator('.combatant[data-actor-id="ares"]');
 await page.locator('[data-gamepad-skill="ares.fury"]').click();
 await page.locator('.execute').click();
 await expect(owner).toContainText('Chiến Ý Dâng Trào · 1/3 · ATK +40%');
 await page.locator('[data-gamepad-skill="ares.cleave"]').click();
 await page.locator('.combatant[data-actor-id="enemy_1"]').click();
 await page.locator('.execute').click();
 const cut=page.locator('[data-fx-target="enemy_1"][data-fx-presentation="ares_cleave"] svg.ares-cut');
 await expect(cut).toBeAttached();
 await expect.poll(()=>page.locator('.battle-page').evaluate(el=>el.getAnimations().some(anim=>{
  const effect=anim.effect as KeyframeEffect;
  return effect.getTiming().delay>0&&effect.getKeyframes().some(f=>f.translate==='-5px 10px');
 })),{intervals:[20,40]}).toBe(true);
 await expect(cut).toHaveCount(0);
 expect(errors).toEqual([]);
});
