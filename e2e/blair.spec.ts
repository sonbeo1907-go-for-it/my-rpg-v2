import {test,expect} from '@playwright/test';
import {loadContent} from '../scripts/load-content.mjs';
import {createGameSave, encodeGameSave} from '../src/core/game-save.js';
import {seaRoute} from '../src/core/bellhaven.js';
import {blairBooks,reopened} from '../src/core/blair-cases.js';
const content=await loadContent();
test('Blair opens after Orochi. Investigate, read evidence, save, unlock and enter the case', async({page})=>{
  const save=createGameSave(content);
  save.claimedFirstClearRewards.push('east_ke_08');
  await seed(page,save);
  await page.goto('/chronicles');
  await page.getByRole('link',{name:/Hồ sơ Blair/}).click();
  await expect(page.locator('.bl-drawer')).toHaveCount(0);
  await expect(page.locator('.bl-sealed')).toBeVisible();
  await page.getByRole('link',{name:/Người thuê/}).click();
  const desk=page.locator('.bl-itinerary');
  const current=desk.locator('[aria-current=step]');
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await current.click();
  await button('Trang sau →').click();
  await button('Khép trang').click();
  await expect(page.locator('.bl-paper')).toHaveCount(0);
  await current.click();
  await button('Phiếu lĩnh tiền').click();
  await expect(page.getByRole('status').filter({hasText:'Blair'})).toBeVisible();
  await button('Trở về').last().click();
  await page.reload();
  await page.getByRole('button',{name:/Chứng cứ/}).click();
  await expect(page.locator('.bl-proof')).toHaveCount(1);
  await button('Đóng').last().click();
  await current.click();
  await button('Tờ lót ám than').click();
  await button('Sổ giao than').click();
  await button('Khép hiện trường').click();
  await current.click();
  await button('Trang sau →').click();
  await button('Khép trang').click();
  await page.getByRole('link',{name:/Đến hồ sơ/}).click();
  await expect(current).toContainText('Ba đồng bạc');
  for(const width of [1440,960,390]){
    await page.setViewportSize({width,height:850});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  }
});

async function seed(page:import("@playwright/test").Page,save:ReturnType<typeof createGameSave>,musicEnabled=false){
  await page.addInitScript(({raw,musicEnabled})=>{
    if(!localStorage.getItem('northern-prisma.campaign.v7'))localStorage.setItem('northern-prisma.campaign.v7',raw);
    sessionStorage.setItem('northern-prisma.entered','1');
    localStorage.setItem('northern-prisma.settings.v1',JSON.stringify({musicEnabled,controlMode:'mouse'}));
  },{raw:encodeGameSave(save,content),musicEnabled});
}

test('Ashlyn disclosure requires all three matching exhibits', async({page})=>{
  const save=createGameSave(content);
  save.claimedFirstClearRewards.push('east_ke_08');
  for(const book of blairBooks){
    for(const n of book.nodes){
      if(n.id==='deduction') break;
      save.storyFlags.push('blair.'+n.id);
      for(const clue of n.clues??[])save.storyFlags.push('blair.'+clue.id);
    }
  }
  await seed(page,save);
  await page.goto('/chronicles/blair?book=cinderella');
  const active=page.locator('.bl-itinerary [aria-current=step]');
  await expect(active).toContainText('Người đi chiếc hài phải');
  await expect(page.getByText('Nửa trang báo')).toHaveCount(0);
  await active.click();
  const choose=(name:string)=>page.getByRole('button',{name,exact:true}).click();
  await choose('Găng tay của Oren');
  await expect(page.getByText(/Cần một thí nghiệm/)).toBeVisible();
  await expect(page.getByText('Nửa trang báo')).toHaveCount(0);
  await choose('Gót phải có rãnh');
  await choose('Giày lễ phục');
  await choose('Phiếu sửa gót');
  await expect(active).toContainText('Nửa trang báo');
  await page.reload();
  await expect(active).toContainText('Nửa trang báo');
});

test('Ash can choose her dress before the ball and reread her story', async({page})=>{
  const save=createGameSave(content);
  save.claimedFirstClearRewards.push('east_ke_08');
  for(const book of blairBooks){
    for(const n of book.nodes){
      if(n.id==='dress')break;
      save.storyFlags.push('blair.'+n.id);
      for(const clue of n.clues??[])save.storyFlags.push('blair.'+clue.id);
    }
  }
  await seed(page,save);
  await page.goto('/chronicles/blair?book=cinderella');
  const active=page.locator('.bl-itinerary [aria-current=step]');
  await expect(active).toContainText('Ba bà tiên');
  await active.click();
  const next=page.getByRole('button',{name:'Trang sau →'});
  for(let i=0;i<3;i++)await next.click();
  await expect(page.locator('.bl-letter')).toContainText('Ash vẫn xoay thêm một vòng nữa');
  await next.click();
  await next.click();
  await page.getByRole('button',{name:'Khép trang'}).click();
  await expect(page.locator('.bl-paper')).toHaveCount(0);
  await page.reload();
  await expect(active).toContainText('Một đôi găng trắng');
  await page.getByRole('button',{name:/Ba bà tiên/}).click();
  await expect(page.locator('.bl-letter')).toContainText('Fiona');
});

