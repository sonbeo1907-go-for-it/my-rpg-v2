import {test,expect} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';

const content=await loadContent();

for(const speed of ['normal','fast'])test(`a faster enemy's first skill is shown before damage with logs off (${speed})`,async({page})=>{
 const save=createGameSave(content);
 save.party=['arthur'];
 save.partyPresets[0].slots=['arthur',null,null,null];
 await page.addInitScript(({raw,speed})=>{
  sessionStorage.setItem('northern-prisma.entered','1');
  localStorage.setItem('northern-prisma.campaign.v7',raw);
  localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse',battleLogs:false}));
  localStorage.setItem('northern-prisma.combat.speed',speed);
 },{raw:encodeGameSave(save,content),speed});
 if(speed==='fast'){
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
 }
 await page.goto('/chronicles/training');
 await page.getByRole('spinbutton',{name:'SPD bù nhìn',exact:true}).fill('100');
 await page.getByRole('spinbutton',{name:'ATK bù nhìn',exact:true}).fill('45');
 await page.getByRole('combobox',{name:'Hành vi',exact:true}).selectOption('skills');
 await page.getByRole('button',{name:'Bắt đầu luyện tập',exact:true}).click();

 const cue=page.locator('[data-enemy-action="opening"]');
 await expect(cue).toContainText('Bù nhìn 1 ra tay trước · Đòn thử sức');
 const hp=page.locator('.ally-grid .combatant[data-actor-id="arthur"] .hp-bar');
 const initial=await hp.evaluate((bar:HTMLProgressElement)=>({value:bar.value,max:bar.max}));
 expect(initial.value).toBe(initial.max);
 await expect(page.locator('.battle-log')).toHaveCount(0);

 await expect(page.locator('[data-enemy-action="resolved"]')).toContainText('Bù nhìn 1 đã dùng Đòn thử sức');
 await expect.poll(()=>hp.evaluate((bar:HTMLProgressElement)=>bar.value)).toBeLessThan(initial.max);
 await expect(page.locator('.execute')).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
