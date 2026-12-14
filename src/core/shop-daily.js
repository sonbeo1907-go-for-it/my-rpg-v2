import {dungeonDay,nextDungeonReset} from './dungeon-rules.js';
export const PURE_PER_ORIGINAL=10;
export const ORIGINAL_DAILY_LIMIT=3;
export const emptyShopDaily=()=>({day:null,originalExchanges:0});
export function normalizeShopDaily(input) {
 if(input===undefined)return emptyShopDaily();
 const fail=()=>{throw new Error('Dữ liệu đổi Prisma hằng ngày không hợp lệ.');};
 if(!input||typeof input!=='object'||Array.isArray(input))fail();
 const {day,originalExchanges:count}=input;
 if(day!==null&&(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day+'T00:00:00Z'))||new Date(day+'T00:00:00Z').toISOString().slice(0,10)!==day))fail();
 if(!Number.isSafeInteger(count)||count<0||count>ORIGINAL_DAILY_LIMIT||(day===null&&count!==0))fail();
 return {day,originalExchanges:count};
}
export function originalExchangeState(campaign,now=new Date()) {
 const old=normalizeShopDaily(campaign.shopDaily),today=dungeonDay(now);
 const state=!old.day||today>old.day?{day:today,originalExchanges:0}:old;
 return {...state,remaining:ORIGINAL_DAILY_LIMIT-state.originalExchanges,nextReset:nextDungeonReset(now).toISOString()};
}
// Pure transaction: caller must persist before publishing counters or currency.
export function exchangePureForOriginal(campaign, now = new Date(), quantity = 1) {
 const state = originalExchangeState(campaign, now);
 if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error('Số lượng đổi không hợp lệ.');
 if (!state.remaining) throw new Error('Đã hết '+ORIGINAL_DAILY_LIMIT+' lượt đổi Original Prisma hôm nay.');
 if (quantity > state.remaining) throw new Error('Số lượng vượt hạn mức đổi Original Prisma hôm nay.');
 const cost = PURE_PER_ORIGINAL * quantity;
 if (!Number.isSafeInteger(campaign.recruitmentShards) || campaign.recruitmentShards < cost) {
  throw new Error('Cần '+cost+' Pure Prisma để chuyển đổi.');
 }
 const balance = campaign.originalPrisma ?? 0;
 if (!Number.isSafeInteger(balance) || balance < 0 || !Number.isSafeInteger(balance + quantity)) {
  throw new Error('Số dư Original Prisma không hợp lệ.');
 }
 const next = structuredClone(campaign);
 next.recruitmentShards -= cost;
 next.originalPrisma = balance + quantity;
 next.shopDaily = { day: state.day, originalExchanges: state.originalExchanges + quantity };
 return next;
}
