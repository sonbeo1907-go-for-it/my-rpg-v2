import {isMoonlightCharacter} from './moonlight-roster.js';
import {seededRandom} from './random.js';
import {dungeonDay} from './dungeon-rules.js';

const DAY=86400000, OFFSET=7*3600000;
const periods = [{offset:0,length:3,slots:1},{offset:3,length:3,slots:1},{offset:6,length:1,slots:2}];
const cache=new WeakMap();
const pick=(items,random)=>items[Math.floor(random()*items.length)];
const fillerRoster = content => Object.values(content.characters).filter(actor => actor.filler).map(actor => actor.id);
const hash=text=>{let n=2166136261;for(const char of text)n=Math.imul(n^char.charCodeAt(0),16777619);return n>>>0;};
const atDay=day=>Date.parse(day+'T00:00:00Z');
const dayText=ms=>new Date(ms).toISOString().slice(0,10);
export const CHARACTER_PITY_KEY = 'character';
export const rateUpPityKey=banner=>banner.featured?CHARACTER_PITY_KEY:banner.id;
export function rateUpGroups(content){return content.banners.standard.rateUpRotation?.groups??[];}
const allowed = (id, group) => !group.excluded?.includes(id);
export function inRateUpGroup(actor, group) {
 if (!actor || !allowed(actor.id, group)) return false;
 if (group.moonlight) return isMoonlightCharacter(actor);
 return Boolean(group.tag ? actor.tags?.includes(group.tag) :
   group.affiliations?.some(id=>id===actor.affiliation||id===actor.secondaryAffiliation));
}

function characterOffer(content, group) {
 const base = content.banners.standard, rules = base.characterBanner;
 return {
  ...base, baseBannerId:base.id, pityKey:CHARACTER_PITY_KEY, groupId:group.id,
  name:group.name, title:group.title, description:group.description, art:group.art, accent:group.accent,
  scheduleVersion:base.rateUpRotation.version, gearWeight:0, gearRates:[],
  characterWeight:rules.officialWeight, fillerWeight:rules.fillerWeight, fillerPool:fillerRoster(content),
  pity:{characterAt:rules.pityAt},
  characterPool:base.characterPool.filter(id=>allowed(id,group)&&!content.economy.default.starterCharacters.includes(id)),
 };
}

// The special offer follows the same reset dates, on an independent random stream.
function promotionPeriod(now) {
 const day = atDay(dungeonDay(now));
 const weekday = (new Date(day).getUTCDay()+6)%7;
 const period = periods.find(p=>weekday>=p.offset && weekday<p.offset+p.length);
 const start = day - (weekday-period.offset)*DAY;
 return {startDate:dayText(start),endDate:dayText(start+period.length*DAY),
  startsAt:start-OFFSET,endsAt:start+period.length*DAY-OFFSET};
}

function automaticLineup(content, group, pool, period) {
 const cfg = content.banners.standard.rateUpRotation;
 const seed = [cfg.seed,cfg.version,'promotion',group.id].join(':');
 const own = pool.filter(id=>inRateUpGroup(content.characters[id],group));
 // Shuffle the main slot independently of the two companions, so its rotation covers the whole group before repeating.
 const elapsed = (atDay(period.startDate)-atDay(cfg.epoch))/DAY;
 const index = Math.floor(elapsed/7)*periods.length + periods.findIndex(p=>p.offset===((elapsed%7)+7)%7);
 const random = seededRandom(hash(seed));
 for(let i=own.length-1;i>0;i--){
  const j = Math.floor(random()*(i+1));
  [own[i],own[j]]=[own[j],own[i]];
 }
 const slot = ((index%own.length)+own.length)%own.length;
 const companions = own.filter((_,i)=>i!==slot && (own.length<4 || i!==(slot+own.length-1)%own.length));
 const draw = seededRandom(hash(seed+':'+period.startDate));
 const take = () => companions.splice(Math.floor(draw()*companions.length),1)[0];
 return [own[slot],take(),take()];
}

export function promotionalBanner(content, config = content.promotion, now = new Date()) {
 const group = rateUpGroups(content).find(g=>g.id===config?.groupId);
 if (!group) return null;
 const offer = characterOffer(content,group);
 const period = config.featured === null ? promotionPeriod(now) : null;
 const featured = period ? automaticLineup(content,group,offer.characterPool,period) : config.featured;
 if (!Array.isArray(featured) || featured.length!==3 || new Set(featured).size!==3 ||
     !featured.every(id=>offer.characterPool.includes(id))) return null;
 const id = 'promo_'+group.id+(period ? '_'+period.startDate : '');
 return {...offer, ...period, id, promotional:true, featured:[...featured]};
}

