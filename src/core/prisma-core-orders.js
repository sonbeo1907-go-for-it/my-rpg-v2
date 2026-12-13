import {dungeonDay} from './dungeon-rules.js';
import {addPrismaCores,normalizeCoreCommerce,validCoreOrderId} from './prisma-core.js';

function coreOffer(content, offerId) {
  const { packs, pass } = content.economy.default.prismaCoreShop;
  return offerId === pass.id ? pass : packs.find(pack => pack.id === offerId);
}

// Call after verifying the payment and its profile.
export function settleVerifiedCoreOrder(campaign, content, receipt, now = new Date()) {
  if (!validCoreOrderId(receipt?.id)) throw Error('Mã giao dịch Prisma Core không hợp lệ.');
  const offer = coreOffer(content, receipt.offerId);
  if (!offer || receipt.priceVnd !== offer.priceVnd) throw Error('Gói hoặc số tiền thanh toán không hợp lệ.');
  return settleCoreOffer(campaign, content, offer, receipt.id, now);
}

// The desktop runtime authorizes the active save before granting a local test order.
export function settleDeveloperCoreOrder(campaign, content, offerId, now = new Date()) {
  const offer = coreOffer(content, offerId);
  if (!offer) throw Error('Gói Prisma Core không hợp lệ.');
  return settleCoreOffer(campaign, content, offer, 'dev_' + crypto.randomUUID(), now);
}

function settleCoreOffer(campaign, content, offer, id, now) {
  const commerce=normalizeCoreCommerce(campaign.coreCommerce);
  if (commerce.orderIds.includes(id)) return campaign;
  const pass = content.economy.default.prismaCoreShop.pass;
  const monthly = offer.id === pass.id;
  const next={...structuredClone(campaign),coreCommerce:commerce};
  commerce.orderIds.push(id);
  if (!monthly) {
    next.prismaCore=addPrismaCores(campaign.prismaCore??0,offer.cores+offer.bonus);
    return next;
  }
  const today=dungeonDay(now);
  const previous=commerce.pass;
  if (previous && (Date.parse(today)-Date.parse(previous.startDay))/86400000<previous.days) {
    throw Error('Thẻ tháng hiện tại vẫn còn hiệu lực.');
  }
  commerce.pass={orderId:id,startDay:today,days:pass.days,dailyCores:pass.dailyCores,lastClaimDay:today,claimedDays:1};
  next.prismaCore=addPrismaCores(campaign.prismaCore??0,pass.dailyCores);
  return next;
}

