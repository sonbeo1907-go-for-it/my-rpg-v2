"use client";
import {Bellhaven,SeaCover} from './bellhaven';
import {seaOpen} from '@/core/bellhaven.js';
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {useEffect, useRef, useState} from 'react';
import {useGame} from '@/runtime/game-context';
import {Icon, Modal, PageHeader} from './ui';
import {PartyLink} from './party-link';
import {reopened,comparisons,enlargements,blairBooks, drawerPapers, drawerRewardMessage, caseAvailable, caseEvidence, deskOpen, fileCaseAction, onFile} from '@/core/blair-cases.js';

type Clue = {id:string; title:string; detail:string; thought:string; x:number; y:number; object:string};
type Entry = {id:string; title:string; kind:string; brief:string; scene?:string; pages?:string[]; clues?:Clue[]; questions?:string[][]};
type Book = {id:string; title:string; label:string; summary:string; nodes:Entry[]};
const path = '/chronicles/blair';
const labels:Record<string,string> = {arrange:'Đối chiếu',story:'Truyện', search:'Khám nghiệm', combat:'Chiến đấu', deduction:'Suy luận'};
const icons:Record<string,string> = {arrange:'scroll',story:'book', search:'scroll', combat:'sword', deduction:'prism'};
const folio = (i:number) => String(i+1).padStart(2,'0');

function BlairDrawer(){
  const {campaign}=useGame();
  const [open,setOpen]=useState(false);
  const papers=drawerPapers(campaign);
  if(!papers.length)return null;
  return <>
    <button className="bl-drawer" onClick={()=>setOpen(true)} aria-haspopup="dialog">
      <Icon name="scroll"/> Ngăn tủ của Blair <b>{papers.length}</b>
    </button>
    {open&&<Modal title="Ngăn tủ của Blair" className="bl-modal bl-paper bl-drawer-pages" onClose={()=>setOpen(false)}>
      <p>Thu đủ hai kỷ vật của cùng một vụ án để mở thêm 1 ô trang bị cho Blair.</p>
      {papers.map(paper=><article key={paper.milestone}>
        <ObjectArt type={paper.object}/>
        <small>{paper.source}</small>
        <h3>{paper.title}</h3>
        <p>{paper.detail}</p>
        <p><i>{paper.note}</i></p>
      </article>)}
    </Modal>}
  </>;
}

export function BlairLibrary(){
  const {campaign}=useGame();
  const slug=useSearchParams().get('book');
  if(slug==='bellhaven'&&seaOpen(campaign))return <Bellhaven drawer={<BlairDrawer/>}/>;
  const book=blairBooks.find(b=>b.id===slug);
  if(book && caseAvailable(campaign,book.nodes[0].id))return <Desk key={slug} book={book}/>;
  return <main className="page blair">
    <PageHeader title="Hồ sơ Blair" subtitle="Theo hồi ký của Arthur" back="/chronicles">{deskOpen(campaign)&&<BlairDrawer/>}</PageHeader>
    <div className="bl-books">{blairBooks.map((b,i)=>{
      const open=caseAvailable(campaign,b.nodes[0].id);
      const through=b.nodes.filter(n=>onFile(campaign,n.id)).length;
      const copy=<><img src={i?'/art/blair-archive.svg':'/art/chronicles/book1/scene-a-gate.svg'} alt=""/>
        <div><small>{b.label}　·　{through} / {b.nodes.length} màn</small>
          <h2>{b.title}</h2><p>{b.summary}</p>
          <strong>{!open ? i?'Đọc xong Mở đầu để mở khóa':'Hoàn thành Bát Kỳ Xà — Đêm Nuốt Trời' : i&&onFile(campaign,'end')&&!onFile(campaign,'after')?'Blair đề nghị xét lại →':through===b.nodes.length?'Đọc lại hồ sơ →':through?'Đọc tiếp →':i?'Mở hồ sơ →':'Bắt đầu · Nhận Blair khi hoàn tất →'}</strong>
        </div></>;
      return open?<Link key={b.id} href={path+'?book='+b.id}>{copy}</Link>:<article key={b.id} aria-disabled="true">{copy}</article>;
    })}
      <SeaCover/>
      {/* Display only. No route or playable entry, even after every published case. */}
      <article className="bl-sealed" aria-disabled="true">
        <img src="/art/blair-sealed.svg" alt=""/>
        <div><small>Hồ sơ 00</small><h2>Tuyệt Mật</h2></div>
        <span>Đã niêm phong</span>
      </article>
    </div>
    {!deskOpen(campaign)&&<Link className="button" href="/quests?tab=east">Thảo Phạt Phương Đông →</Link>}
  </main>;
}

