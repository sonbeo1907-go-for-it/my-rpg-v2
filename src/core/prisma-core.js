import {dungeonDay} from './dungeon-rules.js';

const DAY_MS = 86400000;
const whole = value => Number.isSafeInteger(value) && value >= 0;
const positive = value => whole(value) && value > 0;
const validDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
const dayDistance = (start,end) => (Date.parse(end)-Date.parse(start))/DAY_MS;
export const validCoreOrderId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(id);

export const CORE_EXCHANGE_CURRENCIES = ['crimsonPrisma','recruitmentShards','originalPrisma'];
export const emptyCoreCommerce = () => ({orderIds:[],pass:null});

export function normalizeCoreCommerce(value = emptyCoreCommerce()) {
  if (!value || !Array.isArray(value.orderIds) || !value.orderIds.every(validCoreOrderId) ||
      new Set(value.orderIds).size !== value.orderIds.length) throw Error('Lịch sử Prisma Core không hợp lệ.');
  const pass = value.pass;
  if (pass !== null) {
    if (!pass || !value.orderIds.includes(pass.orderId) || !validDay(pass.startDay) ||
        !validDay(pass.lastClaimDay) || !positive(pass.days) || pass.days>365 ||
        !positive(pass.dailyCores) || !positive(pass.claimedDays)) throw Error('Thẻ tháng Prisma Core không hợp lệ.');
    const elapsed = dayDistance(pass.startDay,pass.lastClaimDay);
    if (elapsed<0 || elapsed>=pass.days || pass.claimedDays>elapsed+1) throw Error('Ngày nhận thẻ tháng không hợp lệ.');
  }
  return {orderIds:[...value.orderIds],pass:pass ? {
    orderId:pass.orderId,startDay:pass.startDay,days:pass.days,dailyCores:pass.dailyCores,
    lastClaimDay:pass.lastClaimDay,claimedDays:pass.claimedDays,
  } : null};
}

export function validatePrismaCoreShop(shop) {
  const validOffer = offer => offer && validCoreOrderId(offer.id) && positive(offer.priceVnd);
  const pass=shop?.pass;
  if (!Array.isArray(shop?.packs) || !shop.packs.length || !validOffer(pass) ||
      !positive(pass.days) || pass.days>365 || !positive(pass.dailyCores) ||
      new Set([pass.id,...shop.packs.map(pack=>pack?.id)]).size!==shop.packs.length+1 ||
      !shop.packs.every(pack=>validOffer(pack)&&positive(pack.cores)&&whole(pack.bonus)&&whole(pack.cores+pack.bonus)) ||
      !shop.exchange || Object.keys(shop.exchange).length!==CORE_EXCHANGE_CURRENCIES.length ||
      !CORE_EXCHANGE_CURRENCIES.every(id=>positive(shop.exchange[id]?.cores)&&positive(shop.exchange[id]?.amount))) {
    return ['economy: invalid Prisma Core shop'];
  }
  return [];
}

export function addPrismaCores(balance, amount) {
  if (!whole(balance) || !whole(amount) || !whole(balance+amount)) throw Error('Số dư Prisma Core vượt giới hạn.');
  return balance+amount;
}

export function corePassView(campaign,now=new Date()) {
  const pass=campaign.coreCommerce?.pass;
  if (!pass) return null;
  const today=dungeonDay(now);
  const elapsed=dayDistance(pass.startDay,today);
  const active=elapsed>=0 && elapsed<pass.days;
  const canClaim=active && today>pass.lastClaimDay;
  return {...pass,active,canClaim,today,remainingDays:active?pass.days-elapsed:0};
}

export function claimCorePassDay(next,now=new Date()) {
  const view=corePassView(next,now);
  if (!view?.canClaim) return;
  next.prismaCore=addPrismaCores(next.prismaCore??0,view.dailyCores);
  next.coreCommerce.pass.lastClaimDay=view.today;
  next.coreCommerce.pass.claimedDays+=1;
}

export function prismaCoreExchangeQuote(campaign,content,currency,quantity) {
  const exchange=content.economy.default.prismaCoreShop.exchange;
  const rate=Object.hasOwn(exchange,currency)?exchange[currency]:null;
  if (!rate || !positive(quantity) || !positive(quantity*rate.cores) || !positive(quantity*rate.amount)) {
    throw Error('Số lượng đổi Prisma Core không hợp lệ.');
  }
  const cost=quantity*rate.cores;
  const amount=quantity*rate.amount;
  const before=campaign[currency]??0;
  const balance=campaign.prismaCore??0;
  return {cost,amount,canExchange:whole(balance)&&balance>=cost&&whole(before)&&whole(before+amount)};
}

export function exchangePrismaCore(campaign,content,currency,quantity) {
  const quote=prismaCoreExchangeQuote(campaign,content,currency,quantity);
  if (!quote.canExchange) throw Error('Không đủ Prisma Core hoặc số dư vượt giới hạn.');
  const next=structuredClone(campaign);
  next.prismaCore-=quote.cost;
  next[currency]=(next[currency]??0)+quote.amount;
  return next;
}

