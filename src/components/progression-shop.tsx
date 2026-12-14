"use client";

import { useGame } from "../runtime/game-context";
import { buyProgressionItem, progressionShopItems } from "../core/progression-items.js";
import { CurrencyAmount, ResourceIcon, fmt } from "./ui";
import { ShopExchange } from "./shop-exchange";

function SupplyOffer({ item }: { item: any }) {
  const { campaign, content, transact, busy } = useGame();
  const owned = campaign[item.field] ?? 0;
  return (
    <article className={"panel shop-supply-card currency-"+item.kind} data-shop-item={item.id}>
      <span className="supply-icon"><ResourceIcon kind={item.kind} /></span>
      <div>
        <h2>{item.name}</h2>
        <p>{item.xp ? fmt(item.xp)+" EXP cho một nhân vật." : "Mở giới hạn cấp độ tại các mốc Đột Phá."}</p>
        <div className="exchange-rate">
          <CurrencyAmount kind="coin" amount={item.coinCost} />
          <span>→</span>
          <CurrencyAmount kind={item.kind} amount={1} />
        </div>
        <p className="muted">Trong túi {fmt(owned)}</p>
        <ShopExchange label={item.xp ? "Mua sách" : "Đổi Tinh Thạch"} title={"Xác nhận · "+item.name}
          sourceKind="coin" sourceBalance={campaign.coins} unitCost={item.coinCost}
          targetKind={item.kind} targetBalance={owned} busy={busy} confirmLabel="Xác nhận"
          onExchange={quantity => transact(current => buyProgressionItem(current, content, item.id, quantity), "Đã mua "+item.name+".")} />
      </div>
    </article>
  );
}

export function ProgressionShop({ books = false }: { books?: boolean }) {
  const { content } = useGame();
  return (
    <section className={books ? "shop-supplies" : "stone-exchange"}
      aria-label={books ? "Nhật kí hành trình" : "Đổi Tinh Thạch Phá Giới"}>
      {progressionShopItems(content).filter((item: any) => Boolean(item.xp) === books)
        .map((item: any) => <SupplyOffer key={item.id} item={item} />)}
    </section>
  );
}
