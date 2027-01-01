"use client";
import type {CSSProperties} from 'react';
import {useGame} from '../runtime/game-context';
import {teamResourceState,teamResourceSpent} from '../core/team-resources.js';
import {CombatPopover} from './combat-popover';
import {SilverTaiji} from './yinguang-glyph';

function MidnightDial(){
 return <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
  <circle cx="32" cy="32" r="29"/><circle cx="32" cy="32" r="24" strokeDasharray="1.4 2.79"/>
  {Array.from({length:12},(_,i)=><path key={i} transform={'rotate('+i*30+' 32 32)'} d="M32 4v7"/>)}
  <path d="M32 33L29 21L32 7L35 21Z M32 32L19 44" fill="currentColor"/><circle cx="32" cy="32" r="3"/>
 </svg>;
}

export function MasqueradeMask({className=''}:{className?:string}){
 return <svg className={className} viewBox="0 0 64 44" fill="none" aria-hidden="true"><path d="M3 9C15 16 20 4 32 14 44 4 49 16 61 9L55 31C47 41 38 37 32 27 26 37 17 41 9 31Z" fill="currentColor" fillOpacity=".15" stroke="currentColor" strokeWidth="2"/><path d="M11 21Q20 13 27 23 17 30 11 21ZM37 23Q44 13 53 21 47 30 37 23Z" fill="currentColor"/><path d="M32 15V25M7 10L2 2M57 10L62 2M18 9L16 2M46 9L48 2" stroke="currentColor" strokeWidth="1.5"/></svg>;
}
export function EvidenceBoard({battle,team="party"}:{battle:any;team?:string}){
 const state=teamResourceState(battle,team,'evidence');if(!state)return null;
 const spent=teamResourceSpent(battle,team,'evidence');
 return <section className="evidence-board" data-evidence-board={team} aria-label="Bằng Chứng Đanh Thép">
  <span key={state.revision} className="evidence-flash" aria-hidden="true"/>
  <header><CombatPopover label="Cơ chế Bằng Chứng Đanh Thép" content={<><h3>Bằng Chứng Đanh Thép</h3><p>Tài nguyên chung của toàn đội khi có thành viên Vertosse. Mỗi mặt nạ là một Bằng Chứng, tối đa 6.</p><p>Tạo khi đã đầy vẫn ghi nhận sự kiện tạo, nhưng không tích quá 6. Bằng Chứng không phải buff có thể bị xóa.</p><p>Liên kích Simon tính một lần mỗi kỹ năng đồng đội khác tiêu Bằng Chứng. Genevieve tính tổng lượng thực tiêu trong cả Vòng Chính và Vòng Phụ.</p><p>Giữ qua đợt quái và giai đoạn trong cùng trận/chuyến; trận độc lập bắt đầu từ 0.</p></>}><button type="button" className="evidence-help"><MasqueradeMask/><span>{team==='enemy'?'Đối thủ · ':''}Bằng Chứng Đanh Thép <small>Tài nguyên chung · Vertosse</small></span><span aria-hidden="true">ⓘ</span></button></CombatPopover><strong className="evidence-total" aria-live="polite">{state.value} / {state.max}</strong></header>
  <div className="evidence-masks" role="img" aria-label={`${state.value} trên ${state.max} Bằng Chứng`}>{Array.from({length:state.max},(_,i)=><span key={i} className={i<state.value?'filled':''} data-evidence-filled={i<state.value}><MasqueradeMask/></span>)}</div>
  <footer><span>Đã tiêu trong vòng: <b>{spent}</b></span>{battle.actors.some((a:any)=>a.team===team&&a.hp>0&&a.passive?.type==='spent_resource_team_mp')&&<span>Cuối vòng: <b>{Math.min(12,spent*4)}% MP</b></span>}</footer>
 </section>;
}
export function LocalCombatMode({actor}:{actor:any}){
 const {events}=useGame();
 const last=events.filter((e:any)=>e.sourceId===actor.id&&e.mode&&actor.combatModes?.[e.mode]?.presentationScope==='actor'&&['mode_enter','mode_exit'].includes(e.type)).at(-1);
 const silverRelease=last?.mode==='silver_form'&&last.type==='mode_exit'&&actor.hp>0&&events.some((e:any)=>e.type==='reaction'&&e.sourceId===actor.id&&e.abilityId==='yinguang.silver_echo');
 const displayedMode=actor.activeMode??(silverRelease?last.mode:undefined);
 const mode=actor.combatModes?.[displayedMode];
 if(mode?.renewal)return <span className="local-mode-label ares-warpath" title={mode.summary}>{mode.name} · {actor.modeRenewalTier}/{mode.renewal.maxStacks} · ATK +{Number((actor.modeAppliedModifiers.attack*100).toFixed(1))}%</span>;
 if(mode?.presentationScope==='none')return <span className="local-mode-label">{mode.name}{mode.summary ? ' · '+mode.summary : ''}</span>;
 if(mode?.presentationScope!=='actor'&&!last)return null;
 const Mark=displayedMode==='cinderella'?MidnightDial:displayedMode==='silver_form'?SilverTaiji:MasqueradeMask;
 const Burst=last?.mode==='cinderella'?MidnightDial:last?.mode==='silver_form'?SilverTaiji:MasqueradeMask;
 const local=mode?.presentationScope==='actor';
 return <>
  <div className={silverRelease?"local-mode-veil silver-release-hold":"local-mode-veil"} data-local-mode={local?displayedMode:undefined} aria-hidden="true">{local&&<><Mark/><i/><i/></>}</div>
  {local&&<span className={silverRelease?"local-mode-label silver-release-hold":"local-mode-label"} title={displayedMode==='silver_form'?mode.summary:undefined}>{mode.name}{displayedMode!=='silver_form'&&<> · {Object.entries(mode.baseStatBonuses??{}).map(([key,n])=>'+'+n+' '+({attack:'ATK',magic:'MAG',defense:'DEF',resistance:'RES',speed:'SPD'} as any)[key]+' căn bản').join(' · ')}</>}</span>}
  {last&&!silverRelease&&<div className={'local-mode-burst '+(last.type==='mode_exit'?'leaving':'')} data-local-mode-fx={last.type} data-mode-style={last.mode} key={last.key} aria-hidden="true" style={{'--mode-fx-duration':'700ms'} as CSSProperties}><Burst/><span/></div>}
 </>;
}

