"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CORE_EXCHANGE_CURRENCIES, corePassView, exchangePrismaCore } from "../core/prisma-core.js";
import { useGame } from "../runtime/game-context";
import { PrismaCrystal } from "./prisma-crystal";
import { ShopExchange } from "./shop-exchange";
import { CurrencyAmount, ResourceIcon, fmt } from "./ui";

const currencies = {
  crimsonPrisma: { kind: "crimson", name: "Crimson Prisma" },
  recruitmentShards: { kind: "pure", name: "Pure Prisma" },
  originalPrisma: { kind: "original", name: "Original Prisma" },
} as const;
type Currency = keyof typeof currencies;
type Pack = { id: string; cores: number; bonus: number; priceVnd: number };

function PackDisplay({ pack, purchase }: { pack: Pack; purchase?: React.ReactNode }) {
  const displayCount = pack.cores === 1 ? 1 : pack.cores <= 5 ? 3 : 5;
  return (
    <li className="core-pack" data-gems={displayCount}>
      <div className="core-pack-display" aria-hidden="true">
        <div className="core-pack-tray">
          {Array.from({ length: displayCount }, (_, index) => (
            <div className="core-pack-stone" key={index}>
              <PrismaCrystal className="core-product-crystal" isolated />
            </div>
          ))}
        </div>
      </div>
      <div className="core-pack-label">
        <h3>{pack.cores} Prisma Core</h3>
        <strong className="core-pack-price">{fmt(pack.priceVnd)} ₫</strong>
        {pack.bonus > 0 && <span className="core-pack-bonus">Tặng {pack.bonus} Core</span>}
        {purchase}
      </div>
    </li>
  );
}

export function PrismaCoreShop() {
  const { content, campaign, busy, dailyNow, desktop, activeProfile,
    checkDeveloperAccess, buyDeveloperCoreOffer } = useGame();
  const profileId = activeProfile?.id;
  const saveId = campaign.save_id;
  const [authorizedSave, setAuthorizedSave] = useState<string | null>(null);
  const profileKey = profileId == null ? null : profileId + ":" + saveId;
  const developer = Boolean(desktop && profileKey && authorizedSave === profileKey);
  useEffect(() => {
    if (!desktop || !profileKey) return;
    let active = true;
    void checkDeveloperAccess(profileId, saveId).then(allowed => {
      if (active) setAuthorizedSave(allowed ? profileKey : null);
    });
    return () => { active = false; };
  }, [desktop, profileId, profileKey, saveId, checkDeveloperAccess]);
  const { packs, pass } = content.economy.default.prismaCoreShop;
  const monthly = corePassView(campaign, new Date(dailyNow));
  return (
    <section className="core-offers" aria-labelledby="core-offers-title">
      <header className="core-offers-heading">
        <div>
          <h2 id="core-offers-title">Mua Prisma Core</h2>
          <p>{developer ? "Chế độ nhà phát triển · Mua thử miễn phí" : "Chưa mở thanh toán"}</p>
        </div>
        <div className="core-wallet">
          <span>Số dư</span>
          <CurrencyAmount kind="core" amount={campaign.prismaCore} />
          <Link href="/shop#core-exchange">Đổi Core →</Link>
        </div>
      </header>
      <article className="core-pass">
        <div className="core-pass-art" aria-hidden="true">
          <div className="core-pass-stamp"><ResourceIcon kind="core" /></div>
        </div>
        <div className="core-pass-copy">
          <h3>Thẻ tháng Prisma Core</h3>
          <p>{pass.dailyCores} Prisma Core mỗi ngày đăng nhập trong {pass.days} ngày.</p>
          {monthly?.active && (
            <div className="core-pass-progress">
              <progress aria-label="Tiến độ nhận thưởng Thẻ tháng" value={monthly.claimedDays} max={monthly.days}/>
              <small>Đã nhận {monthly.claimedDays}/{monthly.days} ngày · Còn {monthly.remainingDays} ngày</small>
            </div>
          )}
          {developer && <button type="button" disabled={busy || monthly?.active} onClick={() => void buyDeveloperCoreOffer(pass.id, profileId, saveId)}>
            Nhận thử thẻ tháng
          </button>}
        </div>
        <strong className="core-pass-price">{fmt(pass.priceVnd)} ₫</strong>
      </article>
      <ul className="core-shelf" aria-label="Gói Prisma Core">
        {packs.map((pack: Pack) => <PackDisplay key={pack.id} pack={pack} purchase={developer && (
          <button type="button" disabled={busy} onClick={() => void buyDeveloperCoreOffer(pack.id, profileId, saveId)}>
            Nhận thử {pack.cores + pack.bonus} Core
          </button>
        )} />)}
      </ul>
    </section>
  );
}

export function PrismaCoreExchange() {
  const { content, campaign, busy, transact } = useGame();
  const { exchange } = content.economy.default.prismaCoreShop;
  return (
    <section id="core-exchange" className="core-exchange" aria-labelledby="core-exchange-title">
      <div className="core-exchange-heading">
        <h2 id="core-exchange-title">Quầy đổi Prisma Core</h2>
        <div className="core-exchange-wallet">
          <CurrencyAmount kind="core" amount={campaign.prismaCore} />
          <Link href="/shop?tab=core">Xem gói Core →</Link>
        </div>
      </div>
      <div className="core-exchange-items">
        {(CORE_EXCHANGE_CURRENCIES as Currency[]).map(currency => {
          const { kind, name } = currencies[currency];
          const rate = exchange[currency];
          return (
            <article key={currency} className="core-exchange-item" data-exchange-kind={kind}>
              <h3>{name}</h3>
              <div className="exchange-rate">
                <CurrencyAmount kind="core" amount={rate.cores} /><span>→</span>
                <CurrencyAmount kind={kind} amount={rate.amount} label={false} />
              </div>
              <ShopExchange label="Đổi" accessibleLabel={"Đổi "+name} title={"Xác nhận đổi "+name}
                sourceKind="core" sourceBalance={campaign.prismaCore} unitCost={rate.cores}
                targetKind={kind} targetBalance={campaign[currency]} unitReward={rate.amount} busy={busy}
                onExchange={quantity => transact(
                  current => exchangePrismaCore(current, content, currency, quantity),
                  "Đã đổi Prisma Core.",
                )} />
            </article>
          );
        })}
      </div>
      <Link className="core-exchange-banner-link" href="/recruitment?banner=characters">Xem banner nhân vật →</Link>
    </section>
  );
}
