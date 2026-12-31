import {test,expect} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';

const d=await loadContent();

for(const [ending,id] of [['unread','depths'],['foam','depths'],['shore','depths'],['unread','bubble'],['unread','tide']]){
 test('Morskaya in battle, Bellhaven '+ending+' '+id,async({page},info)=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  const save=createGameSave(d);
  if(ending!=='unread')save.storyFlags.push('east_campaign_completed','blair.end','bh.read.'+ending);
  save.unlockedCharacterIds.push('morskaya');
  save.party=['morskaya','arthur',null,null];
  save.partyPresets[0].slots=[...save.party];
  await page.addInitScript(raw=>{
   localStorage.setItem('northern-prisma.campaign.v7',raw);
   sessionStorage.setItem('northern-prisma.entered','1');
   localStorage.setItem('northern-prisma.combat.speed','normal');
   localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse'}));
  },encodeGameSave(save,d));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/quests?selected=forest_patrol');
  await page.getByRole('button',{name:/Xuất chiến/}).click();
  const execute=page.locator('.execute');
  await expect(execute).toBeEnabled();
  await page.locator('[data-gamepad-skill="morskaya.'+id+'"]').click();
  await page.mouse.move(0,0);
  await execute.click();
  const art=page.locator('canvas[data-morskaya="morskaya_'+id+'"]');
  if(id!=='depths'){
   await expect(art).toHaveCount(2);
   if(id==='bubble')await expect(page.locator('.combatant[data-bubble-shield] .bellhaven-bubble')).toHaveCount(2);
   if(process.env.BELLHAVEN_CAPTURE){
    await page.waitForTimeout(id==='bubble'?360:550);
    await page.screenshot({path:info.outputPath(id+'.png')});
   }
  }else{
   await expect(art).toHaveAttribute('data-illustration','/art/morskaya-'+(ending==='shore'?'shore':'depths')+'.png');
   await expect.poll(()=>art.evaluate(el=>{
    const canvas=el as HTMLCanvasElement;
    return canvas.getContext('2d')!.getImageData(canvas.width/2,canvas.height/2,1,1).data[3];
   })).toBeGreaterThan(0);
   if(process.env.BELLHAVEN_CAPTURE){
    await page.waitForTimeout(1320);
    await page.screenshot({path:info.outputPath(ending+'.png')});
   }
  }
  await expect(art).toHaveCount(0);
  expect(errors).toEqual([]);
 });
}
