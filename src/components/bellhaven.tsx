"use client";

import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {useGame} from '@/runtime/game-context';
import {Icon,Modal,PageHeader} from './ui';
import {PartyLink} from './party-link';
import {drawerRewardMessage} from '@/core/blair-cases.js';
import {
  seaActs,seaTitle,seaRoute,seaCurrent,seaOpen,filed,readBefore,finishedOnce,
  evidence,decision,offeredProof,report,validateDecision,recordSeaStep,rewrite,canSkipFight,
  savedEndings,endingIntro,valveKey,choice
} from '@/core/bellhaven.js';

const names:Record<string,string>={story:'Hồi ký',search:'Khám nghiệm',talk:'Đối thoại',hearing:'Suy luận',timeline:'Dòng thời gian',combat:'Chiến đấu'};
const path='/chronicles/blair';
type Clue={id:string;title:string;detail:string;thought:string;x:number;y:number;tide:string;object:string};
type Option={key:string;claim:string;reason:string;proof:string[]};
type Entry={id:string;title:string;act:number;kind:string;brief:string;pages:string[];questions:Option[];answers:Option[];events:[string,string][];clues:Clue[];scene:string;variant?:string};
type Close=()=>void;

export function SeaCover(){
  const {campaign:c}=useGame();
  const open=seaOpen(c);
  const content=<><img src="/art/bellhaven.svg" alt=""/><div>
    <small>Hồ sơ 02　·　Bellhaven</small><h2>{seaTitle}</h2>
    <p>Đứa trẻ mất tích tám năm trước vừa đi bộ từ biển về. Trên bờ đã có người chờ sẵn với một đôi giày.</p>
    <strong>{!open?'Hoàn thành kết thúc thường của Hồ sơ 01':finishedOnce(c)?'Xem lại hồi ký →':filed(c,'arrival')?'Tiếp tục điều tra →':'Đến Bellhaven →'}</strong>
  </div></>;
  return open?<Link className="bh-cover" href={path+'?book=bellhaven'}>{content}</Link>
    :<article className="bh-cover" aria-disabled="true">{content}</article>;
}

function Papers({archive=false,close}:{archive?:boolean;close:Close}){
  const {campaign:c}=useGame();
  const list=evidence(c,archive);
  return <Modal title={archive?'Tất cả chứng cứ từng tìm thấy':'Chứng cứ · Lần điều tra này'} className="bl-modal bh-modal" onClose={close}>
    {!list.length&&<p>Khám nghiệm bãi triều để tìm vật chứng đầu tiên.</p>}
    {archive&&<p>Những trang từ lần kể khác chỉ dùng để tham khảo.</p>}
    {seaActs.map((act,i)=>{
      const items=list.filter(p=>act.nodes.some(n=>n.id===p.node));
      return items.length?<section key={i}><small>Hồi {i+1} · {act.title}</small>
        {items.map(p=><details key={p.id}><summary>{p.title}</summary><p>{p.detail}</p></details>)}</section>:null;
    })}
  </Modal>;
}

