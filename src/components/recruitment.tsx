"use client";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useGame } from "../runtime/game-context";
import {
  pullGacha,
  convertCoinsToPrisma,
  economyRules,
  summonCurrency,
} from "../core/economy.js";
import {characterDrawChance,rateUpPityKey} from "../core/rate-up.js";
import {useRecruitmentSchedule,FactionArtwork,bannerWindow,bannerStyle} from "./rate-up-banner";
import { exchangePrismaCore } from "../core/prisma-core.js";
import { gearSlotCapacity } from "../core/gear-slots.js";
import { GEAR_NAMES } from "../core/catalog.js";
import {
  bannerRates,
  highestSummonRarity,
} from "../core/summon-presentation.js";
import { rarityStyle } from "./summon-cards";
import { PrismaCrystal } from "./prisma-crystal";
import { Icon, PageHeader, Modal, CurrencyAmount, fmt } from "./ui";

const oddsFormat = new Intl.NumberFormat("vi-VN",{maximumFractionDigits:3});

function RecruitmentInfo({ banner }: { banner: any }) {
  const { content, campaign } = useGame();
  const rules = economyRules(content);
  const rates = bannerRates(banner);
  const pity = campaign.gacha.pity?.[rateUpPityKey(banner)] ?? 0;
  const threshold = banner.pity?.characterAt;
  const batch = campaign.gacha.lastSummon;
  return (
    <section className="panel recruitment-status">
      <div className="recruitment-status-heading">
        <div>
          <span className="eyebrow">NHỮNG DẤU ẤN TRÊN HÀNH TRÌNH</span>
          <h2>Nhật ký Chiêu Mộ</h2>
        </div>
        <Link className="button" href={banner.featured ? "/shop#core-exchange" : "/shop"}>
          <Icon name="shop" />
          Đến Tiệm
        </Link>
      </div>
      <div className="recruitment-status-grid">
        <div className="summon-wallets">
          <CurrencyAmount kind="prisma" amount={campaign.prisma} />
          <CurrencyAmount kind="crimson" amount={campaign.crimsonPrisma} />
        </div>
        <p>{fmt(campaign.gacha.totalPulls)} lượt đã quay</p><div className="recruitment-mileage"><strong>Vé Chiêu Mộ · {(campaign.gacha.rateUpMileage??0)%300}/300</strong><progress aria-label="Tiến độ nhận Vé Chiêu Mộ" max={300} value={(campaign.gacha.rateUpMileage??0)%300}/><CurrencyAmount kind="recruitment_ticket" amount={campaign.recruitmentTickets??0}/><small>Cứ 300 lượt ở các banner rate-up nhận 1 vé chọn đồng đội tại Tiệm. Tiến độ cộng dồn qua các đợt.</small></div>
        {threshold && (
          <div className="pity-panel">
            <div>
              <span>Bảo hiểm nhân vật chính thức</span>
              <strong>
                {pity}/{threshold}
              </strong>
            </div>
            <progress max={threshold} value={pity} />
            <p>Còn tối đa {threshold - pity} lượt để nhận một nhân vật chính thức.</p>
            <small>{banner.featured ? "Dùng chung giữa các banner rate-up." : "Chiêu Mộ Cơ Bản có bộ đếm riêng."} Đặt lại khi ra nhân vật chính thức, kể cả bản trùng.</small>
          </div>
        )}
        {batch && (
          <Link
            className="button recent-summon"
            href={`/recruitment/results?draw=${batch.id}`}
          >
            Kết quả gần nhất →
          </Link>
        )}
        <details>
          <summary>Tỷ lệ nhận thưởng</summary>
          {banner.featured ? (
            <>
              <p>{fmt(rates.filler * 100)}% nhân vật phổ thông · {fmt(rates.character * 100)}% nhân vật chính thức trước bảo hiểm.</p>
              <table className="rateup-odds">
                <caption>Tỷ lệ theo đợt đang chọn</caption>
                <thead><tr><th>Nhân vật</th><th>Trong nhóm chính thức</th><th>Mỗi lượt cơ bản</th></tr></thead>
                <tbody>
                  {banner.featured.map((id: string) => {
                    const chance = characterDrawChance(banner, id);
                    return <tr key={id}><td>{content.characters[id].name}</td><td>{fmt(chance * 100)}%</td><td>{oddsFormat.format(chance * rates.character * 100)}%</td></tr>;
                  })}
                  <tr><td>Nhân vật chính thức khác</td><td>50%</td><td>{oddsFormat.format(rates.character * 50)}%</td></tr>
                </tbody>
              </table>
              <p>Bản trùng cho {rules.fillerDuplicateShards} Pure Prisma nếu là nhân vật phổ thông, hoặc {rules.duplicateShards} nếu là nhân vật chính thức. Cả hai mở thêm ô trang bị, tối đa 6 ô.</p>
              {[{name:"Nhân vật chính thức", ids:banner.characterPool},{name:"Nhân vật phổ thông",ids:banner.fillerPool}].map(pool=>(
                <details key={pool.name}><summary>{pool.name} · {pool.ids.length}</summary><div className="banner-pool">
                  {pool.ids.map((id: string) => <span key={id}>{content.characters[id].name} · {campaign.unlockedCharacterIds.includes(id) ? gearSlotCapacity(campaign, content, id)+"/6 ô" : "Chưa sở hữu"}</span>)}
                </div></details>
              ))}
            </>
          ) : (
            <>
              <p>{oddsFormat.format(rates.character * 100)}% nhân vật chính thức · {oddsFormat.format(rates.filler * 100)}% nhân vật phổ thông trước bảo hiểm.</p>
              {banner.gearRates.map((rate: {typeId: string}) => (
                <p key={rate.typeId}>{(GEAR_NAMES as Record<string,string>)[rate.typeId]} · {oddsFormat.format(rates.byType[rate.typeId] * 100)}%</p>
              ))}
              <details><summary>Nhân vật chính thức · {banner.characterPool.length} nhân vật</summary><div className="banner-pool">
                {banner.characterPool.map((id: string) => <span key={id}>{content.characters[id].name}</span>)}
              </div></details>
              <details><summary>Nhân vật phổ thông · {banner.fillerPool.length}</summary><div className="banner-pool">
                {banner.fillerPool.map((id: string) => <span key={id}>{content.characters[id].name}</span>)}
              </div></details>
            </>
          )}
        </details>
      </div>
    </section>
  );
}