export function CartridgeIcon(){return <svg viewBox="0 0 32 48" fill="none" aria-hidden="true"><path d="M8 41V15L12 5Q16-1 20 5L24 15V41Z" fill="currentColor" fillOpacity=".2" stroke="currentColor" strokeWidth="2"/><path d="M8 15H24M7 35H25M6 41H26V46H6Z" stroke="currentColor" strokeWidth="2"/><path d="M12 20V31" stroke="currentColor" strokeWidth="2" opacity=".6"/></svg>}
export function GunpowderBoard({battle,team="party"}:{battle:any;team?:string}){
 const state=teamResourceState(battle,team,'gunpowder');if(!state)return null;
 return <section className="evidence-board powder-board" data-gunpowder-board={team} aria-label="Thuốc Súng">
  <span key={state.revision} className="evidence-flash" aria-hidden="true"/>
  <header><CombatPopover label="Cơ chế Thuốc Súng" content={<><h3>Thuốc Súng · Hoa Hồng Đen</h3><p>Tài nguyên chung tối đa 6 viên khi đội có Isabelle hoặc Viktor.</p><p>Mỗi 5 MP thực trả tiêu 1 viên hiện có trước hiệu ứng kỹ năng. Mỗi viên xuyên thêm 10% DEF và RES cho toàn kỹ năng.</p><p>Tính MP sau giảm chi phí và MP phụ trội; hoàn MP sau chiêu không hoàn đạn. Kỹ năng hỗ trợ cũng tiêu đạn.</p><p>Không đủ đạn vẫn thi triển, dùng tối đa số đang có. Đạn vừa tạo thuộc chiêu sau. Liên kích không tốn MP nên không tự trừ thêm đạn.</p></>}><button type="button" className="evidence-help"><CartridgeIcon/><span>{team==='enemy'?'Đối thủ · ':''}Thuốc Súng<small>Tài nguyên chung · Hoa Hồng Đen</small></span><span aria-hidden="true">ⓘ</span></button></CombatPopover><strong className="evidence-total" aria-live="polite">{state.value} / {state.max}</strong></header>
  <div className="evidence-masks" role="img" aria-label={state.value+' trên '+state.max+' Thuốc Súng'}>{Array.from({length:state.max},(_,i)=><span key={i} className={i<state.value?'filled':''} data-powder-filled={i<state.value}><CartridgeIcon/></span>)}</div>
  <footer><span>Đã tiêu trong vòng: <b>{teamResourceSpent(battle,team,'gunpowder')}</b></span><span>5 MP / viên · +10% xuyên DEF/RES</span></footer>
 </section>;
}
