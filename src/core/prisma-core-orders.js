import {dungeonDay} from './dungeon-rules.js';
import {addPrismaCores,normalizeCoreCommerce,validCoreOrderId} from './prisma-core.js';

// Call from the settlement side after verifying the payment and its profile.
// The local game uses this in tests while checkout is unavailable.
export function settleVerifiedCoreOrder(campaign,content,receipt,now=new Date()) {
  if (!validCoreOrderId(receipt?.id)) throw Error('Mã giao dịch Prisma Core không hợp lệ.');
  const commerce=normalizeCoreCommerce(campaign.coreCommerce);
  if (commerce.orderIds.includes(receipt.id)) return campaign;
  const {packs,pass}=content.economy.default.prismaCoreShop;
  const monthly=receipt.offerId===pass.id;
  const offer=monthly?pass:packs.find(pack=>pack.id===receipt.offerId);
  if (!offer || receipt.priceVnd!==offer.priceVnd) throw Error('Gói hoặc số tiền thanh toán không hợp lệ.');
  const next={...structuredClone(campaign),coreCommerce:commerce};
  commerce.orderIds.push(receipt.id);
  if (!monthly) {
    next.prismaCore=addPrismaCores(campaign.prismaCore??0,offer.cores+offer.bonus);
    return next;
  }
  const today=dungeonDay(now);
  const previous=commerce.pass;
  if (previous && (Date.parse(today)-Date.parse(previous.startDay))/86400000<previous.days) {
    throw Error('Thẻ tháng hiện tại vẫn còn hiệu lực.');
  }
  commerce.pass={orderId:receipt.id,startDay:today,days:pass.days,dailyCores:pass.dailyCores,lastClaimDay:today,claimedDays:1};
  next.prismaCore=addPrismaCores(campaign.prismaCore??0,pass.dailyCores);
  return next;
}