test('New evidence appears only after the last page and matched rows survive reload', async({page})=>{
  const save=createGameSave(content);
  save.claimedFirstClearRewards.push('east_ke_08');
  for(const n of blairBooks.flatMap(b=>b.nodes))for(const k of [n,...n.clues??[]])save.storyFlags.push('blair.'+k.id);
  await seed(page,save);
  await page.goto('/chronicles/blair?book=cinderella');
  const active=page.locator('.bl-itinerary [aria-current=step]');
  await expect(active).toContainText('Chiếc ghế bên cửa sổ');
  await expect(page.getByText(/Cinderella/)).toHaveCount(0);
  await active.click();
  await page.getByRole('button',{name:'Trang sau →'}).click();
  await page.getByRole('button',{name:'Khép trang'}).click();
  await expect(page.locator('.bl-paper')).toHaveCount(0);
  await active.click();
  await page.locator('.bl-copies button').filter({hasText:'Biên nhận số 17'}).click();
  await page.locator('.bl-copies button').filter({hasText:'Đơn mua Ban Ơn'}).click();
  await page.getByRole('button',{name:'Đối chiếu 2 / 2'}).click();
  await expect(page.locator('.bl-linked')).toContainText('Hai nhà');
  await page.reload();
  await active.click();
  await expect(page.locator('.bl-linked')).toContainText('Hai nhà');
});

test('Midnight loads its soundtrack and the full-screen enemy attack',async({page})=>{
  const save=createGameSave(content);
  save.claimedFirstClearRewards.push('east_ke_08');
  for(const n of [...blairBooks.flatMap(b=>b.nodes),...reopened.slice(0,5)])save.storyFlags.push('blair.'+n.id);
  // Keep the opening action with the boss, even when Iris rolls ahead at equal speed.
  save.party=['arthur','elaine',null,null];
  save.partyPresets[0].slots=[...save.party];
  await seed(page,save,true);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.addInitScript(()=>{
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      this.muted=true;
      this.addEventListener('playing',()=>{if(this.src.endsWith('/bgm/cinderella_boss.mp3'))document.body.dataset.midnight='playing';});
      return play.call(this);
    };
    new MutationObserver(()=>{
      if(document.querySelector('canvas[data-cinderella]'))document.body.dataset.heels='seen';
    }).observe(document,{childList:true,subtree:true});
  });
  await page.goto('/chronicles/blair?book=cinderella');
  await page.locator('.bl-itinerary [aria-current=step]').click();
  await page.getByRole('button',{name:'Vào trận'}).click();
  await expect(page.locator('[data-enemy-telegraph]').first()).toContainText('Gót phải');
  await expect(page.locator('body')).toHaveAttribute('data-midnight','playing');
  await expect(page.locator('body')).toHaveAttribute('data-heels','seen');
});

for(const ending of ['end','after']){
  test('Legacy '+ending+' save shows only collected papers and never opens file 00', async({page})=>{
    const save=createGameSave(content);
    save.claimedFirstClearRewards.push('east_ke_08');
    save.unlockedCharacterIds.push('blair');
    for(const node of [...blairBooks.flatMap(b=>b.nodes),...reopened]){
      save.storyFlags.push('blair.'+node.id);
      for(const clue of node.clues??[])save.storyFlags.push('blair.'+clue.id);
      if(node.id===ending)break;
    }
    await seed(page,save);
    await page.goto('/chronicles/blair?book=00');
    const sealed=page.locator('.bl-books > :last-child');
    await expect(sealed).toHaveAttribute('aria-disabled','true');
    await expect(sealed).toContainText('Tuyệt Mật');
    await expect(sealed.locator('a,button')).toHaveCount(0);
    await sealed.click();
    await expect(page.locator('.bl-itinerary,dialog[open]')).toHaveCount(0);
    for(const width of [1440,390]){
      await page.setViewportSize({width,height:850});
      if(width===390)await page.getByRole('link',{name:/Lời Nguyền/}).click();
      await page.getByRole('button',{name:/Ngăn tủ của Blair/}).click();
      const drawer=page.getByRole('dialog');
      await expect(drawer.getByText(/Thu đủ hai kỷ vật/)).toBeVisible();
      await expect(drawer.getByText('Cuống lệnh điều xe')).toBeVisible();
      await expect(drawer.locator('article')).toHaveCount(ending==='end'?1:2);
      await expect(drawer.getByText('Chữ ký bên mép phiếu cân')).toHaveCount(ending==='end'?0:1);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
      await drawer.getByRole('button',{name:'Đóng'}).click();
    }
    await page.goto('/characters/blair/equipment');
    await expect(page.getByText(/Thu đủ hai kỷ vật/)).toContainText(ending==='end'?'3/6':'4/6');
    await expect(page.getByRole('button',{name:/Ô 4:/})).toBeEnabled({enabled:ending==='after'});
  });
}