function Desk({book:original}:{book:Book}){
  const {campaign,busy,content,transact,battle,startBattle}=useGame();
  const router=useRouter();
  const [selected,setSelected]=useState<Entry|null>(null);
  const [evidence,setEvidence]=useState(false);
  const review=original.id==='cinderella'&&onFile(campaign,'end');
  const book:Book=review?{...original,nodes:[...original.nodes,...reopened]}:original;
  const itinerary=book.nodes.filter(n=>n.id!=='after');
  const current=book.nodes.find(n=>!onFile(campaign,n.id));
  const active=useRef<HTMLButtonElement>(null);
  const list=useRef<HTMLDivElement>(null);
  const clues:Clue[]=caseEvidence(book).filter((c:Clue)=>onFile(campaign,c.id));
  const prologue=book.id==='prologue';
  useEffect(()=>{
    const box=list.current, row=active.current;
    if(box && row)box.scrollTop=row.offsetTop-box.clientHeight*.32;
  },[current]);
  useEffect(()=>{
    if(current?.id==='after'&&!battle)setSelected(current);
  },[current,battle]);
  const inBattle=battle&&(!battle.outcome||(battle.outcome==='victory'&&!battle.rewardClaimed));
  const save=(input:object={})=>transact(c=>fileCaseAction(c,content,selected!.id,input),
    selected?.id==='end'&&!onFile(campaign,'end')?'Đã mở công thức rèn '+content.gearEffects.cinder_glass_heel.name+'. Đã cất cuống lệnh điều xe vào ngăn tủ của Blair.':
    selected?.id==='after'&&!onFile(campaign,'after')?drawerRewardMessage(campaign,content,'bản sao phiếu cân'):'');
  const close=()=>setSelected(null);
  return <main className="page blair">
    <PageHeader title={book.title} subtitle={'Blair · '+book.label} back={path}/>
    <div className="bl-desk">
      <aside>
        <section className="bl-brief"><small>Tóm tắt vụ việc</small>
          <h2>{current?.title??'Hồ sơ đã khép'}</h2>
          <p>{current?.brief??(prologue?'Blair đã gia nhập đội. Có khách đang chờ ở văn phòng.':'Arthur đã ghi lại lời kể của các gia đình. Bạn có thể xem lại từng màn.')}</p>
          {!current && prologue && <Link className="button gold" href={path+'?book=cinderella'}>Đến hồ sơ Lọ Lem →</Link>}
          {current?.kind==='combat' && <PartyLink className="button">Chỉnh đội hình</PartyLink>}
          <div className="bl-seal" aria-hidden="true">B</div>
        </section>
        <button className="bl-index" onClick={()=>setEvidence(true)}><Icon name="scroll"/><span>Chứng cứ<small>{clues.length} vật chứng đã ghi</small></span><b>↗</b></button>
        {!prologue&&<BlairDrawer/>}
      </aside>
      <section className="bl-itinerary">
        <header><h2>Diễn biến</h2><span>{itinerary.filter(n=>onFile(campaign,n.id)).length} / {itinerary.length} màn</span></header>
        <div ref={list}>{book.nodes.filter(n=>n.id!=='after'||onFile(campaign,'blair_midnight')).map((n,i)=>{
          const open=caseAvailable(campaign,n.id);
          const done=onFile(campaign,n.id);
          return <button key={n.id} disabled={!open||busy} aria-current={current===n?'step':undefined}
            ref={current===n?active:undefined} onClick={()=>setSelected(n)}>
            <span>{n.id==='after'?'✧':folio(i)}</span><Icon name={icons[n.kind]}/>
            <span><small>{n.id==='review'?'Blair đề nghị xét lại · ':''}{n.id==='after'?'Hậu cảnh':open?labels[n.kind]:'Hồ sơ niêm phong'}{open&&n.kind==='combat'?' · Lv.'+content.encounters[n.id].enemyLevel:''}</small>{open?n.title:'Chưa mở'}</span>
            <b>{done?'✓':open?'→':'·'}</b></button>;
        })}</div>
      </section>
    </div>
    {selected?.kind==='story'&&<Manuscript entry={selected} close={close} complete={async()=>onFile(campaign,selected.id)||await save()}/>}
    {selected?.kind==='search'&&<Investigation entry={selected} close={close} save={save}/>}
    {selected?.kind==='arrange'&&<Arrange close={close} save={save} clues={clues}/>}
    {selected?.kind==='deduction'&&<Deduction entry={selected} close={close} save={save} clues={clues} view={()=>setEvidence(true)}/>}
    {selected?.kind==='combat'&&<Modal title={selected.title} onClose={close} className="bl-modal" footer={<>
      <PartyLink className="button">Chỉnh đội hình</PartyLink>
      <button className="gold" disabled={busy} onClick={()=>{if(inBattle||startBattle(selected.id))router.push('/battle');}}>
        {inBattle?'Tiếp tục trận đang dở':'Vào trận'}</button></>}>
      <p>{selected.brief}</p><p>Lv.{content.encounters[selected.id].enemyLevel}　·　{content.encounters[selected.id].enemies.map((id:string)=>content.enemies[id].name).join(' · ')}</p>
    </Modal>}
    {evidence&&<Modal title={'Chứng cứ · '+book.label} className="bl-modal" onClose={()=>setEvidence(false)}>
      {!clues.length&&<p>Chưa thu được vật chứng. Khám nghiệm hiện trường để bổ sung hồ sơ.</p>}
      {clues.map(c=><article className="bl-proof" key={c.id}><ObjectArt type={c.object}/><div>{c.id==='invoice'&&<small>Tài liệu bổ sung</small>}<h3>{c.title}</h3>{c.detail}{onFile(campaign,'review')&&<p>{(enlargements as Record<string,string>)[c.id]}</p>}</div></article>)}
    </Modal>}
  </main>;
}