export function RecruitmentPage() {
  const { content, campaign, transact, busy, startSummonAudio } = useGame();
  const router = useRouter();
  const {banners,now}=useRecruitmentSchedule();
  const params=useSearchParams();
  const [bannerId, setBannerId] = useState("");
  const [awakening, setAwakening] = useState<any>(null);
  const [conversion, setConversion] = useState<{ count: 1 | 10; bannerId: string } | null>(null);
  const [conversionFailed, setConversionFailed] = useState(false);
  const inFlight = useRef(false);
  const skipped = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requested = params.get("banner");
  // Keep the special tab selected across a reset, but drop any quote for the old lineup.
  const matches = (b:any, id:string|null) => b.id===id || (b.promotional && id?.startsWith("promo_"));
  const banner = banners.find((b:any)=>matches(b,bannerId))
    ?? banners.find((b:any)=>requested==="characters" ? Boolean(b.featured) : matches(b,requested))
    ?? banners.at(-1);
  const currency = summonCurrency(banner);
  const crimson = currency === "crimsonPrisma";
  const costKind = crimson ? "crimson" : "prisma";
  const odds = bannerRates(banner);
  const rules = economyRules(content);
  const crimsonRate = rules.prismaCoreShop.exchange.crimsonPrisma;
  const funding = crimson
    ? { kind: "core" as const, balance: campaign.prismaCore, unitCost: crimsonRate.cores, unitAmount: crimsonRate.amount }
    : { kind: "coin" as const, balance: campaign.coins, unitCost: rules.prismaCoinCost, unitAmount: 1 };
  const summonPrice = (count: 1 | 10) => count === 10 ? rules.tenPullCost : rules.singlePullCost;
  const draft = conversion && conversion.bannerId === banner.id ? conversion : null;
  const remaining = draft ? Math.max(0, summonPrice(draft.count) - campaign[currency]) : 0;
  const batches = Math.ceil(remaining / funding.unitAmount);
  const fundingCost = batches * funding.unitCost;
  const fundingLeft = funding.balance - fundingCost;
  useEffect(() => { setConversion(null); }, [banner.id]);
  useEffect(() => {
    if (!awakening) return;
    timer.current = setTimeout(
      () => {
        if (!skipped.current)
          router.push(`/recruitment/reveal?draw=${awakening.id}&card=0`);
      },
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 300
        : 2600,
    );
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [awakening, router]);
  async function summon(count: 1 | 10, convertMissing = false) {
    if (inFlight.current || (convertMissing && draft?.count !== count)) return;
    const price = summonPrice(count);
    const missing = Math.max(0, price - campaign[currency]);
    if (missing && !convertMissing) {
      setConversionFailed(false);
      setConversion({ count, bannerId: banner.id });
      return;
    }
    inFlight.current = true;
    setConversionFailed(false);
    let outcome: any;
    const ok = await transact(current => {
      const needed = Math.max(0, price - current[currency]);
      if (needed > missing) throw new Error("Số lượng cần đổi đã thay đổi. Hãy xác nhận lại.");
      let funded = current;
      if (needed > 0) {
        funded = crimson
          ? exchangePrismaCore(current, content, "crimsonPrisma", Math.ceil(needed / funding.unitAmount))
          : convertCoinsToPrisma(current, content, needed);
      }
      outcome = pullGacha(funded, content, banner.id, count);
      return outcome.campaign;
    }, "");
    if (ok) {
      setConversion(null);
      skipped.current = false;
      startSummonAudio();
      setAwakening(outcome.campaign.gacha.lastSummon);
    } else {
      inFlight.current = false;
      if (convertMissing) setConversionFailed(true);
    }
  }
  function skip() {
    skipped.current = true;
    if (timer.current) clearTimeout(timer.current);
    router.push(`/recruitment/results?draw=${awakening.id}`);
  }
  const highest = awakening ? highestSummonRarity(awakening.results) : "low";
  return (
    <main
      className={`recruitment-page summon-hub ${awakening ? "is-awakening" : ""}`}
    >
      <PageHeader
        title="Tiếng gọi Prisma"
        subtitle="Chọn Chiêu Mộ Cơ Bản hoặc một đợt tăng cơ hội"
      />
      {awakening ? (
        <section
          className="stone-awakening"
          data-rarity={highest}
          style={rarityStyle(highest)}
          aria-label="Hoạt ảnh Chiêu Mộ"
        >
          <div className="centered-summon-background" />
          <div className="stone-aura" />
          <PrismaCrystal />
          <span className="awakening-orbit orbit-one" />
          <span className="awakening-orbit orbit-two" />
          <div className="awakening-copy">
            <span className="eyebrow">NHỮNG LỜI GỌI ĐÃ ĐƯỢC HỒI ĐÁP</span>
            <h2>Prisma đang thức giấc…</h2>
            <p>
              {awakening.results.length === 10
                ? "Mười sợi chỉ định mệnh đang tìm đến ngươi."
                : "Một cuộc gặp gỡ đang vượt qua màn đêm."}
            </p>
          </div>
          <button className="summon-skip" onClick={skip}>
            Bỏ qua → Kết quả
          </button>
          <span className="summon-saved-note">
            Kết quả đã được lưu · Có thể bỏ qua an toàn
          </span>
        </section>
      ) : (
        <>
          <div className={"summon-layout rateup-layout"}>
            <section className={"summon-stage recruitment-stage "+(banner.featured?"rateup-stage":"standard-stage")} style={bannerStyle(banner)} data-active-banner={banner.id}>
              <FactionArtwork banner={banner}/>
              <div className="summon-stage-content">
                <span className="rateup-period">{banner.featured ? bannerWindow(banner) + (banner.promotional ? "" : " · Kết thúc 23:59") : "Luôn mở"}</span>
                <h2>{banner.title ?? banner.name}</h2>
                <p>{banner.description}</p>
                {banner.featured ? (
                  <div className="rateup-featured" aria-label="Nhân vật được tăng cơ hội">
                    {banner.featured.map((id: string, index: number) => (
                      <Link key={id} href={"/characters/"+id}>
                        <small>{index===0 ? "Nhân vật chính" : "Đồng hành"}</small>
                        <strong>{content.characters[id].name}</strong>
                        <b>{index===0 ? "25%" : "12,5%"} trong nhóm chính thức</b>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <dl className="rateup-featured standard-rewards" aria-label={`Phần thưởng ${banner.name}`}>
                    {[
                      { name: "Trang bị chỉ số", probability: 1 - odds.character - odds.filler, icon: "shield" },
                      { name: "Nhân vật phổ thông", probability: odds.filler, icon: "party" },
                      { name: "Nhân vật chính thức", probability: odds.character, icon: "prism" },
                    ].map(reward => (
                      <div key={reward.name}>
                        <dt><Icon name={reward.icon} />{reward.name}</dt>
                        <dd>{oddsFormat.format(reward.probability * 100)}%</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <div className="summon-actions">
                  <button disabled={busy||!now} onClick={() => summon(1)}>
                    <span>Chiêu mộ 1 lần</span>
                    <CurrencyAmount
                      kind={costKind}
                      amount={rules.singlePullCost}
                    />
                  </button>
                  <button
                    className="gold"
                    disabled={busy||!now}
                    onClick={() => summon(10)}
                  >
                    <span>Chiêu mộ 10 lần</span>
                    <CurrencyAmount kind={costKind} amount={rules.tenPullCost} />
                  </button>
                </div>
                <p className="rateup-terms">
                  Sau {banner.pity.characterAt - 1} lượt chưa có nhân vật chính thức, lượt kế tiếp bảo đảm một nhân vật chính thức. {banner.featured ? "Tiến độ bảo hiểm chuyển sang đợt sau." : "Chiêu Mộ Cơ Bản có bảo hiểm riêng."}
                </p>
              </div>
            </section>
            <aside className="banner-sidebar">
              <h2>Chọn banner</h2>
              {banners.map((item: any) => (
                <button
                  className={`banner-card ${item.id === banner.id ? "selected" : ""}`}
                  key={item.id}
                  style={bannerStyle(item)}
                  aria-pressed={item.id===banner.id}
                  onClick={() => setBannerId(item.id)}
                >
                  <FactionArtwork banner={item} compact/>
                  <strong>{item.name}</strong>
                  <small>{item.promotional ? bannerWindow(item) : item.featured?'Tăng cơ hội · '+bannerWindow(item):'Dùng Prisma'}</small>
                </button>
              ))}
            </aside>
          </div>
          <RecruitmentInfo banner={banner} />
        </>
      )}
      {draft && (
        <Modal className="summon-exchange" title={`Chiêu mộ ${draft.count} lần`}
          onClose={() => !busy && setConversion(null)}
          footer={
            <>
              <button disabled={busy} onClick={() => setConversion(null)}>Hủy</button>
              {crimson && fundingLeft < 0 ? (
                <Link className="button gold" href="/shop?tab=core">Xem gói Core →</Link>
              ) : (
                <button className="gold" disabled={busy || fundingLeft < 0}
                  onClick={() => summon(draft.count, true)}>
                  {remaining ? "Đổi và quay" : "Quay"} {draft.count} lần
                </button>
              )}
            </>
          }>
          {remaining > 0 ? (
            <>
              <p className="summon-shortfall">
                Bạn có <strong>{fmt(campaign[currency])}/{fmt(summonPrice(draft.count))}</strong> {crimson ? "Crimson Prisma" : "Prisma"}.
              </p>
              <div className="conversion-quote">
                <div><span>Chi phí</span><CurrencyAmount kind={funding.kind} amount={fundingCost} /></div>
                <span aria-hidden="true">→</span>
                <div><span>Đổi thêm</span><CurrencyAmount kind={costKind} amount={batches * funding.unitAmount} /></div>
              </div>
              <dl className="summon-balance">
                <div><dt>Số dư hiện tại</dt><dd><CurrencyAmount kind={funding.kind} amount={funding.balance} /></dd></div>
                <div className={fundingLeft < 0 ? "warning" : ""}>
                  <dt>{fundingLeft < 0 ? "Còn thiếu" : "Số dư sau đổi"}</dt>
                  <dd><CurrencyAmount kind={funding.kind} amount={Math.abs(fundingLeft)} /></dd>
                </div>
              </dl>
            </>
          ) : <p>Bạn đã đủ {crimson ? "Crimson Prisma" : "Prisma"} cho {draft.count} lượt chiêu mộ.</p>}
          {conversionFailed && <p className="warning" role="status">Chưa lưu được lượt quay. Bạn có thể thử lại.</p>}
        </Modal>
      )}
    </main>
  );
}