// Calendar replay is profile-independent: opening the game or pulling never rerolls its lineup.
// The versioned roster is pinned in content so simply adding a character does not rewrite history.
export function rotationSchedule(content,now=new Date()){
 const base=content.banners.standard,cfg=base.rateUpRotation;if(!cfg)return {banners:[],queue:[]};
 const day=dungeonDay(now),target=atDay(day),epoch=atDay(cfg.epoch);
 if(target<epoch)return {banners:[],queue:[]};
 let memo=cache.get(content);if(memo?.day===day)return structuredClone(memo.value);
 const random=seededRandom(hash(cfg.seed+':'+cfg.version)),queue=[];
 const pinned=cfg.roster.filter(id=>base.characterPool.includes(id));
 let active=[];
 for(let week=epoch;week<=target;week+=7*DAY){
  let firstGroup=null;
  for(const period of periods){
   const start=week+period.offset*DAY;if(start>target)break;
   const current=[],excluded=[];if(period.offset===3)excluded.push(firstGroup);
   for(let slot=0;slot<period.slots;slot++){
    const roster=[...pinned,...(cfg.rosterAdditions??[]).filter(a=>atDay(a.from)<=start).map(a=>a.id)];
    const available=roster.filter(id=>!queue.includes(id));
    const groups=cfg.groups.filter(g=>(!g.from||atDay(g.from)<=start)&&!excluded.includes(g.id)&&available.filter(id=>inRateUpGroup(content.characters[id],g)).length>=3);
    if(!groups.length)throw Error('Chưa đủ nhân vật để lập đợt Chiêu Mộ không trùng.');
    const group=pick(groups,random);excluded.push(group.id);if(period.offset===0)firstGroup=group.id;
    const own=available.filter(id=>inRateUpGroup(content.characters[id],group)),featured=[];
    for(let i=0;i<2;i++){const id=pick(own,random);featured.push(id);own.splice(own.indexOf(id),1);}
    const outside=available.filter(id=>allowed(id,group)&&!inRateUpGroup(content.characters[id],group));
    featured.push(pick(random()<.5&&outside.length?outside:own,random));
    queue.push(...featured);queue.splice(0,Math.max(0,queue.length-cfg.queueLimit));
    const end=start+period.length*DAY;
    current.push({...characterOffer(content,group),id:'rateup_'+dayText(start)+'_'+slot,featured,startDate:dayText(start),endDate:dayText(end),startsAt:start-OFFSET,endsAt:end-OFFSET});
   }
   if(target>=start&&target<start+period.length*DAY)active=current;
  }
 }
 const value={banners:active,queue:[...queue]};cache.set(content,{day,value:structuredClone(value)});return value;
}
const drawPool = banner => banner.featured ? banner.characterPool : (banner.standardDrawPool ?? banner.characterPool);
export function standardRecruitmentBanner(content) {
 const base = content.banners.standard;
 return {...base,characterPool:drawPool(base),fillerPool:fillerRoster(content)};
}
export function activeRecruitmentBanners(content,now=new Date()){const promo=promotionalBanner(content,content.promotion,now);
 return [...(promo?[promo]:[]),...rotationSchedule(content,now).banners,standardRecruitmentBanner(content)];
}
export function resolveRecruitmentBanner(content,id,now=new Date()){
 const fixed=Object.hasOwn(content.banners,id)?content.banners[id]:null;
 if(fixed)return id==="standard"?standardRecruitmentBanner(content):fixed;
 const promo=promotionalBanner(content,content.promotion,now);
 if(promo && promo.id===id)return promo;
 return rotationSchedule(content,now).banners.find(b=>b.id===id)??null;
}
export function characterDrawChance(banner,id){
 const pool=drawPool(banner);
 if(!pool.includes(id))return 0;
 if(!banner.featured)return 1/pool.length;
 const index=banner.featured.indexOf(id);return index===0?.25:index>0?.125:.5/(banner.characterPool.length-3);
}
// One independent uniform roll conditional on a character: 25 / 12.5 / 12.5 / 50.
export function drawBannerCharacter(banner,value){
 if(!Number.isFinite(value)||value<0||value>=1)throw Error('Nguồn ngẫu nhiên không hợp lệ.');
 if(!banner.featured){const pool=drawPool(banner);return pool[Math.floor(value*pool.length)];}
 if(value<.25)return banner.featured[0];if(value<.375)return banner.featured[1];if(value<.5)return banner.featured[2];
 const off= banner.characterPool.filter(id=>!banner.featured.includes(id));return off[Math.floor((value-.5)*2*off.length)];
}
export function rateUpSnapshot(banner){return banner.featured?{id:banner.id,groupId:banner.groupId,featured:[...banner.featured],...(banner.promotional?{promotional:true}:{}),...(banner.startDate?{startDate:banner.startDate,endDate:banner.endDate}:{}),version:banner.scheduleVersion}:null;}
export function validateRateUpSnapshot(value,banner){
 if(!value||!Number.isInteger(value.version)||value.version<1||!rateUpGroups({banners:{standard:banner}}).some(g=>g.id===value.groupId)||!Array.isArray(value.featured)||value.featured.length!==3||new Set(value.featured).size!==3||value.featured.some(id=>!banner.characterPool.includes(id)))return false;
 if(value.promotional===true){
  const id='promo_'+value.groupId;
  if(value.id===id)return value.startDate===undefined && value.endDate===undefined;
  if(value.id!==id+'_'+value.startDate || !Number.isFinite(atDay(value.startDate)))return false;
  const period=promotionPeriod(new Date(atDay(value.startDate)));
  return period.startDate===value.startDate && period.endDate===value.endDate;
 }
 if(!/^rateup_\d{4}-\d{2}-\d{2}_[01]$/.test(value.id)||value.id.slice(7,17)!==value.startDate)return false;
 const start=atDay(value.startDate),end=atDay(value.endDate);return Number.isFinite(start)&&Number.isFinite(end)&&dayText(start)===value.startDate&&dayText(end)===value.endDate&&[DAY,3*DAY].includes(end-start);
}
export function validateRateUpContent(content){
 const b=content.banners?.standard,cfg=b?.rateUpRotation;if(!cfg)return [];
 const starters=content.economy?.default?.starterCharacters??[];
 const eligible=id=>b.characterPool.includes(id)&&!starters.includes(id);
 const errors=[],fail=message=>errors.push('rate-up: '+message);
 if(cfg.version!==1||cfg.queueLimit!==15||typeof cfg.seed!=='string'||!cfg.seed||!Number.isFinite(atDay(cfg.epoch))||new Date(atDay(cfg.epoch)).getUTCDay()!==1)fail('invalid calendar');
 if(!Array.isArray(cfg.roster)||new Set(cfg.roster).size!==cfg.roster.length||cfg.roster.length<24||cfg.roster.some(id=>!eligible(id)))fail('invalid pinned roster');
 if(cfg.rosterAdditions!==undefined&&(!Array.isArray(cfg.rosterAdditions)||new Set(cfg.rosterAdditions.map(a=>a.id)).size!==cfg.rosterAdditions.length||cfg.rosterAdditions.some(a=>cfg.roster.includes(a.id)||!eligible(a.id)||!Number.isFinite(atDay(a.from))||dayText(atDay(a.from))!==a.from)))fail('invalid roster additions');
 if(!Array.isArray(cfg.groups)||!cfg.groups.length||new Set(cfg.groups.map(g=>g.id)).size!==cfg.groups.length)fail('invalid groups');
 for(const g of cfg.groups??[]){if(!/^[a-z_]+$/.test(g.id)||!g.name||!g.title||!g.description||!/^\/art\/(rateup-[a-z]+|luna-moonfield)\.svg$/.test(g.art)||!/^#[a-fA-F0-9]{6}$/.test(g.accent)||[g.tag,g.affiliations,g.moonlight].filter(Boolean).length!==1 || (g.from && !Number.isFinite(atDay(g.from)))||(cfg.roster?.filter(id=>inRateUpGroup(content.characters[id],g)).length??0)<3)fail('invalid group '+g.id);}
 if(content.promotion && !promotionalBanner(content))fail('invalid promotional banner');
 return errors;
}

export function rateUpPeriod(id){
 if(typeof id!=='string'||!/^rateup_\d{4}-\d{2}-\d{2}_[01]$/.test(id))return null;
 const day=id.slice(7,17),start=atDay(day);if(!Number.isFinite(start)||dayText(start)!==day)return null;
 const weekday=new Date(start).getUTCDay(),slot=Number(id.at(-1));if(![0,1,4].includes(weekday)||(weekday!==0&&slot!==0))return null;
 return {startsAt:start-OFFSET,endsAt:start+(weekday===0?1:3)*DAY-OFFSET};
}
export function mergeRateUpPity(pity) {
 const next={...pity};
 let progress=next[CHARACTER_PITY_KEY];
 for(const [id,count] of Object.entries(pity)){
  if(id!=='rate_up'&&!rateUpPeriod(id)) continue;
  if(pity[CHARACTER_PITY_KEY]===undefined) progress=Math.max(progress??0,count);
  delete next[id];
 }
 if(progress!==undefined) next[CHARACTER_PITY_KEY]=progress;
 return next;
}
