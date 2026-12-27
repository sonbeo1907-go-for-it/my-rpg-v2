import test from 'node:test';import assert from 'node:assert/strict';
import {loadContent} from '../scripts/load-content.mjs';
import {promotionalBanner,activeRecruitmentBanners,rotationSchedule,resolveRecruitmentBanner,characterDrawChance,drawBannerCharacter,inRateUpGroup,validateRateUpSnapshot} from '../src/core/rate-up.js';
import {pullGacha} from '../src/core/economy.js';
import {createGameSave,encodeGameSave,decodeGameSave} from '../src/core/game-save.js';
import {validateContent} from '../src/core/content.js';
const c=await loadContent(),date=s=>new Date(s),day=s=>date(s+'T05:00:00Z');
const schedule=s=>rotationSchedule(c,s),first=s=>schedule(day(s)).banners[0];
test('calendar changes at midnight Vietnam, Monday/Thursday distinct factions and Sunday two triples',()=>{
 const m=first('2026-11-02'),t=first('2026-11-05'),s=schedule(day('2026-11-08')).banners;
 assert.equal(schedule(date('2026-11-04T16:59:59Z')).banners[0].id,m.id);
 assert.equal(schedule(date('2026-11-04T17:00:00Z')).banners[0].id,t.id);
 assert.notEqual(m.groupId,t.groupId);assert.equal(s.length,2);assert.notEqual(s[0].groupId,s[1].groupId);
 for(const b of s){assert.equal(b.featured.length,3);assert.equal(new Set(b.featured).size,3);}
 assert.deepEqual(first('2026-11-04'),m);assert.deepEqual(first('2026-11-07'),t);
 assert.equal(schedule(date('2026-11-08T16:59:59Z')).banners.length,2);assert.equal(schedule(date('2026-11-08T17:00:00Z')).banners.length,1);
});
test('one hundred weeks never repeat a character still in the last-15 queue; Sunday uses the same queue',()=>{
 let queue=[],foreign=0,seen=0;const start=Date.parse('2026-11-02T05:00:00Z');
 for(let week=0;week<100;week++)for(const offset of [0,3,6]){
  const {banners,queue:actual}=schedule(new Date(start+(week*7+offset)*86400000));
  for(const b of banners){const g=c.banners.standard.rateUpRotation.groups.find(g=>g.id===b.groupId);assert.ok(inRateUpGroup(c.characters[b.featured[0]],g));assert.ok(inRateUpGroup(c.characters[b.featured[1]],g));if(!inRateUpGroup(c.characters[b.featured[2]],g))foreign++;seen++;
   assert.ok(b.featured.every(id=>!queue.includes(id)));queue.push(...b.featured);queue=queue.slice(-15);
  }assert.deepEqual(actual,queue);
 }assert.ok(foreign/seen>.35&&foreign/seen<.65);
});
test('calendar is deterministic across content instances and returned data cannot mutate cache',()=>{
 const a=first('2026-11-05');a.featured[0]='arthur';assert.notEqual(first('2026-11-05').featured[0],'arthur');
 assert.deepEqual(rotationSchedule(structuredClone(c),day('2026-11-05')),schedule(day('2026-11-05')));
});
test('conditional probabilities partition 25%, 12.5%, 12.5%, 50% exactly and off-rate excludes featured',()=>{
 const b=first('2026-11-05');let tally={};for(let i=0;i<8000;i++){const id=drawBannerCharacter(b,(i+.5)/8000);tally[id]=(tally[id]??0)+1;}
 assert.deepEqual(b.featured.map(id=>tally[id]),[2000,1000,1000]);assert.ok(Math.abs(b.characterPool.reduce((sum,id)=>sum+characterDrawChance(b,id),0)-1)<1e-12);
 assert.deepEqual([0,.25,.375].map(n=>drawBannerCharacter(b,n)),b.featured);assert.ok(!b.featured.includes(drawBannerCharacter(b,.5)));
 assert.ok(characterDrawChance(b,'astoria')>0);assert.equal(characterDrawChance(c.banners.standard,'dain'),1/c.banners.standard.standardDrawPool.length);assert.equal(characterDrawChance(c.banners.standard,'flynn'),0);
});
test('Sunday banners share the same pity and gear pulls do not change it',()=>{
 const now=day('2026-11-08'),b=schedule(now).banners,s=createGameSave(c);
 s.prisma=1;s.crimsonPrisma=3;s.gacha.totalPulls=98;s.gacha.pity={character:98,standard:7};
 const out=pullGacha(s,c,b[1].id,1,()=>.9,now);
 assert.equal(out.results[0].filler,true);assert.equal(out.campaign.gacha.pity.character,99);
 const gear=pullGacha(out.campaign,c,'standard',1,()=>0,now);
 assert.equal(gear.campaign.gacha.pity.character,99);assert.equal(gear.campaign.gacha.pity.standard,8);
 const hit=pullGacha(gear.campaign,c,b[0].id,1,()=>0,now);
 assert.equal(hit.results[0].guaranteed,true);assert.equal(hit.results[0].characterId,b[0].featured[0]);
 assert.equal(hit.campaign.gacha.pity.character,0);
 assert.deepEqual(decodeGameSave(encodeGameSave(hit.campaign,c),c).gacha.lastSummon.rateUp,hit.campaign.gacha.lastSummon.rateUp);
});
test('legacy banner progress migrates once without summing; pity crosses banner expiry and save reload',()=>{
 const s=createGameSave(c),old=first('2026-11-02'),current=first('2026-11-05');
 const sunday=schedule(day('2026-11-08')).banners[0];
 s.crimsonPrisma=20;s.gacha.totalPulls=100;s.gacha.pity={[old.id]:99,[sunday.id]:10};
 const loaded=decodeGameSave(encodeGameSave(s,c),c);
 assert.deepEqual(loaded.gacha.pity,{character:99});
 const out=pullGacha(loaded,c,current.id,1,()=>0,day('2026-11-05'));
 assert.equal(out.results[0].guaranteed,true);assert.deepEqual(out.campaign.gacha.pity,{character:0});
});
test('old saves without rate-up still load and expired banners cannot debit wallet or RNG',()=>{
 const s=createGameSave(c);s.crimsonPrisma=100;assert.deepEqual(decodeGameSave(encodeGameSave(s,c),c).gacha,s.gacha);
 assert.throws(()=>pullGacha(s,c,first('2026-11-02').id,10,()=>{throw Error('RNG must not run');},day('2026-11-05')),/đã thay đổi/);assert.equal(s.crimsonPrisma,100);assert.equal(s.gacha.totalPulls,0);
 assert.equal(resolveRecruitmentBanner(c,'rateup_fake',day('2026-11-05')),null);
});
test('ten pulls settle pity sequentially and historical rate-up survives a calendar change',()=>{
 const now=day('2026-11-05'),b=first('2026-11-05'),s=createGameSave(c);s.crimsonPrisma=20;s.gacha.totalPulls=98;s.gacha.pity={character:98};
 const values=[.9,0,.25,...Array.from({length:8},()=>[.9,0]).flat()];const out=pullGacha(s,c,b.id,10,()=>{assert.ok(values.length);return values.shift();},now);
 assert.equal(out.results[1].characterId,b.featured[1]);assert.equal(out.campaign.gacha.pity.character,8);assert.equal(out.campaign.crimsonPrisma,10);
 assert.deepEqual(decodeGameSave(encodeGameSave(out.campaign,c),c).gacha.lastSummon,out.campaign.gacha.lastSummon);
 assert.ok(validateRateUpSnapshot(out.campaign.gacha.lastSummon.rateUp,c.banners.standard));const bad=structuredClone(out.campaign);bad.gacha.lastSummon.rateUp.featured[0]='unknown_character';assert.throws(()=>encodeGameSave(bad,c),/lịch sử|Lịch sử/);
});
test('rate-up roster excludes starters, developer and free recruitment-only characters; definitions validate',()=>{
 assert.deepEqual(validateContent(c),[]);for(const id of c.banners.standard.rateUpRotation.roster){assert.ok(!c.characters[id].developerOnly);assert.ok(!c.characters[id].recruitmentOnly);assert.ok(!c.economy.default.starterCharacters.includes(id));}
});

