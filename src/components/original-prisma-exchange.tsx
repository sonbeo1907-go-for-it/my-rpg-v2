"use client";

import { useGame } from "../runtime/game-context";
import { originalExchangeState, exchangePureForOriginal, PURE_PER_ORIGINAL, ORIGINAL_DAILY_LIMIT } from "../core/shop-daily.js";
import { CurrencyAmount, ResourceIcon, fmt } from "./ui";
import { ShopExchange } from "./shop-exchange";

export function OriginalPrismaExchange() {
  const { campaign, transact, busy, dailyNow } = useGame();
  const state = originalExchangeState(campaign, new Date(dailyNow));
  return (
    <section className="panel original-exchange" data-original-exchange>
      <span className="eyebrow">TINH LUYỆN ÁNH SÁNG</span>
      <h2><ResourceIcon kind="original" /> Đổi Original Prisma</h2>
      <p>Nguyên liệu chế tạo Trấn Phái và nâng Thông Thạo kỹ năng.</p>
      <div className="exchange-rate">
        <CurrencyAmount kind="pure" amount={PURE_PER_ORIGINAL} /><span>→</span>
        <CurrencyAmount kind="original" amount={1} />
      </div>
      <p className="original-exchange-quota">Đã đổi {state.originalExchanges}/{ORIGINAL_DAILY_LIMIT} hôm nay · Còn {state.remaining} lượt</p>
      <p className="muted">Hạn mức làm mới lúc 00:00 giờ Việt Nam.</p>
      <div className="original-exchange-wallet">
        <CurrencyAmount kind="pure" amount={campaign.recruitmentShards} />
        <CurrencyAmount kind="original" amount={campaign.originalPrisma ?? 0} />
      </div>
      {state.remaining===0 ? <p className="warning">Đã hết lượt đổi hôm nay.</p>
        : campaign.recruitmentShards<PURE_PER_ORIGINAL && <p className="warning">Cần thêm {fmt(PURE_PER_ORIGINAL-campaign.recruitmentShards)} Pure Prisma.</p>}
      <ShopExchange label="Đổi Original Prisma" title="Xác nhận đổi Original Prisma"
        sourceKind="pure" sourceBalance={campaign.recruitmentShards} unitCost={PURE_PER_ORIGINAL}
        targetKind="original" targetBalance={campaign.originalPrisma ?? 0} limit={state.remaining} busy={busy}
        onExchange={quantity => transact(
          current => exchangePureForOriginal(current, new Date(), quantity),
          "Đã đổi Original Prisma.",
        )} />
    </section>
  );
}