export function Bellhaven({drawer}:{drawer:ReactNode}){
  const {campaign:c,busy,content,transact,battle}=useGame();
  const [selected,select]=useState<Entry|null>(null);
  const [panel,setPanel]=useState('');
  const [back,setBack]=useState<Entry|null>(null);
  const list=useRef<HTMLDivElement>(null);
  const current=seaCurrent(c), route=seaRoute(c) as Entry[];
  const last=current??route.at(-1)!;
  const inBattle=!!battle&&(!battle.outcome||(battle.outcome==='victory'&&!battle.rewardClaimed));
  useEffect(()=>{
    const box=list.current,row=box?.querySelector<HTMLElement>('[aria-current]')??box?.lastElementChild as HTMLElement;
    if(box&&row)box.scrollTop=row.offsetTop-box.clientHeight*.4;
  },[last.id]);
  return <main className="page blair bh-desk">
    <PageHeader title={seaTitle} subtitle="Hồ sơ Blair 02　·　Hồi ký của Arthur" back={path}/>
    <div className="bl-desk">
      <aside>
        <section className="bl-brief">
          <small>Hồi {last.act+1}　/　04　·　{seaActs[last.act].title}</small>
          <h2>{last.title}</h2>
          <p>{current?current.brief:'Đã khép hồi ký. Có giấy tờ mới trong ngăn tủ của Blair.'}</p>
          {current&&<button className="gold" disabled={busy} onClick={()=>select(current as Entry)}>Tiếp tục · {names[current.kind]} →</button>}
        </section>
        <button className="bl-index" onClick={()=>setPanel('papers')}><Icon name="scroll"/><span>Chứng cứ<small>{evidence(c).length} mục trong lần điều tra này</small></span><b>↗</b></button>
        {finishedOnce(c)&&<button onClick={()=>setPanel('archive')}>Các trang đã lưu · Viết lại hồi ký</button>}
        {drawer}
      </aside>
      <section className="bl-itinerary">
        <header><h2>Nhật trình</h2><span>Bellhaven　·　Tháng XI</span></header>
        <div ref={list}>{route.filter(n=>filed(c,n.id)||current===n).map((n,i)=>
          <button key={n.id} disabled={busy} aria-current={current===n?'step':undefined} onClick={()=>select(n)}>
            <span>{String(i+1).padStart(2,'0')}</span><Icon name={n.kind==='combat'?'sword':decision(n)?'prism':n.kind==='story'?'book':'scroll'}/>
            <span><small>Hồi {n.act+1} · {names[n.kind]}{n.kind==='combat'?' · Lv.'+content.encounters[n.id].enemyLevel:''}</small>{n.title}</span>
            <b>{filed(c,n.id)?'✓':'→'}</b></button>)}</div>
      </section>
    </div>
    {selected&&<Chapter entry={selected} inBattle={inBattle} close={()=>select(null)}/>}
    {panel==='archive'&&<Modal title="Các trang đã lưu" className="bl-modal bh-modal" onClose={()=>setPanel('')}>
      <small>Kết thúc đã đọc</small>
      {savedEndings(c).map((n,i)=><button className="bh-row" key={n.variant} onClick={()=>{setPanel('');select(n as Entry);}}>{n.title} · Bản {i+1}</button>)}
      <button className="bh-row" onClick={()=>setPanel('all')}>Xem tất cả chứng cứ từng tìm thấy ↗</button>
      <h3>Viết lại hồi ký</h3>
      <p>{inBattle?'Hãy kết thúc trận đang chơi trước khi viết lại.':'Chọn một quyết định đã ghi để bắt đầu lại từ đó. Các trang đã đọc có thể bỏ qua.'}</p>
      {route.filter(n=>decision(n)&&filed(c,n.id)).map(n=><button key={n.id} className="bh-row" disabled={inBattle||busy} onClick={()=>setBack(n)}>Hồi {n.act+1} · {n.title} ↶</button>)}
    </Modal>}
    {back&&<Modal title={'Viết lại từ “'+back.title+'”?'} className="bl-modal bh-modal" onClose={()=>setBack(null)}
      footer={<><button onClick={()=>setBack(null)}>Hủy</button><button disabled={busy||inBattle} className="gold" onClick={async()=>{
        if(await transact(save=>rewrite(save,back.id),'')){setBack(null);setPanel('');}
      }}>Viết lại</button></>}>
      <p>Các lựa chọn và chứng cứ kể từ trang này sẽ được gỡ khỏi lần điều tra hiện tại. Các kết thúc và vật chứng đã sưu tầm vẫn còn trong kho lưu trữ.</p>
    </Modal>}
    {(panel==='papers'||panel==='all')&&<Papers archive={panel==='all'} close={()=>setPanel(panel==='all'?'archive':'')}/>}
  </main>;
}

