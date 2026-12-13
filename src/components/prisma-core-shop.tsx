"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CORE_EXCHANGE_CURRENCIES, corePassView, exchangePrismaCore, prismaCoreExchangeQuote } from "../core/prisma-core.js";
import { useGame } from "../runtime/game-context";
import { PrismaCrystal } from "./prisma-crystal";
import { CurrencyAmount, Modal, ResourceIcon, fmt } from "./ui";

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
  const [currency, setCurrency] = useState<Currency>("crimsonPrisma");
  const [units, setUnits] = useState("1");
  const [confirm, setConfirm] = useState<{ currency: Currency; quantity: number } | null>(null);
  const quantity = Number(units);
  const rate = exchange[currency];
  const valid = Number.isSafeInteger(quantity) && quantity > 0 &&
    Number.isSafeInteger(quantity * rate.cores) && Number.isSafeInteger(quantity * rate.amount);
  const quote = valid ? prismaCoreExchangeQuote(campaign, content, currency, quantity) : null;
  const confirmation = confirm && prismaCoreExchangeQuote(campaign, content, confirm.currency, confirm.quantity);

  async function redeem() {
    if (!confirm) return;
    const saved = await transact(
      current => exchangePrismaCore(current, content, confirm.currency, confirm.quantity),
      "Đã đổi Prisma Core.",
    );
    if (saved) setConfirm(null);
  }

  return (
    <>
      <section id="core-exchange" className="core-exchange" aria-labelledby="core-exchange-title">
        <div className="core-exchange-heading">
          <h2 id="core-exchange-title">Quầy đổi Prisma Core</h2>
          <div className="core-exchange-wallet">
            <CurrencyAmount kind="core" amount={campaign.prismaCore} />
            <Link href="/shop?tab=core">Xem gói Core →</Link>
          </div>
        </div>
        <form onSubmit={event => { event.preventDefault(); if (quote?.canExchange) setConfirm({currency, quantity}); }}>
          <fieldset className="core-exchange-choices">
            <legend>Nhận tài nguyên</legend>
            <div className="core-exchange-items">
              {(CORE_EXCHANGE_CURRENCIES as Currency[]).map(id => (
                <label className="core-exchange-item" key={id}>
                  <input
                    type="radio"
                    name="core-currency"
                    value={id}
                    checked={currency===id}
                    onChange={() => setCurrency(id)}
                    aria-label={currencies[id].name}
                  />
                  <span className="core-exchange-icon"><ResourceIcon kind={currencies[id].kind} /></span>
                  <strong>{currencies[id].name}</strong>
                  <span className="core-exchange-rate">{exchange[id].cores} Core → {exchange[id].amount}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="core-exchange-order">
            <label className="core-exchange-quantity">
              Số lượt đổi
              <input type="number" min="1" step="1" inputMode="numeric" value={units} onChange={event => setUnits(event.target.value)} />
            </label>
            <div className="core-exchange-total">
              <span>Nhận</span>
              {quote && <CurrencyAmount kind={currencies[currency].kind} amount={quote.amount} />}
            </div>
            <button className="gold" type="submit" disabled={busy || !quote?.canExchange}>Đổi Prisma Core</button>
          </div>
          {quote && quote.cost > campaign.prismaCore && <p className="core-exchange-warning">Còn thiếu {fmt(quote.cost - campaign.prismaCore)} Prisma Core.</p>}
        </form>
        <Link className="core-exchange-banner-link" href="/recruitment?banner=characters">Xem banner nhân vật →</Link>
      </section>

      {confirm && confirmation && (
        <Modal title="Xác nhận đổi Prisma Core" onClose={() => setConfirm(null)} footer={
          <>
            <button onClick={() => setConfirm(null)}>Hủy</button>
            <button className="gold" disabled={busy || !confirmation.canExchange} onClick={redeem}>Xác nhận đổi</button>
          </>
        }>
          <p>Dùng <CurrencyAmount kind="core" amount={confirmation.cost} /> để nhận <CurrencyAmount kind={currencies[confirm.currency].kind} amount={confirmation.amount} />.</p>
        </Modal>
      )}
    </>
  );
}

