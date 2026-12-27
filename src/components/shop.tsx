"use client";
import {HonorShop} from './arena-honor';
import {PrismaCoreExchange,PrismaCoreShop} from './prisma-core-shop';
import {ProgressionShop} from "./progression-shop";
import {BlueprintShop} from './blueprint-shop';
import {OriginalPrismaExchange} from './original-prisma-exchange';
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useGame } from "../runtime/game-context";
import {
  convertCoinsToPrisma,
  exchangePurePrisma,
  recruitCharacter,
  economyRules,
} from "../core/economy.js";
import {
  CharacterCard,
  CurrencyAmount,
  ResourceIcon,
  EmptyState,
  Icon,
  Modal,
  PageHeader,
  fmt,
} from "./ui";
import { MerchantScene } from "./merchant-scene";
import { ShopExchange } from "./shop-exchange";
import { MIRAGE_SEALS, MIRAGE_TRADES, exchangeMirage } from "../core/mirage-rewards.js";

const keeperGreetings = [
  "Chào mừng… Tiệm vẫn mở. Còn mắt tôi thì đang cố gắng.",
  "Coin đổi Prisma, vé gọi đồng đội. Cà phê thì… không gọi nổi tôi tỉnh nữa.",
  "Cứ chọn thong thả nhé. Tôi chỉ đang đếm xem mình đã tăng ca bao nhiêu đêm thôi.",
  "Hàng mới đã lên kệ. Giấc ngủ của tôi thì vẫn đang trên đường giao tới.",
  "Muốn tìm bạn đồng hành à? Nhớ rủ cả người biết trông tiệm giúp tôi nhé.",
  "Không cần vội đâu… Tôi còn cả chồng sổ sách làm bạn tới sáng.",
  "Prisma đều được kiểm tra rồi. Quầng thâm này là dấu chứng nhận tận tâm đấy.",
  "Cảm ơn đã ghé. Nếu gặp chủ tiệm… nói giúp tôi hai chữ: nghỉ phép.",
];

function MirageShop(){
  const { campaign, transact, busy } = useGame();
  const { wallet } = campaign.mirage;
  return <section className="mirage-shop">
    <div className="mirage-bar">
      <h2>Quầy đổi Ấn Gương</h2>
      <Link className="button" href="/dungeon/mirage">Hầm Ngục Ảo Ảnh →</Link>
    </div>
    {(Object.keys(MIRAGE_SEALS) as (keyof typeof MIRAGE_SEALS)[]).map((source,i)=>
      <section key={source} className="core-exchange pure-exchange">
        <div className="core-exchange-heading">
          <h3>{MIRAGE_SEALS[source]} <small>· Lv.{["20–60","50–90","75–90"][i]}</small></h3>
          <CurrencyAmount kind={source} amount={wallet[source]}/>
        </div>
        <div className="core-exchange-items">
          {MIRAGE_TRADES.filter(t=>t.source===source).map(({target,kind,cost,amount,name})=>{
            const currency=kind as React.ComponentProps<typeof CurrencyAmount>["kind"];
            return <article key={target} className="core-exchange-item">
              <h3>{name}</h3>
              <div className="exchange-rate">
                <CurrencyAmount kind={source} amount={cost}/><span>→</span>
                <CurrencyAmount kind={currency} amount={amount}/>
              </div>
              <ShopExchange label="Đổi" accessibleLabel={"Đổi "+MIRAGE_SEALS[source]+" lấy "+name}
                title={"Xác nhận đổi "+name} sourceKind={source} sourceBalance={wallet[source]} unitCost={cost}
                targetKind={currency} targetBalance={campaign[target]} unitReward={amount} busy={busy}
                onExchange={n=>transact(c=>exchangeMirage(c,target,n),"Đã đổi "+MIRAGE_SEALS[source]+" lấy "+name+".")}/>
            </article>;
          })}
        </div>
      </section>
    )}
  </section>;
}