function Arrange({clues,close,save}:{clues:Clue[];close:()=>void;save:(input:object)=>Promise<boolean>}){
  const {campaign,busy}=useGame();
  const [picked,setPicked]=useState<string[]>([]);
  const [hint,setHint]=useState('');
  const row=comparisons.find(r=>!onFile(campaign,r.id));
  const check=async()=>{
    if(!row)return;
    if(!row.keys.every(k=>picked.includes(k)))return setHint(row.hint);
    if(await save({row:row.id,items:picked})){setPicked([]);setHint('');}
  };
  return <Modal title="Một đôi giày, hai người trả giá" className="bl-modal" onClose={close}
    footer={<><button onClick={close}>{row?'Trở về':'Khép hồ sơ'}</button>
      {row&&<button className="gold" disabled={busy||picked.length!==row.keys.length} onClick={check}>Đối chiếu {picked.length} / {row.keys.length}</button>}</>}>
    {comparisons.filter(r=>onFile(campaign,r.id)).map(r=><div key={r.id} className="bl-linked">
      <small>{r.keys.map(id=>clues.find(c=>c.id===id)?.title).join(' ── ')}</small><p>{r.result}</p></div>)}
    {row&&<><h3>{row.question}</h3><p role="status">{hint||'Chọn '+row.keys.length+' bản sao để ghép. Chọn lại để nhấc ra.'}</p>
      <div className="bl-copies">{clues.filter(c=>c.id in enlargements||c.id==='invoice').map(c=>{
        const active=picked.includes(c.id);
        return <button key={c.id} disabled={busy} aria-pressed={active} onClick={()=>{
          if(!active&&picked.length===row.keys.length)return setHint('Nhấc một bản sao ra trước.');
          setHint('');setPicked(active?picked.filter(id=>id!==c.id):[...picked,c.id]);
        }}><strong>{active?'✓ ':''}{c.title}</strong><br/>{(enlargements as Record<string,string>)[c.id]??c.detail}</button>
      })}</div></>}
  </Modal>;
}

