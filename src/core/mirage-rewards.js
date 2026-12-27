import { chronicleWeek } from './chronicle-rules.js';

// Permanent seals are distinct from the shards spent inside a run.
export const MIRAGE_SEALS = {
  mirage1: 'Ấn Gương Đồng',
  mirage2: 'Ấn Gương Bạc',
  mirage3: 'Ấn Gương Vàng',
};
export const MIRAGE_DIFFICULTIES = [
  {level:20, dust:30, name:'Dễ',           reward:{mirage1:5}},
  {level:30, dust:40, name:'Bình Thường',  reward:{mirage1:8}},
  {level:40, dust:50, name:'Khó',          reward:{mirage1:12}},
  {level:50, dust:60, name:'Hiểm Ác',      reward:{mirage1:14,mirage2:4}},
  {level:60, dust:75, name:'Ác Mộng',      reward:{mirage1:18,mirage2:8}},
  {level:75, dust:90, name:'Địa Ngục',     reward:{mirage2:12,mirage3:4}},
  {level:90, dust:100, name:'Tuyệt Cảnh',   reward:{mirage2:16,mirage3:8}},
];
export function mirageDifficulty(level) {
  const difficulty=MIRAGE_DIFFICULTIES.find(d=>d.level===level);
  if(!difficulty) throw Error('Độ khó Hầm Ngục Ảo Ảnh không hợp lệ.');
  return difficulty;
}

export const MIRAGE_TRADES = [
  {source:'mirage1', cost:1, target:'coins', amount:500, kind:'coin', name:'Coin'},
  {source:'mirage1', cost:1, target:'prismaFragments', amount:25, kind:'fragments', name:'Vụn Prisma'},
  {source:'mirage2', cost:2, target:'recruitmentShards', amount:1, kind:'pure', name:'Pure Prisma'},
  {source:'mirage2', cost:4, target:'limitBreakStones', amount:1, kind:'breakthrough', name:'Tinh Thạch Phá Giới'},
  {source:'mirage3', cost:2, target:'crimsonPrisma', amount:1, kind:'crimson', name:'Crimson Prisma'},
  {source:'mirage3', cost:8, target:'originalPrisma', amount:1, kind:'original', name:'Original Prisma'},
];

function balance(n) {
  if(!Number.isSafeInteger(n)||n<0) throw Error('Số dư Ấn Gương hoặc vật phẩm không hợp lệ.');
  return n;
}
export function sealWallet(input={mirage1:0,mirage2:0,mirage3:0}) {
  return Object.fromEntries(Object.keys(MIRAGE_SEALS).map(key=>[key,balance(input?.[key])]));
}

export const WEEKLY_MIRAGE_TICKETS=5;

// Reuse the chronicle calendar. A saved future week cannot be reset by moving the clock back.
export function normalizeMirageWeek(input) {
  if(input===undefined || input===null) return null;
  const {week,spent}=input;
  if(typeof week!=='string'||!/^\d{4}-\d\d-\d\d$/.test(week)
    ||chronicleWeek(new Date(week+'T00:00:00Z'))!==week
    ||!Number.isSafeInteger(spent)||spent<0||spent>WEEKLY_MIRAGE_TICKETS)
    throw Error('Dữ liệu thưởng tuần Hầm Ngục Ảo Ảnh không hợp lệ.');
  return {week,spent};
}
export function mirageWeek(state,now=new Date()) {
  const week=chronicleWeek(now);
  const current=!state.weekly||week>state.weekly.week ? {week,spent:0} : state.weekly;
  return {...current,remaining:WEEKLY_MIRAGE_TICKETS-current.spent};
}
export function grantMirageSeals(state,level,now) {
  const weekly=mirageWeek(state,now);
  if(!weekly.remaining) return;
  const wallet=sealWallet(state.wallet);
  for(const [key,n] of Object.entries(mirageDifficulty(level).reward)) wallet[key]=balance(wallet[key]+n);
  state.dust=balance((state.dust??0)+mirageDifficulty(level).dust);
  state.wallet=wallet;
  state.weekly={week:weekly.week,spent:weekly.spent+1};
}
export function exchangeMirage(campaign,target,quantity) {
  const trade=MIRAGE_TRADES.find(t=>t.target===target);
  if(!trade||!Number.isSafeInteger(quantity)||quantity<1) throw Error('Lượt đổi Ấn Gương không hợp lệ.');
  const wallet=sealWallet(campaign.mirage.wallet);
  const cost=balance(trade.cost*quantity);
  if(wallet[trade.source]<cost) throw Error('Không đủ '+MIRAGE_SEALS[trade.source]+'.');
  wallet[trade.source]-=cost;
  return {...campaign,mirage:{...campaign.mirage,wallet},[target]:balance(balance(campaign[target])+trade.amount*quantity)};
}
