"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useGame } from "../runtime/game-context";
import { resolveCharacter } from "../core/progression.js";
import { MIRAGE_DIFFICULTIES, mirageDifficulty, mirageWeek, WEEKLY_MIRAGE_TICKETS } from "../core/mirage-rewards.js";
import {
  FLOORS, totalSteps, MIRAGE_STEPS, RELICS, ROOM_NAMES, chooseMirage,
  connected, currentRoom, floorIndex, leaveMirage, mirageChoices, visibleMirageMap, mirageSupplies, shardGain, reachable, stepIndex,
} from "../core/mirage.js";
import { STUDY_GROUPS, STUDY_COSTS, buyMirageStudy } from "../core/mirage-studies.js";
import { DANGERS, conditionText, mirageHazard } from "../core/mirage-hazards.js";
import { INTRO_STORY_FINALS, mirageUnlocked } from "../core/story-gates.js";
import { startMirage } from "../core/mirage-combat.js";
import { PartyLink } from "./party-link";
import { MirageSeals, Icon, Modal, PageHeader, fmt } from "./ui";

const icons:Record<string,string>={hidden:"moon",fight:"sword",elite:"shield",boss:"skull",rest:"moon",shop:"shop",event:"scroll"};
const labels:Record<string,string>={...ROOM_NAMES,hidden:"Mờ sương"};
const relics:Record<string,any>=RELICS;
const stories:Record<string,string>={...DANGERS,altar:"Tấm gương khát máu",spring:"Suối sao rơi",toll:"Tiếng gọi trong đá"};
const roomName=(node:any)=>stories[node.story] ?? labels[node.kind];

function StudyHall({back}:{back:string}){
  const {campaign,transact,busy,progressionLocked}=useGame();
  const {studies,dust}=campaign.mirage;
  const [tab,setTab]=useState(0);
  const [pending,setPending]=useState<string | null>(null);
  const group=STUDY_GROUPS[tab];
  const count=(g:typeof group)=>g.entries.reduce((sum,entry)=>sum+(studies[entry[0]]??0),0);
  const total=STUDY_GROUPS.reduce((sum,g)=>sum+count(g),0);
  const ranks=STUDY_COSTS.length;
  const max=STUDY_GROUPS.reduce((sum,g)=>sum+g.entries.length*ranks,0);
  const chosen=group.entries.find(e=>e[0]===pending);
  const next=chosen?(studies[chosen[0]]??0)+1:0;
  return <main className="page mirage">
    <PageHeader title="Đài Quan Tinh" back={back} subtitle="Nâng cấp vĩnh viễn · Chỉ có hiệu lực trong Hầm Ngục Ảo Ảnh">
      <strong className="mirage-dust"><Icon name="prism"/>{fmt(dust)} Bụi Sao</strong>
    </PageHeader>
    <section className="mirage-gate study-overview">
      <span className="eyebrow">TIẾN ĐỘ NGHIÊN CỨU</span>
      <h2>{total} / {max} cấp</h2>
      <progress aria-label="Tiến độ nâng cấp" value={total} max={max}/>
      <p>Nhận Bụi Sao cùng Ấn Gương khi dùng vé sau tầng 5.</p>
    </section>
    <div className="study-tabs" role="group" aria-label="Nhóm nâng cấp">
      {STUDY_GROUPS.map((g,i)=><button key={g.name} onClick={()=>setTab(i)} aria-pressed={tab===i}>
        <Icon name={g.icon}/>{g.name}<small>{count(g)}/{g.entries.length*ranks}</small>
      </button>)}
    </div>
    <section className="study-list" aria-label={group.name}>
      {group.entries.map(([key,name,description,amount,unit])=>{
        const id=String(key),rank=studies[id]??0;
        const price=STUDY_COSTS[rank];
        return <article key={id}>
          <div><h3>{name}</h3><small>{description}</small></div>
          <div className="study-ranks">
            <strong>{rank*Number(amount)}{unit}{price&&<span> → {(rank+1)*Number(amount)}{unit}</span>}</strong>
            <div aria-label={"Cấp "+rank+"/"+ranks}>{STUDY_COSTS.map((_,i)=><i key={i} data-filled={i<rank}/>)}</div>
          </div>
          <button className={price&&dust>=price?"gold":""} disabled={!price||dust<price||busy||progressionLocked}
            aria-label={price?"Nâng "+name+" với "+price+" Bụi Sao":name+" đã tối đa"} onClick={()=>setPending(id)}>
            {price?<><Icon name="prism"/> {price} Bụi Sao</>:"Tối đa"}
          </button>
        </article>;
      })}
    </section>
    {chosen&&pending&&<Modal title={"Nâng "+chosen[1]+" lên cấp "+next} onClose={()=>setPending(null)} footer={<>
      <button disabled={busy} onClick={()=>setPending(null)}>Hủy</button>
      <button className="gold" disabled={busy||progressionLocked||dust<STUDY_COSTS[next-1]} onClick={async()=>{
        if(await transact(c=>buyMirageStudy(c,pending),"Đã nâng "+chosen[1]+"."))setPending(null);
      }}>Xác nhận nâng cấp</button>
    </>}>
      <p>{chosen[2]} · {(next-1)*Number(chosen[3])}{chosen[4]} → {next*Number(chosen[3])}{chosen[4]}</p>
      <p>Chi {STUDY_COSTS[next-1]} Bụi Sao · Còn lại {fmt(dust-STUDY_COSTS[next-1])}</p>
    </Modal>}
  </main>;
}

