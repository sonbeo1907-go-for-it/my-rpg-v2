import {readFile,writeFile} from 'node:fs/promises';
import {loadContent} from './load-content.mjs';
import {ELEMENT_NAMES} from '../src/core/content.js';
import {affiliationLabel,STAT_LABELS} from '../src/core/catalog.js';

const content=await loadContent();
const all=Object.values(content.characters);
const named=all.filter(actor=>!actor.filler).sort((a,b)=>a.releaseId-b.releaseId);
const common=all.filter(actor=>actor.filler);
const banner=content.banners.standard;
const starters=content.economy.default.starterCharacters;
const sources=actor=>[
  starters.includes(actor.id)&&'Khởi đầu',
  (actor.filler||banner.standardDrawPool.includes(actor.id))&&'Cơ Bản',
  (actor.filler||banner.characterPool.includes(actor.id)&&!starters.includes(actor.id))&&'Nhân Vật',
  banner.characterPool.includes(actor.id)&&!starters.includes(actor.id)&&'Vé',
].filter(Boolean).join(', ')||'—';

function catalog(actors){
  const columns=['ID','Tên','Hệ','Vai trò',...Object.values(STAT_LABELS),'Nguồn'];
  const rows=actors.map(actor=>[
    '`'+actor.id+'`',actor.name,ELEMENT_NAMES[actor.element],actor.role,
    ...Object.keys(STAT_LABELS).map(key=>actor.stats[key]),sources(actor),
  ]);
  return [columns,columns.map(()=>'---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n');
}

const groups=Map.groupBy(all,actor=>actor.affiliation??'');
const affiliations=[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([key,members])=>{
  const names=members.filter(a=>!a.filler).map(a=>a.name).sort((a,b)=>a.localeCompare(b,'vi'));
  const fillers=members.filter(a=>a.filler);
  if(fillers.length)names.push('[Nhân vật phổ thông](CHARACTER_CATALOG.md) · '+new Set(fillers.map(a=>a.title)).size+' nghề, '+fillers.length+' biến thể');
  return ['`'+(key||'—')+'`',affiliationLabel(key)||'Chưa gắn phe',members.length,names.join(', ')];
});

async function refresh(file,section){
  const path=new URL('../docs/'+file+'.md',import.meta.url);
  const old=(await readFile(path,'utf8')).replaceAll('\r\n','\n');
  const region=/<!-- roster:start -->[\s\S]*?<!-- roster:end -->/;
  if(!region.test(old))throw Error('Thiếu vùng dữ liệu trong '+file);
  const updated=old.replace(region,()=>'<!-- roster:start -->\n'+section+'\n<!-- roster:end -->');
  if(updated!==old)await writeFile(path,updated);
}

await refresh('CHARACTER_CATALOG',[
  '## Nhân vật có tên ('+named.length+')',catalog(named),
  '## Nhân vật phổ thông ('+common.length+')',catalog(common),
].join('\n\n'));
await refresh('AFFILIATIONS',[
  '| Mã phe | Tên hiển thị | Số lượng | Thành viên |',
  '| --- | --- | ---: | --- |',
  ...affiliations.map(row=>'| '+row.join(' | ')+' |'),
].join('\n'));
