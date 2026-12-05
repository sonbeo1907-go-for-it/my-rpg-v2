import {test,expect,type Page} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';

const content=await loadContent();
const effect=content.gearEffects.martial_insight;
const signature=content.exclusiveGear['arthur.intro'];

async function seed(page:Page,controlMode:'mouse'|'gamepad'){
 const save=createGameSave(content);
 save.gear=[
  {id:'rune_1',typeId:'t4_stats',primaryStat:'attack',secondaryStat:'magic',stats:{attack:5,magic:3}},
  {id:'rune_2',typeId:'t4_effect',effectId:effect.id,stats:{}},
 ];
 save.craftedGearSerial=2;
 save.equipment.arthur=['rune_2','rune_1'];
 save.exclusiveGear=[{templateId:signature.id,statKey:'attack',statValue:5}];
 save.equippedExclusiveGear.arthur=signature.id;
 await page.addInitScript(({raw,controlMode})=>{
  localStorage.setItem('northern-prisma.campaign.v7',raw);
  sessionStorage.setItem('northern-prisma.entered','1');
  localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({controlMode,musicEnabled:false}));
  if(controlMode==='gamepad'){
   const pad={id:'Equipment Test',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
   (window as any).__equipmentPad=pad;
   Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]});
  }
 },{raw:encodeGameSave(save,content),controlMode});
 await page.goto('/characters/arthur/equipment');
}

test('hover reveals the item effect and currently equipped signature without choosing gear',async({page},testInfo)=>{
 await seed(page,'mouse');
 const card=page.locator('.gear-grid .gear-card.t4_effect');
 await card.hover();
 const tooltip=page.getByRole('tooltip',{name:effect.name,exact:true});
 await expect(tooltip).toContainText(effect.description);
 await expect(card).toHaveAttribute('aria-pressed','false');
 await expect(page.getByRole('button',{name:'Trang bị vào ô này',exact:true})).toBeDisabled();
 await page.screenshot({path:testInfo.outputPath('equipment-tooltip-desktop.png')});

 await page.locator('.exclusive-slot-heading').hover();
 const exclusive=page.getByRole('tooltip',{name:signature.name,exact:true});
 await expect(exclusive).toContainText(signature.passive.description);
 await expect(tooltip).toHaveCount(0);
 await page.keyboard.press('Escape');
 await expect(exclusive).toHaveCount(0);
});

test('gamepad focus opens the occupied slot tooltip and D-pad updates it',async({page},testInfo)=>{
 await page.setViewportSize({width:390,height:844});
 await seed(page,'gamepad');
 const slots=page.locator('.equipment-slots button');
 await expect(slots.nth(0)).toBeFocused();
 await expect(page.getByRole('tooltip',{name:effect.name,exact:true})).toContainText(effect.description);
 await page.evaluate(()=>{(window as any).__equipmentPad.buttons[15].pressed=true;});
 await expect(slots.nth(1)).toBeFocused();
 await page.evaluate(()=>{(window as any).__equipmentPad.buttons[15].pressed=false;});
 const stat=page.locator('.equipment-tooltip').filter({hasText:'Dòng chính'});
 await expect(stat).toContainText('Dòng chính: ATK +5');
 await expect(stat).toContainText('Dòng phụ: MAG +3');
 await expect(page.getByRole('tooltip',{name:effect.name,exact:true})).toHaveCount(0);
 await expect(slots.nth(0)).toHaveClass(/selected/);
 const within=await stat.evaluate(node=>{
  const rect=node.getBoundingClientRect();
  return rect.left>=0&&rect.right<=innerWidth+1&&rect.top>=0&&rect.bottom<=innerHeight+1;
 });
 expect(within).toBe(true);
 await page.screenshot({path:testInfo.outputPath('equipment-tooltip-phone.png')});
 await page.evaluate(()=>{(window as any).__equipmentPad.buttons[1].pressed=true;});
 await expect(stat).toHaveCount(0);
 await page.evaluate(()=>{(window as any).__equipmentPad.buttons[1].pressed=false;});
 await expect(page).toHaveURL(/characters\/arthur\/equipment/);
});

test('equipped item details are available in the comparison panel and inventory',async({page})=>{
 await seed(page,'mouse');
 const tooltip=page.getByRole('tooltip',{name:effect.name,exact:true});
 await page.locator('.equipment-slots button').first().hover();
 await expect(tooltip).toContainText(effect.description);
 await page.mouse.move(0,0);
 await expect(tooltip).toHaveCount(0);

 const summary=page.locator('.equipped-gear-summary');
 await expect(summary).toContainText(effect.name);
 await summary.focus();
 await expect(tooltip).toContainText(effect.description);
 await expect(page.getByRole('button',{name:'Tháo món đang dùng',exact:true})).toBeEnabled();
 await page.goto('/inventory?status=equipped');
 await page.locator('.gear-card.t4_effect').hover();
 await expect(tooltip).toContainText(effect.description);
 await page.goto('/inventory?tab=exclusive');
 await page.locator('.exclusive-inventory-card').hover();
 await expect(page.getByRole('tooltip',{name:signature.name,exact:true})).toContainText(signature.passive.description);
});
