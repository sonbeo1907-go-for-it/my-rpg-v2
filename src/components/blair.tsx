"use client";
import Link from 'next/link';
import {useRouter, useSearchParams} from 'next/navigation';
import {useEffect, useRef, useState} from 'react';
import {useGame} from '@/runtime/game-context';
import {Icon, Modal, PageHeader} from './ui';
import {PartyLink} from './party-link';
import {blairBooks, caseAvailable, caseEvidence, deskOpen, fileCaseAction, onFile} from '@/core/blair-cases.js';

type Clue = {id:string; title:string; detail:string; thought:string; x:number; y:number; object:string};
type Entry = {id:string; title:string; kind:string; brief:string; scene?:string; pages?:string[]; clues?:Clue[]; questions?:string[][]};
type Book = {id:string; title:string; label:string; summary:string; nodes:Entry[]};
const path = '/chronicles/blair';
const labels:Record<string,string> = {story:'Truyện', search:'Khám nghiệm', combat:'Chiến đấu', deduction:'Suy luận'};
const icons:Record<string,string> = {story:'book', search:'scroll', combat:'sword', deduction:'prism'};
const folio = (i:number) => String(i+1).padStart(2,'0');

export function BlairLibrary(){
  const {campaign}=useGame();
  const slug=useSearchParams().get('book');
  const book=blairBooks.find(b=>b.id===slug);
  if(book && caseAvailable(campaign,book.nodes[0].id))return <Desk key={slug} book={book}/>;
  return <main className="page blair">
    <PageHeader title="Hồ sơ Blair" subtitle="Theo hồi ký của Arthur" back="/chronicles"/>
    <div className="bl-books">{blairBooks.map((b,i)=>{
      const open=caseAvailable(campaign,b.nodes[0].id);
      const through=b.nodes.filter(n=>onFile(campaign,n.id)).length;
      const copy=<><img src={i?'/art/blair-archive.svg':'/art/chronicles/book1/scene-a-gate.svg'} alt=""/>
        <div><small>{b.label}　·　{through} / {b.nodes.length} màn</small>
          <h2>{b.title}</h2><p>{b.summary}</p>
          <strong>{!open ? i?'Đọc xong Mở đầu để mở khóa':'Hoàn thành Bát Kỳ Xà — Đêm Nuốt Trời' : through===b.nodes.length?'Đọc lại hồ sơ →':through?'Đọc tiếp →':i?'Mở hồ sơ →':'Bắt đầu · Nhận Blair khi hoàn tất →'}</strong>
        </div></>;
      return open?<Link key={b.id} href={path+'?book='+b.id}>{copy}</Link>:<article key={b.id} aria-disabled="true">{copy}</article>;
    })}</div>
    {!deskOpen(campaign)&&<Link className="button" href="/quests?tab=east">Thảo Phạt Phương Đông →</Link>}
  </main>;
}

function Desk({book}:{book:Book}){
  const {campaign,busy,content,transact,battle,startBattle}=useGame();
  const router=useRouter();
  const [selected,setSelected]=useState<Entry|null>(null);
  const [evidence,setEvidence]=useState(false);
  const current=book.nodes.find(n=>!onFile(campaign,n.id));
  const active=useRef<HTMLButtonElement>(null);
  const list=useRef<HTMLDivElement>(null);
  const clues:Clue[]=caseEvidence(book).filter((c:Clue)=>onFile(campaign,c.id));
  const prologue=book.id==='prologue';
  useEffect(()=>{
    const box=list.current, row=active.current;
    if(box && row)box.scrollTop=row.offsetTop-box.clientHeight*.32;
  },[current]);
  const inBattle=battle&&(!battle.outcome||(battle.outcome==='victory'&&!battle.rewardClaimed));
  const save=(input:object={})=>transact(c=>fileCaseAction(c,content,selected!.id,input),'');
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
      </aside>
      <section className="bl-itinerary">
        <header><h2>Diễn biến</h2><span>{current?book.nodes.indexOf(current):book.nodes.length} / {book.nodes.length} màn</span></header>
        <div ref={list}>{book.nodes.map((n,i)=>{
          const open=caseAvailable(campaign,n.id);
          const done=onFile(campaign,n.id);
          return <button key={n.id} disabled={!open||busy} aria-current={current===n?'step':undefined}
            ref={current===n?active:undefined} onClick={()=>setSelected(n)}>
            <span>{folio(i)}</span><Icon name={icons[n.kind]}/>
            <span><small>{open?labels[n.kind]:'Hồ sơ niêm phong'}{open&&n.kind==='combat'?' · Lv.55':''}</small>{open?n.title:'Chưa mở'}</span>
            <b>{done?'✓':open?'→':'·'}</b></button>;
        })}</div>
      </section>
    </div>
    {selected?.kind==='story'&&<Manuscript entry={selected} close={close} complete={async()=>onFile(campaign,selected.id)||await save()}/>}
    {selected?.kind==='search'&&<Investigation entry={selected} close={close} save={save}/>}
    {selected?.kind==='deduction'&&<Deduction entry={selected} close={close} save={save} clues={clues} view={()=>setEvidence(true)}/>}
    {selected?.kind==='combat'&&<Modal title={selected.title} onClose={close} className="bl-modal" footer={<>
      <PartyLink className="button">Chỉnh đội hình</PartyLink>
      <button className="gold" disabled={busy} onClick={()=>{if(inBattle||startBattle(selected.id))router.push('/battle');}}>
        {inBattle?'Tiếp tục trận đang dở':'Vào trận'}</button></>}>
      <p>{selected.brief}</p><p>Lv.55　·　{content.encounters[selected.id].enemies.map((id:string)=>content.enemies[id].name).join(' · ')}</p>
    </Modal>}
    {evidence&&<Modal title={'Chứng cứ · '+book.label} className="bl-modal" onClose={()=>setEvidence(false)}>
      {!clues.length&&<p>Chưa thu được vật chứng. Khám nghiệm hiện trường để bổ sung hồ sơ.</p>}
      {clues.map(c=><article className="bl-proof" key={c.id}><ObjectArt type={c.object}/><div><h3>{c.title}</h3>{c.detail}</div></article>)}
    </Modal>}
  </main>;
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
