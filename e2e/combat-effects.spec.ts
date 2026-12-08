import {test,expect,type Page} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave,encodeGameSave} from '../src/core/game-save.js';
const content:any=await loadContent();
async function begin(page:Page,party:string[],reduced=false){
 const save=createGameSave(content);save.party=party;save.partyPresets[0].slots=Array.from({length:4},(_,i)=>party[i]??null);save.unlockedCharacterIds=[...new Set([...save.unlockedCharacterIds,...party])];if(party.includes('astoria'))save.storyFlags.push('developer.astoria');
 await page.addInitScript(raw=>{if(!localStorage.getItem('northern-prisma.campaign.v7'))localStorage.setItem('northern-prisma.campaign.v7',raw);sessionStorage.setItem('northern-prisma.entered','1');localStorage.setItem('northern-prisma.combat.speed','normal');localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled:false}));
 (window as any).fx=[];(window as any).moves=[];const original=Element.prototype.animate;Element.prototype.animate=function(...args:any[]){if(this.matches('.combatant'))(window as any).moves.push({id:(this as HTMLElement).dataset.actorId,keys:args[0],at:performance.now()});return (original as any).apply(this,args);};
 new MutationObserver(records=>{for(const record of records)for(const node of Array.from(record.addedNodes)){if(node instanceof HTMLElement&&node.matches('[data-combat-fx]'))(window as any).fx.push({...node.dataset,svg:Boolean(node.querySelector('svg')),text:node.textContent,primary:node.classList.contains('primary-hit'),at:performance.now()});}}).observe(document,{childList:true,subtree:true});
 },encodeGameSave(save,content));await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});await page.goto('/quests?selected=forest_patrol');await page.getByRole('button',{name:/Xuất chiến/}).click();await expect(page.locator('.execute')).toBeEnabled();
}
async function cast(page:Page,id:string,target?:string){await expect(page.locator('.execute')).toBeEnabled();await page.locator(`[data-gamepad-skill="${id}"]`).click();await page.mouse.move(0,0);if(target)await page.locator(`[data-actor-id="${target}"] .target-hitbox`).click();await page.locator('.execute').click();}
async function fx(page:Page,source:string){return page.evaluate(source=>(window as any).fx.filter((f:any)=>f.fxSource===source),source);}
test('physical two-hit skill moves its source once and displays two ordered slash impacts on its chosen target',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await begin(page,['benard','garrek']);await cast(page,'benard.twin_blades','enemy_2');await expect(page.locator('.command-panel h2')).toHaveText('Lượt của Benard');await expect(page.locator('.combat-action-summary')).toContainText('Benard đang thi triển');await expect.poll(async()=>(await fx(page,'benard')).filter((f:any)=>f.combatFx==='hurt').length).toBe(2);const hits=(await fx(page,'benard')).filter((f:any)=>f.combatFx==='hurt');expect(hits.map((f:any)=>f.fxHit)).toEqual(['0','1']);expect(hits.every((f:any)=>f.fxTarget==='enemy_2'&&f.fxDamageType==='physical'&&f.svg)).toBe(true);expect(hits[1].at-hits[0].at).toBeGreaterThan(45);const moves=await page.evaluate(()=>(window as any).moves.filter((m:any)=>m.id==='benard'&&m.keys.some((k:any)=>k.translate)));expect(moves).toHaveLength(1);expect(errors).toEqual([]);
});
test('magical AoE creates one formation blast, with simultaneous small impacts at each enemy',async({page})=>{
 await begin(page,['lucien','garrek']);await cast(page,'lucien.tempest');await expect.poll(async()=>(await fx(page,'lucien')).filter((f:any)=>f.combatFx==='hurt').length).toBe(3);const frames=await fx(page,'lucien'),formation=frames.filter((f:any)=>f.combatFx==='formation'),hits=frames.filter((f:any)=>f.combatFx==='hurt');expect(formation).toHaveLength(1);expect(formation[0].fxDamageType).toBe('magical');expect(new Set(hits.map((f:any)=>f.fxTarget)).size).toBe(3);expect(Math.max(...hits.map((f:any)=>f.at))-Math.min(...hits.map((f:any)=>f.at))).toBeLessThan(65);await page.screenshot({path:'test-results/shared-magic-aoe.png',fullPage:true});
});
test('custom cosmic AoE keeps its own VFX while the primary target and all numbers remain visible',async({page})=>{
 await begin(page,['astoria','garrek']);await cast(page,'astoria.slash','enemy_2');await expect(page.locator('.cosmic-fx')).toHaveCount(1);await expect.poll(async()=>(await fx(page,'astoria')).filter((f:any)=>f.combatFx==='hurt').length).toBe(3);const frames=await fx(page,'astoria');expect(frames.some((f:any)=>f.combatFx==='formation')).toBe(false);const hits=frames.filter((f:any)=>f.combatFx==='hurt');expect(hits.every((f:any)=>f.fxCustom==='true'&&!f.svg)).toBe(true);expect(hits.filter((f:any)=>f.primary).map((f:any)=>f.fxTarget)).toEqual(['enemy_2']);
});
test('team shield lifts once, blocked hits avoid red flashes; reduced motion has no card movement and phone fits',async({page})=>{
 await begin(page,['elaine','garrek']);await cast(page,'elaine.sanctuary');await expect.poll(async()=>(await fx(page,'elaine')).filter((f:any)=>f.combatFx==='shield').length).toBe(2);await expect(page.locator('.execute')).toBeEnabled();const lift=await page.evaluate(()=>(window as any).moves.filter((m:any)=>m.id==='elaine'&&m.keys.some((k:any)=>k.translate)));expect(lift).toHaveLength(1);expect(lift[0].keys.some((k:any)=>k.translate==='0 -12px')).toBe(true);await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{(window as any).moves=[];(window as any).fx=[];});await cast(page,'$defend');await expect(page.locator('.execute')).toBeEnabled();expect(await page.evaluate(()=>(window as any).moves.length)).toBe(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);const blocked=await page.evaluate(()=>(window as any).fx.filter((f:any)=>f.combatFx==='block'));expect(blocked.every((f:any)=>f.svg)).toBe(true);
});
test('physical damage scaled by MAG still uses slashes, and route navigation does not replay the last action',async({page})=>{
 await begin(page,['lumine','garrek']);await cast(page,'lumine.edict','enemy_2');await expect.poll(async()=>(await fx(page,'lumine')).filter((f:any)=>f.combatFx==='hurt').length).toBeGreaterThan(0);expect((await fx(page,'lumine')).filter((f:any)=>f.combatFx==='hurt').every((f:any)=>f.fxDamageType==='physical')).toBe(true);await expect(page.locator('.execute')).toBeEnabled();const count=(await fx(page,'lumine')).length;await page.getByRole('link',{name:/The Prisma Origin/}).click();await page.getByRole('link',{name:/Tiếp tục trận/}).click();await expect(page.locator('.execute')).toBeEnabled();expect((await fx(page,'lumine')).length).toBe(count);
});