test('Bellhaven · first ending unlock, chalk dialogue, tides, testimony and persistence',async({page})=>{
  const c=createGameSave(content);
  c.storyFlags.push('east_campaign_completed','blair.end');
  await seed(page,c);
  await page.goto('/chronicles/blair');
  await page.locator('a.bh-cover').click();
  const current=page.locator('.bh-desk [aria-current=step]');
  const btn=(name:string)=>page.getByRole('button',{name,exact:true});
  await current.click();
  for(let i=0;i<8;i++){
    if(i===2)await expect(page.locator('.bh-slate')).toContainText('Ông có phải');
    await btn('Trang sau →').click();
  }
  await btn('Khép trang').click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await current.click();
  await btn('Bàn chân phải').click();
  await expect(page.locator('.bh-thought')).toContainText('Blair');
  await page.reload();
  await current.click();
  await expect(page.locator('.bh-tools')).toContainText('1 / 3');
  await btn('Hai vệt song song').click();
  await expect(btn('Xe kéo bên thềm')).toHaveCount(0);
  await btn('Nước lên').click();
  await btn('Xe kéo bên thềm').click();
  await btn('Khép hiện trường').click();
  await expect(current).toContainText('Hồi ký');
  for(const width of [1440,960,390]){
    await page.setViewportSize({width,height:810});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  }
});
test('Bellhaven · reviewed evidence and a signed choice survive reload',async({page})=>{
  const c=createGameSave(content);
  c.storyFlags.push('east_campaign_completed','blair.end');
  for(const step of ['arrival','strand','widow','cottage'])c.storyFlags.push('bh.run.'+step+'.done');
  c.storyFlags.push('bh.run.cottage.clue.letters','bh.run.cottage.clue.cast');
  await seed(page,c);
  await page.goto('/chronicles/blair?book=bellhaven');
  const current=page.locator('.bl-itinerary [aria-current=step]');
  await current.click();
  const box=page.locator('.bh-decision');
  await box.getByText('Để Agnes tự ký tên dưới câu chuyện').click();
  await box.getByText('Tám phong bì').click();
  await box.getByText(/Các đơn bị trả lại/).click();
  await box.getByRole('button',{name:'Chứng cứ'}).click();
  await page.getByText('Chứng cứ · Lần điều tra này',{exact:true}).waitFor();
  await page.getByRole('dialog').last().getByRole('button',{name:'Đóng'}).click();
  await box.getByText('Ký biên bản',{exact:true}).click();
  await expect(page.locator('.bh-prose')).toContainText('Bà Agnes ký tên');
  await page.reload();
  await expect(current).toContainText('Mặt trái tờ giấy can');
});

test('Bellhaven · sign a rescue order, finish, rewrite only the last choice and face the tide',async({page})=>{
  const c=createGameSave(content);
  c.storyFlags.push('east_campaign_completed','blair.end','bh.run.order.choice.deliberate',
    'bh.run.clock.choice.aligned','bh.run.keeper.choice.rescue','bh.run.agnes.choice.private',
    'bh.run.meal.choice.motor','bh.run.lunch.choice.wait','bh.run.relay.choice.engineer',
    'bh.run.rig.clue.brake','bh.run.rig.clue.plan');
  for(const n of seaRoute(c)){
    if(n.id==='lift')break;
    c.storyFlags.push('bh.run.'+n.id+'.done');
  }
  await seed(page,c);
  await page.goto('/chronicles/blair?book=bellhaven');
  const current=page.locator('.bl-itinerary [aria-current=step]');
  const btn=(name:string)=>page.getByRole('button',{name,exact:true});
  const sign=async()=>{
    await btn('Ký biên bản').click();
    await expect(page.locator('.bh-prose')).toBeVisible();
    await btn('Khép trang').click();
  };
  await current.click();
  await btn('Kéo tay trái ngay').click();
  await btn('Sơ đồ đóng khung').click();
  await page.getByText(/Theo sơ đồ, tay trái/).click();
  await sign();
  await current.click();
  await expect(page.locator('.bh-prose')).toContainText('Tôi kéo cần');
  for(let i=0;i<4;i++)await btn('Trang sau →').click();
  await btn('Khép trang').click();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await page.reload();
  await page.getByText('Các trang đã lưu · Viết lại hồi ký').click();
  await page.locator('.bh-row').filter({hasText:'Chữ ký trên lệnh cứu hộ'}).click();
  await btn('Viết lại').click();
  await current.click();
  await btn('Chèn phanh trơn rồi tách đối trọng').click();
  await btn('Nhãn đồng sau phao').click();
  await page.getByText(/Giữ khoang bên kia/).click();
  await sign();
  await expect(current).toContainText('Leviathan');
  await current.click();
  await btn('Vào trận').click();
  await expect(page.getByRole('progressbar',{name:'Mực nước'})).toHaveAttribute('max','26');
  await expect(page.locator('[data-enemy-telegraph="bellhaven"]').first()).toContainText('Chìa van phụ');
});
