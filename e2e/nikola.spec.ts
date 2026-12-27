import {test,expect} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';

test('Nikola charges a coil then scatters light from the selected target',async({page})=>{
 const content=await loadContent(),save=createGameSave(content);
 save.unlockedCharacterIds.push('nikola');
 save.party=['nikola',null,null,null];
 save.partyPresets[0].slots=[...save.party];
 await page.addInitScript((raw:string)=>{
  if(sessionStorage.getItem('nikola-fixture'))return;
  sessionStorage.setItem('nikola-fixture','1');
  localStorage.setItem('northern-prisma.campaign.v7',raw);
  sessionStorage.setItem('northern-prisma.entered','1');
  localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse'}));
 },encodeGameSave(save,content));
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/quests?tab=hunt&selected=forest_patrol');
 await page.getByRole('button',{name:/Xuất chiến/}).first().click();
 const owner=page.locator('.combatant[data-actor-id="nikola"]');
 await expect(owner).toContainText('Hội Tụ');
 await page.locator('[data-gamepad-skill="nikola.coil"]').click();
 await page.locator('.execute').click();
 await expect(owner.locator('[data-fx-presentation="nikola_coil"] svg.nikola-light')).toBeAttached();
 await expect(owner).toContainText('Tán Xạ',{timeout:15000});
 await page.locator('[data-gamepad-skill="nikola.dawn"]').click();
 await page.locator('.combatant[data-actor-id="enemy_1"]').click();
 await page.locator('.execute').click();
 await expect(page.locator('[data-fx-target="enemy_1"][data-fx-presentation="nikola_dawn"] svg.nikola-light')).toBeAttached();
 await expect(page.locator('[data-fx-presentation="nikola_ray"] svg.nikola-light')).toHaveCount(2);
 expect(errors).toEqual([]);
});