function PartyStrip({members}:{members:any[]}) {
  return <ul className="mirage-party" aria-label="Đội thám hiểm">
    {members.map(({hero,hp,mp})=><li key={hero.id} data-fallen={hp===0}>
      <div><strong>{hero.name}</strong><small>{hp===0?"Đã gục":"Lv."+hero.level}</small></div>
      {([["HP",hp,hero.stats.maxHp],["MP",mp,hero.stats.maxMp]] as const).map(([key,value,max])=>
        <div key={key}><small>{key}</small><progress aria-label={hero.name+" "+key} value={value} max={max||1}/>
          <small>{fmt(value)} / {fmt(max)}</small></div>)}
    </li>)}
  </ul>;
}

function RouteMap({run,map,onPick,locked}:{run:any;map:any[][];onPick:(lane:number)=>void;locked:boolean}){
  const col=stepIndex(run);
  const offset=run.path.length-col;
  const x=(i:number)=>10+20*i;
  const y=(i:number,j:number)=>50+(j-(map[i].length-1)/2)*33;
  const selected=(i:number)=>i<col?run.path[offset+i]:i===col?run.lane:null;
  return <div className="mirage-map-scroll" tabIndex={0} aria-label="Bản đồ các nhánh đường">
    <div className="mirage-map">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        {map.slice(1).map((nodes:any[],i:number)=>nodes.map((_,to)=>map[i].map((_,from)=>{
          if(!connected(from,to,i+1))return null;
          const active=selected(i)===from&&(selected(i+1)===to||i+1===col&&run.lane===null);
          return <line key={[i,from,to].join("-")} x1={x(i)} x2={x(i+1)} y1={y(i,from)} y2={y(i+1,to)}
            vectorEffect="non-scaling-stroke" className={active?"lit":""}/>;
        })))}
      </svg>
      {map.map((nodes:any[],i:number)=>nodes.map((node:any,j:number)=>{
        const available=i===col && run.phase==="map" && reachable(run,j);
        const visited=selected(i)===j;
        return <button key={i+"-"+j} className="mirage-node" data-kind={node.kind}
          data-state={available?"open":visited?"visited":i<=col?"closed":"future"}
          style={{left:x(i)+"%",top:y(i,j)+"%"}} disabled={locked||!available} onClick={()=>onPick(j)}
          aria-label={"Chặng "+(i+1)+" · "+roomName(node)+(node.kind==="hidden"?" "+(j+1):"")+(visited?" · Đã chọn":"")}>
          <span><Icon name={visited?"check":icons[node.kind]}/></span>{labels[node.kind]}
        </button>;
      }))}
    </div>
  </div>;
}

