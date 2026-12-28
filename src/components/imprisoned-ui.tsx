"use client";
import {useRef,useState} from 'react';
import {useGame} from '../runtime/game-context';
import {Modal,CurrencyAmount} from './ui';
import {GOD_REWARD_TIERS,NAME_FRAMES,godWeeklyState,selectNameFrame} from '../core/imprisoned-rewards.js';
import {godHandBonus} from '../core/imprisoned-god.js';

export function GodTrialRewards({selection,encounterId,now}:{selection:any,encounterId:string,now:Date}){
 const {campaign,content}=useGame(),state=godWeeklyState(campaign,now),best=state.best[encounterId]??0,total=GOD_REWARD_TIERS.findLast(([points]:number[])=>selection.score>=points)?.[1]??0,amount=Math.max(0,total-state.earned);
 return <>
  <section className="trial-reward"><h3>Original Prisma tuần này</h3><CurrencyAmount kind="original" amount={amount}/><p>Đã nhận {state.earned}/12 · Chia sẻ giữa các Thần Bị Giam Cầm.</p><p>Chiến thắng từ 30 điểm nhận đủ 12 viên trong tuần. Lần sau chỉ nhận phần thưởng cao hơn chưa lấy.</p><small>Làm mới thứ Hai 00:00 giờ Việt Nam. Không cấp Coin hoặc EXP.</small></section>
  <section className="trial-milestones"><h3>Công thức trang bị · 12 điểm</h3><p>{Object.values(content.gearEffects).filter((r:any)=>r.requires?.trialScore?.encounterId===encounterId).map((r:any)=>r.name).join(' · ')}</p><small>{best>=12?'Đã mở công thức tại Thợ Rèn.':'Chiến thắng từ 12 điểm để mở cả ba công thức.'}</small></section>
  <section className="trial-milestones"><h3>Huy chương & khung tên</h3><ul className="god-medals">{NAME_FRAMES.map(f=><li key={f.id} data-earned={best>=f.score}><span className={'name-frame name-frame-'+f.id}>{f.name}</span><span>{f.score} điểm{best>=f.score?' · Đã đạt':''}</span></li>)}</ul><small>Mở vĩnh viễn. Chọn khung tên trong Hồ sơ người chơi.</small></section>
  <details><summary>Các mốc thưởng tuần</summary><dl className="trial-reward-tiers">{GOD_REWARD_TIERS.map(([score,n]:number[])=><div key={score}><dt>{score?`Từ ${score} điểm`:'Chiến thắng'}</dt><dd>{n} Original Prisma</dd></div>)}</dl><p>Mỗi mốc là tổng thưởng cả tuần, không phải thưởng cộng thêm.</p></details>
 </>;
}
export function GodCombatGauge({battle}:{battle:any}){
 const s=battle.trial?.god;if(!s)return null;
 return <div className="god-combat-gauge"><div><strong>Huyết Nguyệt</strong><span>{s.stacks} / {s.cap}</span></div><progress max={s.cap} value={s.stacks} aria-label="Tầng Huyết Nguyệt"/><p>Hai tay đang tăng {Math.round(godHandBonus(battle)*100)}% ATK/MAG cho Thân. Hạ Thân để chiến thắng.</p></div>;
}
export function GodVictorySummary(){
 const {battle,campaign}=useGame();if(battle?.trial?.definition?.family!=='imprisoned_god'||battle.outcome!=='victory'||!battle.rewardClaimed)return null;
 const s=godWeeklyState(campaign),score=battle.trial.selection.score;
 return <section className="trial-milestones"><h3>Chiến tích đã ghi nhận · {score}/60 điểm</h3><p>Đã nhận {s.earned}/12 Original Prisma trong tuần.</p>{NAME_FRAMES.filter(f=>score>=f.score).map(f=><span key={f.id} className={'name-frame name-frame-'+f.id}>Huy chương {f.name}</span>)}{score<30&&<p>Đạt 30 điểm để nhận huy chương đầu tiên và đủ thưởng tuần.</p>}</section>;
}
export function NameFrameDialog({onClose}:{onClose:()=>void}){
 const {campaign,activeProfile,busy,transact}=useGame(),state=campaign.imprisonedLedger,best=Math.max(0,...Object.values(state?.best??{}) as number[]),equipped=campaign.storyFlags.includes('blair.window_selected')?'window':state?.selectedFrame??null,[selected,setSelected]=useState<string|null>(equipped),pending=useRef(false);
 async function save(){if(pending.current)return;pending.current=true;try{if(await transact(c=>selectNameFrame(c,selected),'Đã đổi khung tên.'))onClose();}finally{pending.current=false;}}
 return <Modal title="Khung tên" onClose={onClose} footer={<><button disabled={busy} onClick={onClose}>Trở về</button><button className="gold" disabled={busy||selected===equipped} onClick={save}>Áp dụng</button></>}>
  <p className={'name-frame-preview name-frame '+(selected?'name-frame-'+selected:'')}>{activeProfile?.username??'Người lữ hành'}</p><div className="name-frame-options"><button aria-pressed={selected===null} onClick={()=>setSelected(null)}>Không dùng khung</button>{campaign.storyFlags.includes('blair.after')&&<button disabled={busy} aria-pressed={selected==='window'} onClick={()=>setSelected('window')}><span className="name-frame name-frame-window">Bên cửa sổ</span><span>Hồ sơ Blair</span></button>}{NAME_FRAMES.map(f=><button key={f.id} disabled={busy||best<f.score} aria-pressed={selected===f.id} onClick={()=>setSelected(f.id)}><span className={'name-frame name-frame-'+f.id}>{f.name}</span><span>{best>=f.score?'Đã mở':`Cần ${f.score} điểm Thần Bị Giam Cầm`}</span></button>)}</div>
 </Modal>;
}