test('physical AoE makes one formation sweep',async({page})=>{
 await begin(page,['gawain','garrek']);await cast(page,'gawain.sweep');await expect.poll(async()=>(await fx(page,'gawain')).filter((f:any)=>f.combatFx==='formation').length).toBe(1);expect((await fx(page,'gawain')).find((f:any)=>f.combatFx==='formation').fxDamageType).toBe('physical');
});
test('Aurora follow-up has its own source movement while her team MP passive only pulses',async({page})=>{
 await begin(page,['aurora','freya']);
 for(let round=0;round<2;round++){await cast(page,'aurora.amplify','freya');await cast(page,'freya.fireball','enemy_2');await expect(page.locator('.execute')).toBeEnabled();}
 const frames=await fx(page,'aurora');expect(frames.filter((f:any)=>f.combatFx==='source'&&f.text.includes('Liên kích')).length).toBe(2);expect(frames.filter((f:any)=>f.combatFx==='passive'&&f.text.includes('Mạch sấm')).length).toBe(1);
 const passive=frames.find((f:any)=>f.combatFx==='passive'&&f.text.includes('Mạch sấm'));const moves=await page.evaluate(()=>(window as any).moves.filter((m:any)=>m.id==='aurora'));expect(moves.some((m:any)=>Math.abs(m.at-passive.at)<30&&m.keys.some((k:any)=>k.translate))).toBe(false);
});

test('a follow-up stays on its source card while the action panel and rail keep the original turn', async ({page})=>{
 await begin(page,['aurora','freya']);
 await cast(page,'aurora.amplify','freya');
 await cast(page,'freya.fireball','enemy_2');
 await cast(page,'aurora.amplify','freya');
 await cast(page,'freya.fireball','enemy_2');
 const label=page.locator('[data-actor-id=aurora] [data-local-reaction]');
 await expect(label).toContainText('Liên kích');
 await expect(page.locator('.command-panel h2')).toHaveText('Lượt của Freya');
 await expect(page.locator('.combat-action-summary')).toContainText('Aurora chen vào');
 await expect(page.locator('.turn-chips > button.acting')).toHaveAttribute('data-turn-owner','freya');
 await expect(page.locator('.battle-reactions')).toHaveCount(0);
 const speed=await label.evaluate(node=>getComputedStyle(node).getPropertyValue('--reaction-hold').trim());
 expect(speed).toBe('500ms');
 const motions=await page.evaluate(()=>(window as any).moves.filter((m:any)=>
   ['freya','aurora'].includes(m.id)&&m.keys.some((k:any)=>k.translate)));
 expect(motions.some((m:any)=>m.id==='aurora'&&m.keys.length===4&&m.keys[1].translate===m.keys[2].translate&&m.keys[3].translate==='0 0')).toBe(true);
 await expect(label).toHaveCount(0);
 await expect(page.locator('.execute')).toBeEnabled();
});
