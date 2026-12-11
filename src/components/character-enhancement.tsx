"use client";

import {useState} from 'react';
import {ENHANCEMENT_LEVEL,ENHANCEMENT_LINES,ENHANCEMENT_MAX_LOCKS,ENHANCEMENT_TYPES,enhancementCost,enhancementRange} from '../core/character-enhancement.js';
import {STAT_LABELS} from '../core/catalog.js';
import {useGame} from '../runtime/game-context';
import {CurrencyAmount} from './ui';

type Line = {id:string;value:number};

function lineLabel(type:(typeof ENHANCEMENT_TYPES)[number]){
  if('stat' in type){
    const label=(STAT_LABELS as Record<string,string>)[type.stat];
    return type.kind==='flat'?label+' căn bản':label+(type.stat==='maxHp'||type.stat==='maxMp'?' tối đa':'');
  }
  return type.label;
}

function LineValue({line,locked=false}:{line:Line;locked?:boolean}){
  const type=ENHANCEMENT_TYPES.find(type=>type.id===line.id)!;
  return <span className="enhancement-line">
    <span>{lineLabel(type)}{locked&&<small>Đã khóa</small>}</span>
    <strong>+{line.value}{type.kind!=='flat'?'%':''}</strong>
  </span>;
}

export function CharacterEnhancement({id}:{id:string}){
  const {content,campaign,busy,progressionLocked,activateCharacterEnhancement,reforgeCharacterEnhancement,chooseCharacterEnhancement}=useGame();
  const [lockedSlots,setLockedSlots]=useState<number[]>([]);
  const character=campaign.characters[id];
  const owned=campaign.unlockedCharacterIds.includes(id);
  const available=owned&&character.level>=ENHANCEMENT_LEVEL;
  const state=character.enhancement as {lines:Line[];pending:null|{lines:Line[];lockedSlots:number[]}}|undefined;
  const pending=state?.pending;
  const locks=pending?.lockedSlots??lockedSlots;
  const cost=enhancementCost(state?locks.length:0);
  const canPay=campaign.recruitmentShards>=cost;
  const readOnly=busy||progressionLocked;
  const choose=async(accept:boolean)=>{
    if(await chooseCharacterEnhancement(id,accept))setLockedSlots([...locks]);
  };

  return <section className="panel character-enhancement" aria-labelledby="character-enhancement-heading" data-ui>
    <header className="enhancement-heading">
      <div>
        <h2 id="character-enhancement-heading">Sức Mạnh Tăng Cường</h2>
        <p>{!available?'Mở ở Level '+ENHANCEMENT_LEVEL:pending?'Chọn bộ chỉ số để sử dụng':state?'Bộ chỉ số đang dùng':'Nhận '+ENHANCEMENT_LINES+' dòng chỉ số vĩnh viễn cho nhân vật này'}</p>
      </div>
      {available&&<div className="enhancement-balance"><small>Số dư</small><CurrencyAmount kind="pure" amount={campaign.recruitmentShards}/></div>}
    </header>
    {state&&<table className="enhancement-table">
      <thead><tr><th scope="col">Hiện tại</th>{pending?<th scope="col">Kết quả mới</th>:<th scope="col" className="enhancement-lock-heading">Khóa {locks.length}/{ENHANCEMENT_MAX_LOCKS}</th>}</tr></thead>
      <tbody>{state.lines.map((line,index)=>{
        const isLocked=locks.includes(index);
        return <tr key={index}>
          <td><LineValue line={line} locked={Boolean(pending&&isLocked)}/></td>
          {pending?<td className="enhancement-candidate"><LineValue line={pending.lines[index]}/></td>:<td className="enhancement-lock-cell">
            <button type="button" aria-label={(isLocked?'Mở khóa ':'Khóa ')+lineLabel(ENHANCEMENT_TYPES.find(type=>type.id===line.id)!)}
              aria-pressed={isLocked} disabled={readOnly||(!isLocked&&locks.length>=ENHANCEMENT_MAX_LOCKS)}
              onClick={()=>setLockedSlots(current=>isLocked?current.filter(slot=>slot!==index):[...current,index])}>
              {isLocked?'Đã khóa':'Khóa'}
            </button>
          </td>}
        </tr>;
      })}</tbody>
    </table>}
    {available&&<div className="enhancement-actions">
      <p aria-live="polite">{progressionLocked?'Kết thúc trận để thay đổi chỉ số.':pending?'Kết quả đã lưu. Chỉ số mới có hiệu lực khi bạn chấp nhận.':!canPay?'Không đủ Pure Prisma.':state?'Dòng đã khóa giữ nguyên loại và giá trị.':'Chỉ số áp dụng riêng cho nhân vật này.'}</p>
      {pending?<div className="enhancement-decision">
        <button type="button" disabled={readOnly} onClick={()=>choose(false)}>Giữ kết quả cũ</button>
        <button type="button" className="gold" disabled={readOnly} onClick={()=>choose(true)}>Chấp nhận kết quả mới</button>
      </div>:<button type="button" className="gold enhancement-roll" disabled={readOnly||!canPay}
        onClick={()=>state?reforgeCharacterEnhancement(id,lockedSlots):activateCharacterEnhancement(id)}>
        {state?'Tái rèn':'Kích hoạt'} <span aria-hidden="true">·</span> <CurrencyAmount kind="pure" amount={cost}/>
      </button>}
    </div>}
    {available&&<details className="enhancement-ranges">
      <summary>Khoảng giá trị của 15 dòng chỉ số</summary>
      <p>Hồi MP theo MP tối đa hiện tại ở đầu Lượt Chính. Giữ kết quả cũ vẫn tốn phí tái rèn.</p>
      <dl>{ENHANCEMENT_TYPES.map(type=>{
        const {min,max}=enhancementRange(content,type.id);
        const suffix=type.kind==='flat'?'':'%';
        return <div key={type.id}><dt>{lineLabel(type)}</dt><dd>{min}{suffix}–{max}{suffix}</dd></div>;
      })}</dl>
    </details>}
  </section>;
}