function Manuscript({entry,close,complete}:{entry:Entry;close:()=>void;complete:()=>Promise<boolean>}){
  const [page,setPage]=useState(0);
  const [burn,setBurn]=useState(false);
  const {busy}=useGame();
  const pages=entry.pages!;
  const last=page===pages.length-1;
  const body=useRef<HTMLDivElement>(null);
  useEffect(()=>{body.current?.closest('.modal-body')?.scrollTo(0,0);},[page]);
  useEffect(()=>{
    if(!burn)return;
    const timer=window.setTimeout(close,matchMedia('(prefers-reduced-motion: reduce)').matches?1:860);
    return ()=>clearTimeout(timer);
  },[burn,close]);
  const dismiss=()=>{if(!busy)setBurn(true);};
  return <Modal title={entry.title} className={'bl-modal bl-paper'+(burn?' bl-burning':'')} onClose={dismiss}
    footer={<><span>{page+1} / {pages.length}</span>
      {page>0&&<button disabled={busy||burn} onClick={()=>setPage(page-1)}>Trang trước</button>}
      <button className="gold" disabled={busy||burn} onClick={async()=>{
        if(!last)setPage(page+1);
        else if(await complete())setBurn(true);
      }}>{last?'Khép trang':'Trang sau →'}</button></>}>
    <div className="bl-letter" key={page} ref={body}>
      <small>Trích hồi ký của Arthur</small>
      {pages[page].split('\n\n').map((p,i)=><p key={i}>{p}</p>)}
    </div>
  </Modal>;
}

function ObjectArt({type}:{type:string}){
  return <svg viewBox="0 0 120 100" aria-hidden="true"><use href={'/art/blair-items.svg#'+type}/></svg>;
}

function Investigation({entry,close,save}:{entry:Entry;close:()=>void;save:(input:object)=>Promise<boolean>}){
  const {busy,campaign}=useGame();
  const [found,setFound]=useState<Clue>();
  const clues=entry.clues!;
  const done=onFile(campaign,entry.id);
  return <Modal title={entry.title} className="bl-modal bl-investigate" onClose={close}
    footer={<><span>{clues.filter(c=>onFile(campaign,c.id)).length} / {clues.length} vật chứng</span>
    <button className={done?'gold':''} onClick={close}>{done?'Khép hiện trường':'Trở về'}</button></>}>
    <p>{entry.brief}</p>
    <div className={'bl-scene bl-'+entry.scene}>
      {clues.map(c=><button key={c.id} style={{left:c.x+'%',top:c.y+'%'}} aria-label={c.title}
        aria-pressed={onFile(campaign,c.id)} disabled={busy} onClick={async()=>{
          if(onFile(campaign,c.id)||await save({clue:c.id}))setFound(c);
        }}><ObjectArt type={c.object}/><span>{onFile(campaign,c.id)?'✓':'+'}</span></button>)}
    </div>
    <div className="bl-thought" role="status" key={found?.id}>
      <small>{found?'Blair　·　'+found.title:'Khám nghiệm'}</small>
      {found&&<div>{found.detail}</div>}
      <p>{found?'“'+found.thought+'”':'Chọn đồ vật trên bàn để xem xét. Dấu ✓ chỉ vật đã ghi vào sổ.'}</p>
    </div>
  </Modal>;
}

function Deduction({entry,clues,save,close,view}:{entry:Entry;clues:Clue[];save:(input:object)=>Promise<boolean>;close:()=>void;view:()=>void}){
  const {busy}=useGame();
  const [answers,setAnswers]=useState<string[]>([]);
  const [hint,setHint]=useState('');
  const i=answers.length;
  const [question,...options]=entry.questions![i];
  return <Modal title={entry.title} onClose={close} className="bl-modal" footer={<button onClick={view}>Tra sổ chứng cứ</button>}>
    <small>Suy luận {i+1} / {entry.questions!.length}</small><h3>{question}</h3>
    {clues.filter(c=>options.includes(c.id)).map(c=><button className="bl-answer" disabled={busy} key={c.id} onClick={async()=>{
      if(c.id!==options[0])return setHint(['Cần một thí nghiệm truyền nhiệt giữa hai vật.','Tìm dấu vết ngay trên người Oren.','Ai nhận sửa giày trước khi khóa cửa?'][i]);
      const next=[...answers,c.id];
      if(next.length===entry.questions!.length){if(await save({answers:next}))close();}
      else {setAnswers(next);setHint('');}
    }}>{c.title}</button>)}
    <p role="status">{hint}</p>
  </Modal>;
}