test('a promotion coexists with Sunday, shares pity, and retains history after replacing the lineup',()=>{
 const now=day('2026-12-27');
 const custom={...c,promotion:{groupId:'moon',featured:['bianca','luna','rhett']}};
 const [p,...rest]=activeRecruitmentBanners(custom,now);
 assert.equal(p.id,'promo_moon');
 assert.deepEqual(rest.slice(0,-1),rotationSchedule(c,now).banners);
 assert.equal(rest.at(-1).id,'standard');
 assert.deepEqual(p.featured,custom.promotion.featured);
 assert.equal(p.art,'/art/luna-moonfield.svg');
 assert.ok(p.characterPool.includes('dain'));
 assert.deepEqual(p.featured.map(id=>characterDrawChance(p,id)),[.25,.125,.125]);
 const s=createGameSave(c);
 s.crimsonPrisma=2;
 s.gacha.pity={character:98};
 s.gacha.totalPulls=98;
 const first=pullGacha(s,custom,rest[0].id,1,()=>.9,now);
 const result=pullGacha(first.campaign,custom,p.id,1,()=>0,now);
 assert.equal(result.results[0].characterId,'bianca');
 assert.equal(result.results[0].guaranteed,true);
 assert.equal(result.campaign.gacha.rateUpMileage,2);
 const changed={...c,promotion:{groupId:'academy',featured:null}};
 assert.equal(resolveRecruitmentBanner(changed,p.id,now),null);
 assert.deepEqual(decodeGameSave(encodeGameSave(result.campaign,changed),changed).gacha.lastSummon.rateUp.featured,p.featured);
});
test('all themes support defaults, moon includes revelations, and nobles never offer Bianca',()=>{
 for(const group of c.banners.standard.rateUpRotation.groups){
  const b=promotionalBanner(c,{groupId:group.id,featured:null});
  assert.equal(b.featured.length,3);
  assert.ok(b.featured.every(id=>inRateUpGroup(c.characters[id],group)));
 }
 const moon=c.banners.standard.rateUpRotation.groups.find(g=>g.id==='moon');
 for(const id of ['luna','bianca','rhett','chelsea','noelle'])assert.ok(inRateUpGroup(c.characters[id],moon));
 const noble=promotionalBanner(c,{groupId:'nobles',featured:null});
 assert.equal(characterDrawChance(noble,'bianca'),0);
 assert.equal(promotionalBanner(c,{groupId:'nobles',featured:['bianca','luna','rhett']}),null);
 assert.equal(promotionalBanner(c,{groupId:'moon',featured:['luna','luna','rhett']}),null);
 assert.equal(promotionalBanner(c,{groupId:'moon',featured:['luna','arthur','rhett']}),null);
 const seen=new Set();
 for(let i=0;i<160;i+=3){
  for(const b of rotationSchedule(c,new Date(day('2026-12-27').getTime()+86400000*i)).banners){
   seen.add(b.groupId);
   if(b.groupId==='nobles')assert.ok(!b.characterPool.includes('bianca')&&!b.featured.includes('bianca'));
  }
 }
 assert.ok(seen.has('moon')&&seen.has('nobles'));
});
test('automatic special lineups follow Vietnam resets, a manual lineup stays put and old quotes expire',()=>{
 const cfg={groupId:'moon',featured:null};
 const special={...c,promotion:cfg};
 const offer=iso=>activeRecruitmentBanners(special,date(iso))[0];
 const mon=offer('2026-12-27T17:00:00Z');
 assert.equal(mon.startDate,'2026-12-28');
 assert.equal(mon.endDate,'2026-12-31');
 assert.deepEqual(offer('2026-12-30T16:59:59Z'),mon);
 const thu=offer('2026-12-30T17:00:00Z');
 const sun=offer('2027-01-02T17:00:00Z');
 const next=offer('2027-01-03T17:00:00Z');
 assert.equal(sun.endDate,'2027-01-04');
 for(const [from,to] of [[mon,thu],[thu,sun],[sun,next]]){
  assert.notEqual(from.featured[0],to.featured[0]);
  assert.equal(new Set(to.featured).size,3);
  assert.equal(from.endsAt,to.startsAt);
  assert.equal(resolveRecruitmentBanner(special,from.id,new Date(to.startsAt)),null);
 }
 const s=createGameSave(special);s.crimsonPrisma=2;
 let rolls=0;
 assert.throws(()=>pullGacha(s,special,mon.id,1,()=>++rolls,new Date(thu.startsAt)),/thay đổi/);
 assert.equal(rolls,0);assert.equal(s.crimsonPrisma,2);
 const out=pullGacha(s,special,mon.id,1,()=>.9,new Date(mon.startsAt));
 const manual={...c,promotion:{groupId:'moon',featured:mon.featured}};
 const snapshot=decodeGameSave(encodeGameSave(out.campaign,manual),manual).gacha.lastSummon.rateUp;
 assert.equal(snapshot.startDate,mon.startDate);
 assert.deepEqual(snapshot.featured,mon.featured);
 assert.deepEqual(activeRecruitmentBanners(manual,new Date(next.startsAt))[0].featured,mon.featured);
});
