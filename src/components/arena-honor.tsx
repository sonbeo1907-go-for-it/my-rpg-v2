"use client";
import Link from 'next/link';
import {useGame} from '../runtime/game-context';
import {arenaCalendar,arenaRules,arenaTier,claimArenaMilestone,buyHonorItem} from '../core/arena-progression.js';
import {CurrencyAmount} from './ui';
import {ShopExchange} from './shop-exchange';
export function ArenaProgress(){
 const {content,campaign,dailyNow,transact,busy}=useGame(),p=arenaCalendar(campaign,content,new Date(dailyNow)),r=arenaRules(content),tier=arenaTier(content,p.rating);
 return <section className="panel arena-progress" aria-label="Tiến trình Đấu Trường"><div className="arena-progress-summary"><div><span className="eyebrow">ĐẤU HẠNG</span><strong className={'arena-rank rank-'+tier.id}>{tier.name}</strong><span>{p.rating} điểm</span></div><Link href="/shop?tab=honor"><CurrencyAmount kind="honor" amount={campaign.honor??0}/><span>Đổi thưởng →</span></Link><div><span>Danh Dự hôm nay</span><strong>{p.daily.earned} / {r.dailyHonorLimit}</strong><small>Thắng +20 · Thua +5 · Bỏ trận +0</small></div></div><div className="arena-daily-milestones"><span>Thắng hôm nay: <strong>{p.daily.wins}</strong></span>{r.milestones.map((m:any)=><button key={m.wins} disabled={busy||p.pending||p.daily.wins<m.wins||p.daily.claimed.includes(m.wins)} onClick={()=>transact(c=>claimArenaMilestone(c,content,m.wins),'Đã nhận Pure Prisma từ mốc thắng ngày.')}><span>{m.wins} trận thắng</span><CurrencyAmount kind="pure" amount={m.pure}/><small>{p.daily.claimed.includes(m.wins)?'Đã nhận':p.daily.wins>=m.wins?'Nhận thưởng':'Chưa đạt'}</small></button>)}</div><small>Mốc Pure Prisma độc lập với trần Danh Dự. Làm mới lúc 00:00, giờ Việt Nam. Luyện Tập không tính thưởng.</small></section>;
}
export function HonorShop() {
  const { content, campaign, dailyNow, transact, busy } = useGame();
  const progress = arenaCalendar(campaign, content, new Date(dailyNow));
  const { shop } = arenaRules(content);
  const honor = campaign.honor ?? 0;
  return (
    <section className="panel honor-shop">
      <span className="eyebrow">DẤU ẤN TRÊN VÕ ĐÀI</span>
      <h2>Đổi Danh Dự</h2>
      <div className="honor-shop-balance">
        <CurrencyAmount kind="honor" amount={honor} />
        <Link className="button" href="/arena/match">Đến Đấu Trường →</Link>
      </div>
      <p>Nhận tối đa 100 Danh Dự mỗi ngày. Hạn mức đổi làm mới thứ Hai lúc 00:00, giờ Việt Nam.</p>
      <div className="honor-offers">
        {(["pure","original"] as const).map(kind => {
          const offer = shop[kind];
          const remaining = offer.weeklyLimit - progress.weekly.purchases[kind];
          const name = kind === "pure" ? "Pure Prisma" : "Original Prisma";
          return (
            <article key={kind}>
              <h3>{name}</h3>
              <div className="exchange-rate">
                <CurrencyAmount kind="honor" amount={offer.cost} /><span>→</span>
                <CurrencyAmount kind={kind} amount={offer.amount} />
              </div>
              <p>Còn {remaining}/{offer.weeklyLimit} lượt trong tuần</p>
              <ShopExchange label={"Đổi "+name} title={"Xác nhận đổi "+name}
                sourceKind="honor" sourceBalance={honor} unitCost={offer.cost}
                targetKind={kind} targetBalance={campaign[offer.field] ?? 0} unitReward={offer.amount}
                limit={remaining} busy={busy} disabled={Boolean(progress.pending)}
                onExchange={quantity => transact(
                  current => buyHonorItem(current, content, kind, quantity),
                  "Đã đổi vật phẩm bằng Danh Dự.",
                )} />
            </article>
          );
        })}
      </div>
    </section>
  );
}