export function MiragePage(){
  const {content,campaign,transact,busy,progressionLocked,enterMirageRoom}=useGame();
  const router=useRouter();
  const params=useSearchParams();
  const selected=MIRAGE_DIFFICULTIES.find(d=>d.level===Number(params.get("level")))??MIRAGE_DIFFICULTIES[0];
  const [quit,setQuit]=useState(false);
  const state=campaign.mirage,run=state.run;
  const [now,setNow]=useState(()=>new Date());
  useEffect(()=>{
    const clock=window.setInterval(()=>setNow(new Date()),30000);
    return ()=>window.clearInterval(clock);
  },[]);
  if(!mirageUnlocked(campaign))return <main className="page mirage">
    <PageHeader title="Hầm Ngục Ảo Ảnh" back="/dungeon" subtitle="Chưa mở khóa"/>
    <section className="mirage-gate">
      <div className="mirage-intro">
        <span className="eyebrow">CÂU CHUYỆN LỮ HÀNH</span>
        <h2>Hoàn thành ba câu chuyện để mở cửa ngục</h2>
        {run&&<p>Chuyến đi đang dở đã được lưu. Bạn có thể tiếp tục sau khi mở khóa.</p>}
      </div>
      <div className="mirage-story-list">
        {INTRO_STORY_FINALS.map(final=>{
          const id=content.encounters[final].travelerStory;
          const done=campaign.claimedFirstClearRewards.includes(final);
          return <Link className="button" key={id} href={"/stories/"+id}>
            <strong>{content.characters[content.travelerStories[id].characterId].name}</strong>
            <span>{done?"Đã hoàn thành ✓":"Đến câu chuyện →"}</span>
          </Link>;
        })}
      </div>
    </section>
  </main>;
  const weekly=mirageWeek(state,now);
  const practice=weekly.remaining===0;
  const ready=!busy && !progressionLocked;
  if(!run){
    const gate="/dungeon/mirage?level="+selected.level;
    if(params.get("upgrades")==="1")return <StudyHall back={gate}/>;
    const hazard=mirageHazard(selected.level);
    const members=campaign.party.filter(Boolean).map((id:string)=>{
      const hero=resolveCharacter(content,campaign,id);
      return {hero,hp:hero.stats.maxHp,mp:hero.stats.maxMp};
    });
    return <main className="page mirage">
      <PageHeader title="Hầm Ngục Ảo Ảnh" back="/dungeon" subtitle="5 tầng · 25 chặng">
        <Link className="button mirage-dust" href={gate+"&upgrades=1"}><Icon name="prism"/> Nâng cấp · {fmt(state.dust)} Bụi Sao</Link>
        <Link className="button" href="/shop?tab=mirage">Đổi Ấn Gương →</Link>
      </PageHeader>
      <section className="mirage-gate">
        <div className="mirage-intro">
          <span className="eyebrow">ĐỘ KHÓ · CẤP QUÁI VÀ CẤP KHUYẾN NGHỊ</span>
          <h2>{selected.name} <small>Lv.{selected.level}</small></h2>
          <p>Thắng trùm tầng 5 sẽ dùng 1 vé. Thua hoặc rút lui giữ nguyên vé. Cả 7 độ khó dùng chung vé.</p>
          <div className="mirage-reward" aria-live="polite">
            <strong>{practice?"Luyện tập · Không nhận thưởng":"Thưởng vượt hầm"}</strong>
            {!practice&&<><MirageSeals amounts={selected.reward}/><strong className="mirage-dust"><Icon name="prism"/> {selected.dust} Bụi Sao</strong></>}
          </div>
          <div className="mirage-tickets">
            <Icon name="scroll"/> <strong>{weekly.remaining}/{WEEKLY_MIRAGE_TICKETS} vé nhận thưởng</strong>
            <small>Làm mới lúc 0h thứ Hai, giờ Việt Nam</small>
          </div>
        </div>
        {hazard&&<div className="mirage-danger" aria-live="polite">
          <strong>Biến cố nguy hiểm</strong> Các biến cố có thể tốn HP, MP hoặc Mảnh Gương. {hazard.description} Hiệu ứng phòng lặp lại mỗi {hazard.interval} vòng.
          {!!hazard.fatigue&&" Sau mỗi trận, mất "+hazard.fatigue+"% HP và MP tối đa trước khi hồi, HP còn ít nhất 1."}
          {state.studies.scout>0&&" La bàn hé lộ "+Math.min(hazard.fog,state.studies.scout)+" phòng mỗi tầng."}
        </div>}
        <div className="mirage-levels" role="group" aria-label="Chọn độ khó">
          {MIRAGE_DIFFICULTIES.map(d=><button key={d.level} aria-pressed={d===selected}
            onClick={()=>router.replace("/dungeon/mirage?level="+d.level,{scroll:false})}>
            <small>Lv.{d.level}</small><strong>{d.name}</strong>
          </button>)}
        </div>
      </section>
      <section className="mirage-prep">
        <div className="mirage-bar"><h2>Đội thám hiểm</h2><PartyLink className="button">Chỉnh đội hình</PartyLink></div>
        <PartyStrip members={members}/>
        <p>Đội hình và trang bị được chốt khi vào. HP và MP giữ qua từng phòng. Thua hoặc rút lui sẽ kết thúc chuyến đi.</p>
        <div className="mirage-bar">
          <small>{state.clears+" lần hoàn thành · Xa nhất "+state.best+"/"+totalSteps+" chặng"}</small>
          <button className="gold" disabled={!ready} onClick={()=>transact(c=>startMirage(c,content,crypto.getRandomValues(new Uint32Array(1))[0],selected.level),"")}>
            {practice?"Bắt đầu luyện tập":"Bắt đầu thám hiểm"} <Icon name="door"/>
          </button>
        </div>
        {practice&&<p className="warning">Đã hết vé nhận thưởng tuần này ở mọi độ khó. Bạn vẫn có thể luyện tập.</p>}
        {progressionLocked&&<p className="warning">Hãy kết thúc trận hoặc phiên thám hiểm đang diễn ra trước.</p>}
      </section>
    </main>;
  }
  const index=floorIndex(run),floor=FLOORS[index],col=stepIndex(run);
  const node=currentRoom(run),map=visibleMirageMap(run),supplies=mirageSupplies(run);
  const fatigue=mirageHazard(run.level)?.fatigue;
  async function enter(lane:number){
    if(await enterMirageRoom(lane))router.push("/battle");
  }
  return <main className="page mirage">
    <PageHeader title={floor.name} back="/dungeon" subtitle={"Hầm Ngục Ảo Ảnh · Tầng "+(index+1)+"/"+FLOORS.length+" · "+mirageDifficulty(run.level).name+" · Lv."+run.level}>
      <small>{practice?"Luyện tập · Hết vé":weekly.remaining+" vé nhận thưởng"}</small>
      <span className="mirage-shards"><Icon name="fragments"/> {run.shards} Mảnh Gương</span>
      {run.phase!=="battle"&&<button disabled={busy} onClick={()=>setQuit(true)}>Rút lui</button>}
    </PageHeader>
    <section className="mirage-route" data-floor={index}>
      <div className="mirage-bar">
        <span className="eyebrow">CHẶNG {col+1} / {MIRAGE_STEPS}</span>
        <span><Icon name="skull"/> {content.encounters[run.phase==="battle"&&col===MIRAGE_STEPS-1?node.encounter:floor.boss].name}</span>
      </div>
      <RouteMap run={run} map={map} onPick={enter} locked={!ready}/>
    </section>
    <section className="mirage-decisions" aria-live="polite">
      {run.phase==="battle"?<button className="gold" disabled={busy} onClick={()=>enter(run.lane)}>Tiếp tục trận đấu →</button>:run.phase==="map"?<>
        <h2>Chọn lối đi</h2>
        {!!fatigue&&run.path.length+1<totalSteps&&<small>Hao hụt sau trận · {fatigue}% HP và MP tối đa trước hồi phục.</small>}
        {map[col].some((room:any)=>room.kind==="hidden")&&<p className="muted">Chọn một lối mờ sương sẽ đưa đội vào phòng ngay.</p>}
        <div className="mirage-options">{map[col].map((room:any,j:number)=>reachable(run,j)&&
          <button key={j} disabled={!ready} onClick={()=>enter(j)}>
            <Icon name={icons[room.kind]}/><span><strong>{roomName(room)}{room.kind==="hidden"?" "+(j+1):""}</strong>
              <small>{room.encounter?content.encounters[room.encounter].name+" · "+(run.path.length+1===totalSteps?(practice?"Luyện tập":"Nhận Ấn Gương"):shardGain(run,room.kind)+" Mảnh Gương")
                :room.kind==="shop"?"Di vật "+supplies.relic+" mảnh · Thuốc "+supplies.potion+" mảnh":room.kind==="rest"?"Hồi sức, hồi sinh hoặc nhặt mảnh"
                :room.kind==="hidden"?"Chưa rõ điểm đến":Object.hasOwn(DANGERS,room.story)?"Nguy hiểm · Đổi HP, MP hoặc Mảnh Gương":"Chọn phần thưởng và cái giá phải trả"}</small>
              {room.encounter==="mirage_throne"&&<small>Không có điểm yếu hay kháng hệ. Vạn Kính Tan Vỡ được báo trước một vòng. Mỗi 4 vòng tăng 20% ATK và MAG, tối đa 100%, không thể xóa.</small>}
              {room.conditions&&<small className="mirage-forecast">{conditionText(content,room.conditions)} Lặp lại mỗi {room.conditions.interval} vòng.</small>}</span>
          </button>)}</div>
        {progressionLocked&&<p className="warning">Hãy kết thúc trận hoặc phiên thám hiểm khác trước khi đi tiếp.</p>}
      </>:<>
        <h2>{run.phase==="relic"?"Chọn một di vật":roomName(node)}</h2>
        <div className="mirage-options">{mirageChoices(run).map((option:any)=>
          <button key={option.id} disabled={busy||run.shards<(option.price??0)}
            onClick={()=>transact(c=>chooseMirage(c,option.id),"")}>
            <Icon name={relics[option.id]?"prism":icons[node.kind]}/>
            <span><strong>{option.title}</strong><small>{option.text}</small>
              {!!option.price&&<b>{option.price} Mảnh Gương</b>}</span>
          </button>)}</div>
      </>}
    </section>
    <PartyStrip members={run.members}/>
    <details className="mirage-collection" open={run.relics.length>0}>
      <summary>Di vật trong chuyến · {run.relics.length}</summary>
      <ul>{run.relics.map((id:string)=><li key={id}><strong>{relics[id][0]}</strong> {relics[id][1]}</li>)}</ul>
      {!run.relics.length&&<p>Thắng giao tranh để chọn di vật đầu tiên.</p>}
    </details>
    {quit&&<Modal title="Kết thúc chuyến đi?" onClose={()=>setQuit(false)} footer={<>
      <button onClick={()=>setQuit(false)}>Ở lại</button>
      <button className="danger" disabled={busy} onClick={async()=>{if(await transact(leaveMirage,"Đã rời hầm ngục."))setQuit(false);}}>Rút lui</button>
    </>}><p>Di vật và Mảnh Gương sẽ biến mất. Để giữ chuyến đi, dùng nút Trở về.</p></Modal>}
  </main>;
}