export function ShopPage() {
  const { content, campaign, transact, busy } = useGame();
  const params=useSearchParams();
  const requestedTab = params.get('tab');
  const tab = requestedTab==='crimson'?'core': ['honor','blueprints','recruitment','core','mirage'].includes(requestedTab??'')?requestedTab:'prisma';
  const rules = economyRules(content);
  const [selectedCharacter, setSelectedCharacter] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const pool = [
    ...new Set<string>(
      Object.values(content.banners).flatMap(
        (banner: any) => banner.characterPool,
      ),
    ),
  ];
  const locked = pool.filter(
    (id) =>
      !campaign.unlockedCharacterIds.includes(id) &&
      content.characters[id].name
        .toLocaleLowerCase("vi")
        .includes(query.toLocaleLowerCase("vi")),
  );
  async function purchase() {
    if (!selectedCharacter) return;
    const banner = (Object.values(content.banners) as any[]).find(entry => entry.characterPool.includes(selectedCharacter));
    if (banner && await transact(
      current => recruitCharacter(current, content, banner.id, selectedCharacter),
      "Đã chiêu mộ đồng đội bằng Vé Chiêu Mộ.",
    )) setSelectedCharacter(null);
  }
  return (
    <main className={"page shop-page"+(tab==="core"?" shop-page--core":"")}>
      <MerchantScene art="/art/shop-witch.svg" name="Phù thủy giữ tiệm" badge="CA TRỰC CHƯA KẾT THÚC" lines={keeperGreetings}>
          <PageHeader
            title="Tiệm Prisma"
            subtitle="Ánh đèn còn sáng. Người bán thì sắp ngủ."
          />
          <nav className="shop-tabs" aria-label="Các mục Shop">{[{id:'prisma',name:'Đổi thông thường',icon:'prism'},{id:'honor',name:'Đổi danh dự',icon:'shield'},{id:'blueprints',name:'Công thức Trấn Phái',icon:'scroll'},{id:'recruitment',name:'Chiêu Mộ',icon:'party'},{id:'mirage',name:'Đổi Ảo Ảnh',icon:'moon'},{id:'core',name:'Prisma Core',icon:'prism'}].map(t=><Link key={t.id} href={t.id==='prisma'?'/shop':'/shop?tab='+t.id} className={tab===t.id?'selected':''} aria-current={tab===t.id?'page':undefined}><Icon name={t.icon}/>{t.name}</Link>)}</nav>
          {tab === "mirage" ? <MirageShop/> : tab === "honor" ? <HonorShop/> : tab === "blueprints" ? <BlueprintShop/> : tab === "core" ? <PrismaCoreShop/> : tab === "prisma" ? (
            <>
            <section className="panel prisma-exchange">
              <div className="shop-prisma-art" aria-hidden="true">
                <Icon name="prism" />
                <span>PRISMA</span>
              </div>
              <div>
                <span className="eyebrow">NHỮNG MẢNH SÁNG DẪN ĐƯỜNG</span>
                <h2>Chuyển đổi Prisma</h2>
                <div className="prisma-on-hand">Đang có <CurrencyAmount kind="prisma" amount={campaign.prisma} /></div>
                <p>Dùng Prisma để quay trang bị và nhân vật trong Chiêu Mộ Cơ Bản.</p>
                <div className="exchange-rate">
                  <CurrencyAmount kind="coin" amount={rules.prismaCoinCost} />
                  <span>→</span>
                  <CurrencyAmount kind="prisma" amount={1} />
                </div>
                <ShopExchange label="Chuyển đổi Prisma" title="Xác nhận chuyển đổi Prisma"
                  sourceKind="coin" sourceBalance={campaign.coins} unitCost={rules.prismaCoinCost}
                  targetKind="prisma" targetBalance={campaign.prisma} busy={busy}
                  confirmLabel="Xác nhận chuyển đổi"
                  onExchange={quantity => transact(
                    current => convertCoinsToPrisma(current, content, quantity),
                    "Đã chuyển Coin thành Prisma.",
                  )} />
              </div>
            </section>
            <PrismaCoreExchange/>
            <section className="core-exchange pure-exchange" aria-labelledby="pure-exchange-title">
              <div className="core-exchange-heading">
                <h2 id="pure-exchange-title">Đổi Pure Prisma</h2>
                <CurrencyAmount kind="pure" amount={campaign.recruitmentShards} />
              </div>
              <div className="core-exchange-items">
                {([["coins","coin","Coin"],["prismaFragments","fragments","Vụn Prisma"]] as const).map(([key,kind,name]) => {
                  const amount = rules.pureExchange[key];
                  return <article key={key} className="core-exchange-item">
                    <h3>{name}</h3>
                    <div className="exchange-rate">
                      <CurrencyAmount kind="pure" amount={1} /><span>→</span>
                      <CurrencyAmount kind={kind} amount={amount} />
                    </div>
                    <ShopExchange label="Đổi" accessibleLabel={"Đổi Pure Prisma lấy "+name} title={"Xác nhận đổi "+name}
                      sourceKind="pure" sourceBalance={campaign.recruitmentShards} unitCost={1}
                      targetKind={kind} targetBalance={campaign[key] ?? 0} unitReward={amount} busy={busy}
                      onExchange={quantity => transact(current => exchangePurePrisma(current,content,key,quantity),
                        "Đã đổi Pure Prisma lấy "+name+".")} />
                  </article>;
                })}
              </div>
            </section>
            <ProgressionShop/>
            <ProgressionShop books/>
            <OriginalPrismaExchange/>
            </>
          ) : (
            <section className="shop-recruitment">
              <div className="panel shop-recruitment-heading">
                <div>
                  <span className="eyebrow">
                    VÉ CHIÊU MỘ · LỜI HẸN ƯỚC THUẦN KHIẾT
                  </span>
                  <h2>Một người đồng hành tự chọn</h2>
                  <p>
                    Mỗi nhân vật chưa sở hữu cần{" "}
                    <strong className="pure-prisma-text">
                      1 Vé Chiêu Mộ
                    </strong>
                    . Bản trùng khi quay vẫn nhận {rules.duplicateShards} Pure
                    Prisma và mở ô trang bị như trước.
                  </p>
                  <small>Chiêu mộ tại Shop không thay đổi pity quay.</small>
                </div>
                <CurrencyAmount kind="recruitment_ticket" amount={campaign.recruitmentTickets} />
              </div>
              <label className="shop-search">
                Tìm đồng đội
                <input
                  placeholder="Tên nhân vật…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
              <div className="character-grid">
                {locked.map((id) => (
                  <CharacterCard
                    key={id}
                    actor={content.characters[id]}
                    owned={false}
                    onClick={() => setSelectedCharacter(id)}
                  />
                ))}
              </div>
              {!locked.length && (
                <EmptyState>
                  {query
                    ? "Không tìm thấy đồng đội phù hợp."
                    : "Bạn đã sở hữu toàn bộ đồng đội trong Shop."}
                </EmptyState>
              )}
            </section>
          )}
      </MerchantScene>
      {selectedCharacter && (
        <Modal title="Xác nhận Chiêu Mộ" onClose={() => !busy && setSelectedCharacter(null)}
          footer={
            <>
              <button disabled={busy} onClick={() => setSelectedCharacter(null)}>Hủy</button>
              <button className="gold" disabled={busy || campaign.recruitmentTickets < 1} onClick={purchase}>
                Chiêu mộ bằng Vé Chiêu Mộ
              </button>
            </>
          }>
          <p>Chiêu mộ <strong>{content.characters[selectedCharacter].name}</strong> bằng{" "}
            <strong className="pure-prisma-text">1 Vé Chiêu Mộ</strong>.
          </p>
          <p>Vé Chiêu Mộ hiện có {fmt(campaign.recruitmentTickets)}.</p>
          {campaign.recruitmentTickets < 1 && <p className="warning">Bạn chưa có Vé Chiêu Mộ.</p>}
        </Modal>
      )}
    </main>
  );
}