function Chapter({entry:n,close,inBattle}:{entry:Entry;close:Close;inBattle:boolean}){
  const {campaign:c,busy,content,startBattle,transact}=useGame();
  const router=useRouter();
  const done=filed(c,n.id)||!!n.variant;
  const save=(input:object={})=>transact(s=>recordSeaStep(s,n.id,input,content),
    n.id==='shore'&&!readBefore(c,'shore')?drawerRewardMessage(c,content,'chuông đồng'):'');
  const [page,turn]=useState(0);
  const [leaving,leave]=useState(false);
  const [papers,show]=useState(false);
  const [pick,choose]=useState({choice:'',proof:'',reason:''});
  const [order,arrange]=useState<string[]>([]);
  const [hint,warn]=useState('');
  const [tide,setTide]=useState('low');
  const [focus,inspect]=useState<Clue|null>(null);
  const modal='bl-modal bh-modal';
  const view=<button onClick={()=>show(true)}>Chứng cứ</button>;
  const notebook=papers&&<Papers close={()=>show(false)}/>;
  useEffect(()=>{
    if(!leaving)return;
    const timer=setTimeout(close,window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:650);
    return ()=>clearTimeout(timer);
  },[leaving,close]);
  if(n.kind==='story'){
    const ending=['shore','foam'].includes(n.id);
    const pages=ending&&!n.variant?[endingIntro(c).text,...n.pages]:n.pages;
    const text=pages[page],slate=text.startsWith('>');
    const finish=async()=>{if(!leaving&&!busy&&(done||await save()))leave(true);};
    return <Modal title={n.title} className={modal+' bh-letter'+(leaving?' bh-wash':'')} onClose={()=>leave(true)}
      footer={<>
        {page>0&&<button onClick={()=>turn(page-1)}>← Trang trước</button>}
        {page<pages.length-1&&readBefore(c,n.id)&&!done&&<button disabled={busy||leaving} onClick={finish}>Bỏ qua</button>}
        {page<pages.length-1?<button className="gold" onClick={()=>turn(page+1)}>Trang sau →</button>:
          <button className="gold" disabled={busy||leaving} onClick={finish}>Khép trang</button>}
      </>}>
      <small>{slate?'Bảng phấn của Morskaya':'Arthur · Bellhaven'}　/　{page+1} trên {pages.length}</small>
      <div key={page} className={slate?'bh-slate':'bh-prose'}>{slate?text.slice(1):text}</div>
      {ending&&page===pages.length-1&&<small>Thợ Rèn · Công thức Dây Cứu Sinh Bellhaven{n.id==='shore'?'　·　Cảnh kỹ năng mới của Morskaya':''}</small>}
      <div className="bh-foam" aria-hidden="true"/>
    </Modal>;
  }
  if(n.kind==='combat'){
    const fight=content.encounters[n.id];
    return <Modal title={n.title} className={modal} onClose={close} footer={<>
      <PartyLink className="button">Chỉnh đội hình</PartyLink>
      {!done&&!inBattle&&canSkipFight(c,n)&&<button disabled={busy} onClick={async()=>{if(await save())close();}}>Bỏ qua trận đã thắng</button>}
      <button className="gold" disabled={busy} onClick={()=>{if(inBattle||startBattle(n.id))router.push('/battle');}}>{inBattle?'Tiếp tục trận đang dở':'Vào trận'}</button>
    </>}>
      <small>Lv.{fight.enemyLevel}　·　{fight.enemies.map((id:string)=>content.enemies[id].name).join(' · ')}</small>
      <p>{n.brief}</p>
      {n.id==='bh_leviathan'&&<p>Nước ngập trạm ở vạch 26. Cuối vòng tăng 1 vạch, thêm 1 nếu tời đang kéo còn hoạt động. Phòng Thủ để ghì phanh trong vòng này. {valveKey(c)&&'Chìa van phụ cho phép xả bớt nước 3 lần khi ghì phanh.'}</p>}
    </Modal>;
  }
  if(n.kind==='search'){
    const clues=evidence(c);
    const found=(q:Clue)=>clues.some(p=>p.id===q.id);
    const remaining=n.clues.filter(q=>!found(q));
    const visible=n.clues.filter(q=>q.tide==='both'||q.tide===tide);
    const other=remaining.length&&!visible.some(q=>!found(q));
    return <Modal title={n.title} className={modal+' bh-investigate'} onClose={close} footer={<>{view}
      <button className={done?'gold':''} onClick={close}>{done?'Khép hiện trường':'Trở về'}</button>
    </>}>
      <div className="bh-tools"><small>{n.clues.length-remaining.length} / {n.clues.length} vật chứng</small>
        {n.clues.some(q=>q.tide!=='both')&&['low','high'].map(t=><button key={t} aria-pressed={tide===t} onClick={()=>{setTide(t);inspect(null);}}>{t==='low'?'Nước rút':'Nước lên'}</button>)}</div>
      <div className={'bh-scene bh-'+n.scene+' bh-'+tide}>
        <div aria-hidden="true" className="bh-water"/>
        {visible.map(q=><button className={'bh-find bh-'+q.object} key={q.id} aria-label={q.title}
          data-found={found(q)} aria-pressed={q.id===focus?.id} disabled={busy}
          style={{left:q.x+'%',top:q.y+'%'}} onClick={async()=>{
            if(found(q)||await save({clue:q.id,tide}))inspect(q);
          }}><Icon name={q.object==='book'?'book':'scroll'}/>{found(q)?'✓':'+'}</button>)}
      </div>
      <div role="status" key={focus?.id} className="bh-thought">
        {focus?<><b>{focus.title}</b> · {focus.detail}<p>Blair　<i>“{focus.thought}”</i></p></>:n.brief}
        {!!other&&<small>Thử quan sát khi thủy triều thay đổi.</small>}
      </div>{notebook}
    </Modal>;
  }
  if(done){
    const slate=n.kind==='talk'&&n.id!=='relay';
    return <Modal key="report" title={n.title} className={modal} onClose={close} footer={<>{view}<button className="gold" onClick={close}>Khép trang</button></>}>
      <small>{slate?'Bảng phấn của Morskaya':'Biên bản đã ghi'}</small>
      {n.kind==='talk'&&<p>{n.questions.find(q=>q.key===choice(c,n.id))?.claim}</p>}
      <div className={slate?'bh-slate':'bh-prose'}>{report(c,n)}</div>{notebook}
    </Modal>;
  }
  const commit=async()=>{
    const input=n.kind==='timeline'?{order}:pick;
    try{validateDecision(c,n,input);}catch(error){warn((error as Error).message);return;}
    await save(input);
  };
  const ready=n.kind==='timeline'?order.length===n.events.length:!!pick.choice&&(n.kind==='talk'||!!(pick.proof&&pick.reason));
  const button=(key:keyof typeof pick,id:string,text:string,disabled=false)=>
    <button key={id} className="bh-row" disabled={disabled||busy} aria-pressed={pick[key]===id}
      onClick={()=>{choose({...pick,[key]:id});warn('');}}>{text}</button>;
  return <Modal title={n.title} className={modal+' bh-decision'} onClose={close} footer={<>
    {view}<button className="gold" disabled={!ready||busy} onClick={commit}>{n.kind==='talk'?'Chọn lời đáp':'Ký biên bản'}</button>
  </>}>
    <p>{n.brief}</p>
    {n.kind==='talk'&&n.questions.map(q=>button('choice',q.key,q.claim))}
    {n.kind==='timeline'&&<>
      <small>Nhấn theo thứ tự thời gian · Nhấn lại để gỡ</small>
      {[2,0,3,1].map(i=>{
        const [id,text]=n.events[i],index=order.indexOf(id);
        return <button className="bh-row" key={id} aria-pressed={index!==-1} onClick={()=>{
          arrange(index===-1?[...order,id]:order.filter(k=>k!==id));warn('');
        }}>{index===-1?'＋':index+1}　{text}</button>;
      })}
    </>}
    {n.kind==='hearing'&&<>
      <small>01　Kết luận</small>
      {n.answers.map(a=>{
        const missing=!offeredProof(c,n).some(p=>a.proof.includes(p.id));
        return button('choice',a.key,a.claim+(missing?' · Thiếu chứng cứ':''),missing);
      })}
      <small>02　Vật chứng</small>
      <div className="bh-options">{offeredProof(c,n).map(p=>button('proof',p.id,p.title))}</div>
      <small>03　Lập luận</small>
      {[...n.answers].sort((a,b)=>a.reason.localeCompare(b.reason,'vi')).map(a=>button('reason',a.key,a.reason))}
    </>}
    <p className="bh-warning" role="status">{hint||'Quyết định được lưu ngay. Có thể viết lại sau khi hoàn thành một kết thúc.'}</p>
    {notebook}
  </Modal>;
}
