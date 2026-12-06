import {test,expect,type Page} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';

const content=await loadContent();
const stageSelector='[data-scene-mode="capital_stage"]';

async function cast(page:Page,id:string){
  await page.locator(`[data-gamepad-skill="${id}"]`).click();
  await page.mouse.move(0,0);
  await page.locator('.execute').press('Enter');
}

async function startPerformance(page:Page){
  const save=createGameSave(content);
  save.party=['robina','arthur','elaine','garrek'];
  save.partyPresets[0].slots=[...save.party];
  save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,'robina'])];
  await page.addInitScript(raw=>{
    if(localStorage.getItem('northern-prisma.campaign.v7'))return;
    localStorage.setItem('northern-prisma.campaign.v7',raw);
    localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false,controlMode:'mouse'}));
    localStorage.setItem('northern-prisma.combat.speed','fast');
    sessionStorage.setItem('northern-prisma.entered','1');
  },encodeGameSave(save,content));
  await page.goto('/quests?tab=hunt&selected=forest_patrol');
  await page.getByRole('button',{name:/Xuất chiến/}).first().click();
  await cast(page,'robina.stage');
  await expect(page.locator(stageSelector)).toHaveAttribute('data-robina-stage','playing');
}

test('Robina opens her stage, cycles the lighting and fades in order without blocking combat',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await startPerformance(page);
  const stage=page.locator(stageSelector);
  const left=stage.locator('[data-stage-light="left"]');
  const right=stage.locator('[data-stage-light="right"]');
  const stick=stage.locator('[data-stage-stick]').first();
  const curtains=stage.locator('[data-stage-curtains]');
  await expect(stage).toHaveCSS('pointer-events','none');
  await expect(stage.locator('image')).toHaveAttribute('href','/art/robina-stage.svg');
  await expect(stage.locator('[data-stage-light]')).toHaveCount(2);
  expect(await stage.locator('[data-stage-stick]').count()).toBeGreaterThan(20);
  await expect(left).toHaveCSS('transition-delay','0.98s');
  await expect(stick).toHaveCSS('transition-delay','1.26s');
  await expect(left).toHaveCSS('opacity','1');
  await expect(stick).toHaveCSS('opacity','1');

  const colorCycle=async(side:typeof left)=>side.locator(':scope > g').evaluate(el=>{
    const [animation]=el.getAnimations();
    animation.pause();
    animation.currentTime=0;
    const initial=getComputedStyle(el).filter;
    animation.currentTime=8800;
    return [initial,getComputedStyle(el).filter];
  });
  const [leftColors,rightColors]=[await colorCycle(left),await colorCycle(right)];
  expect(leftColors[0]).not.toBe(leftColors[1]);
  expect(rightColors[0]).not.toBe(rightColors[1]);
  expect(leftColors[0]).not.toBe(rightColors[0]);

  for(const width of [1440,768,390]){
    await page.setViewportSize({width,height:width===1440?960:844});
    await expect(stage).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    await page.screenshot({path:`test-results/robina-stage-${width}.png`});
  }
  await page.setViewportSize({width:1440,height:960});
  await page.screenshot({path:'test-results/robina-stage-art.png',style:'.battle-page > :not([data-robina-stage]), nextjs-portal { visibility: hidden !important; }'});
  // Capture the transition timing when the mode expires while issuing real battle commands.
  const ending=stage.evaluate(el=>new Promise<{delay:string[];middle:number[];final:number[]}>((resolve)=>{
    const layers=['[data-stage-light]','[data-stage-stick]','[data-stage-curtains]'].map(s=>el.querySelector(s)!);
    const opacity=()=>layers.map(layer=>Number(getComputedStyle(layer).opacity));
    const observer=new MutationObserver(()=>{
      if(el.getAttribute('data-robina-stage')!=='leaving')return;
      observer.disconnect();
      const delay=layers.map(layer=>getComputedStyle(layer).transitionDelay);
      window.setTimeout(()=>{
        const middle=opacity();
        window.setTimeout(()=>resolve({delay,middle,final:opacity()}),650);
      },570);
    });
    observer.observe(el,{attributes:true,attributeFilter:['data-robina-stage']});
  }));
  const banner=page.locator('[data-mode-banner="capital_stage"]');
  for(let i=0;i<22&&await banner.count();i++)await cast(page,'$defend');
  await expect(banner).toHaveCount(0);
  const fade=await ending;
  expect(fade.delay).toEqual(['0s','0.22s','0.87s']);
  expect(fade.middle[0]).toBeLessThan(.1);
  expect(fade.middle[1]).toBeLessThan(.6);
  expect(fade.middle[2]).toBeGreaterThan(.95);
  expect(fade.final[2]).toBeLessThan(.4);
  await expect(stage).toHaveCount(0);
  await expect(page.locator('[data-gamepad-skill="$defend"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('reduced motion shows the open stage immediately with static lights and sticks',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await startPerformance(page);
  const stage=page.locator(stageSelector);
  await expect(stage.locator('[data-stage-light="left"]')).toHaveCSS('opacity','1');
  await expect(stage.locator('[data-stage-stick]').first()).toHaveCSS('opacity','1');
  expect(await stage.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0);
});
