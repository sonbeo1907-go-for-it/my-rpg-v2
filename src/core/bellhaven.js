import {grantStoryGearSlots} from './gear-slots.js';
import {seaActs,seaTitle,seaPapers} from '../../data/bellhaven.js';
export {seaActs,seaTitle};
export const seaNodes=seaActs.flatMap((act,index)=>act.nodes.map(node=>({...node,act:index})));
const find=id=>seaNodes.find(n=>n.id===id);
export const seaEncounter=id=>find(id)?.kind==='combat';
export const seaOpen=c=>c.storyFlags.includes('blair.end') &&
  (c.storyFlags.includes('east_campaign_completed')||c.claimedFirstClearRewards.includes('east_ke_08'));

// All facts acquired at a step live under that step's prefix. The archive is
// append-only and deliberately never consulted to authorize a deduction.
const prefix=id=>'bh.run.'+id+'.';
const has=(c,flag)=>c.storyFlags.includes(flag);
const add=(c,flag)=>{if(!has(c,flag))c.storyFlags.push(flag);};
export const filed=(c,id)=>has(c,prefix(id)+'done');
export const readBefore=(c,id)=>has(c,'bh.read.'+id);
export const finishedOnce=c=>readBefore(c,'shore')||readBefore(c,'foam');
export function choice(c,id){
  const key=prefix(id)+'choice.';
  return c.storyFlags.find(s=>s.startsWith(key))?.slice(key.length);
}
export function seaDrawer(c){
  if(!seaOpen(c)||!finishedOnce(c))return [];
  return seaPapers.slice(0,readBefore(c,'shore')?2:1).map((paper,i)=>({...paper,milestone:'sea'+i}));
}
export const decision=n=>['talk','hearing','timeline'].includes(n.kind);
export function conclusion(c){
  if(choice(c,'lift')!=='split')return 'foam';
  if(choice(c,'order')!=='deliberate'||choice(c,'clock')!=='aligned')return 'foam';
  if(choice(c,'keeper')==='suspect'&&choice(c,'meal')!=='motor')return 'foam';
  return 'shore';
}
export function seaRoute(c){
  return seaNodes.filter(n=>!n.when||Object.entries(n.when).every(([key,values])=>
    values.includes(key==='outcome'?conclusion(c):choice(c,key))));
}
export const seaCurrent=c=>seaRoute(c).find(n=>!filed(c,n.id));
export function seaBattleAvailable(c,id){
  if(!seaOpen(c)||!seaEncounter(id))return false;
  const route=seaRoute(c),index=route.findIndex(n=>n.id===id);
  return index>=0&&route.slice(0,index).every(n=>filed(c,n.id));
}
const variant=(c,n)=>n.id==='bh_leviathan'?'.'+choice(c,'relay'):'';
export const canSkipFight=(c,n)=>n.kind==='combat'&&has(c,'bh.win.'+n.id+variant(c,n));
export const valveKey=c=>choice(c,'relay')==='engineer';

const papers=[
  ...seaNodes.flatMap(n=>(n.clues??[]).map(q=>({...q,node:n.id}))),
  ...seaNodes.flatMap(n=>(n.questions??[]).map(q=>({id:q.key,node:n.id,title:q.proof,detail:q.detail,object:'sheet'}))),
  ...['copy','key','apology'].map(id=>({id,node:id,title:find(id).title,detail:find(id).pages[0],object:'note'})),
  {id:'signal',node:'signs',title:'Quy ước của thợ lặn',object:'book',detail:'Hai ngắn, một dài báo khoang có người. Nắm tay giữ phanh, xòe tay nhả phanh. Chỉ vào mặt thép trơn để phân biệt với khoang hàn.'}
];
export const evidence=(c,archive=false)=>papers.filter(p=>has(c,archive?'bh.collection.'+p.id:prefix(p.node)+'clue.'+p.id));
const recordPaper=(c,node,id)=>{
  add(c,prefix(node)+'clue.'+id);
  add(c,'bh.collection.'+id);
};
function complete(c,node){
  add(c,prefix(node.id)+'done');
  add(c,'bh.read.'+node.id);
  if(node.kind==='combat')add(c,'bh.win.'+node.id+variant(c,node));
  if(node.id==='signs')recordPaper(c,node.id,'signal');
  if(['copy','key','apology'].includes(node.id))recordPaper(c,node.id,node.id);
  if(['shore','foam'].includes(node.id)){
    const page=endingIntro(c);
    add(c,'bh.ending.'+page.key);
  }
}
export function seaVictory(c,id){
  if(!seaBattleAvailable(c,id))throw Error('Chưa mở trận đấu này ở Bellhaven.');
  if(!filed(c,id))complete(c,find(id));
}
export const offeredProof=(c,node)=>evidence(c).filter(item=>node.answers.some(a=>a.proof.includes(item.id)));
export function validateDecision(c,node,input){
  if(node.kind==='talk'){
    if(!node.questions.some(q=>q.key===input.choice))throw Error('Hãy hỏi trước khi ghi lời đáp.');
  }else if(node.kind==='hearing'){
    const a=node.answers.find(a=>a.key===input.choice);
    if(!a||input.reason!==a.key||!a.proof.includes(input.proof)||!offeredProof(c,node).some(q=>q.id===input.proof))
      throw Error('Lập luận chưa giải thích được vật chứng này. Hãy đối chiếu lại.');
  }else if(node.kind==='timeline'){
    const keys=node.events.map(([key])=>key);
    if(!Array.isArray(input.order)||input.order.length!==keys.length||!keys.every(k=>input.order.includes(k)))
      throw Error('Hãy đặt đủ bốn sự kiện.');
    if(![keys.join('-'),'rescue-fall-boat-lit','rescue-boat-fall-lit'].includes(input.order.join('-')))
      throw Error('Giờ trên vé phà, lời bà bếp và lần thấy ông bên đèn đều theo giờ cảng.');
  }
}
export function recordSeaStep(c,id,input={},content){
  const node=seaCurrent(c);
  if(!seaOpen(c)||!node||node.id!==id)throw Error('Hãy kiểm tra lại trang đang viết.');
  if(decision(node))validateDecision(c,node,input);
  const next=structuredClone(c);
  const setChoice=value=>add(next,prefix(id)+'choice.'+value);
  if(node.kind==='search'){
    const clue=node.clues.find(q=>q.id===input.clue);
    if(!clue||!['low','high'].includes(input.tide)||!['both',input.tide].includes(clue.tide))throw Error('Không thấy vật này ở mực nước hiện tại.');
    recordPaper(next,id,clue.id);
    if(node.clues.some(q=>!has(next,prefix(id)+'clue.'+q.id)))return next;
  }else if(node.kind==='talk'){
    setChoice(input.choice);
    recordPaper(next,id,input.choice);
  }else if(node.kind==='hearing'){
    setChoice(input.choice);
    add(next,prefix(id)+'proof.'+input.proof);
  }else if(node.kind==='timeline'){
    const keys=node.events.map(([key])=>key);
    const sequence=input.order.join('-');
    setChoice(sequence===keys.join('-')?'aligned':'late');
    add(next,prefix(id)+'time.'+sequence);
  }else if(node.kind==='combat'&&!canSkipFight(c,node))throw Error('Phải thắng trận trong cùng điều kiện trước.');
  complete(next,node);
  if(content && node.kind==='story')grantStoryGearSlots(next,content,'blair');
  return next;
}
export function rewrite(c,id){
  if(!seaOpen(c)||!finishedOnce(c)||!seaRoute(c).some(n=>n.id===id&&decision(n)&&filed(c,id)))
    throw Error('Không thể viết lại từ trang này.');
  const next=structuredClone(c);
  const reset=seaNodes.slice(seaNodes.indexOf(find(id))).map(n=>prefix(n.id));
  next.storyFlags=next.storyFlags.filter(s=>!reset.some(key=>s.startsWith(key)));
  return next;
}
const intros={
  rescued:'Blair đặt bản xác nhận trước mặt người chỉ huy. Kit chèn phanh khoang trơn. Từ sau lớp kính, bàn tay Morskaya vẫn nắm chặt. Tôi đợi cho đến khi năm ngón tay ấy mở ra.',
  lever:'Tôi kéo cần theo bản vẽ. Khoang trơn nổi lên. Tờ sơ đồ đóng khung có trước lần người ta thay hai ròng rọc. Chính tay tôi đã đẩy khoang hàn xuống nước.',
  delayed:'Xuồng mắc vào hàng cọc gãy. Chúng tôi giữ phanh được cả hai khoang, nhưng không cách nào giữ nước bên ngoài.',
  warrant:'Rusk chìa ra bản kết luận có chữ ký của tôi. Không ai cho chúng tôi đến gần phanh phụ. Người ta kéo khoang trơn lên trước.',
  time:'Tôi đã xếp tiếng chuông sau lúc vớt người. Lời khai ngoại phạm của Rusk còn nguyên giá trị. Trong lúc kị sĩ đi tìm người soát vé, cửa nước đã vỡ.',
  custody:'Người giữ chìa khóa không chịu nghe một người đang bị tạm giữ. Tôi tìm dải giấy trực để chứng minh lời cô. Chỉ còn một mẩu ướt sũng trong túi.'
};
export function endingIntro(c){
  const key=conclusion(c)==='shore'?'rescued':choice(c,'lift')==='left'?'lever':choice(c,'lift')==='wait'?'delayed':
    choice(c,'order')!=='deliberate'?'warrant':choice(c,'clock')!=='aligned'?'time':'custody';
  return {key,text:intros[key]};
}
export const savedEndings=c=>Object.entries(intros).filter(([key])=>has(c,'bh.ending.'+key))
  .map(([key,text])=>{const node=find(key==='rescued'?'shore':'foam');return {...node,variant:key,pages:[text,...node.pages]};});
export function report(c,node){
  if(!filed(c,node.id))return '';
  const selected=choice(c,node.id);
  if(node.kind==='talk')return node.questions.find(q=>q.key===selected)?.reply;
  if(node.kind==='timeline'){
    const key=prefix(node.id)+'time.';
    return c.storyFlags.find(f=>f.startsWith(key))?.slice(key.length).split('-').map(id=>node.events.find(e=>e[0]===id)?.[1]).join(' → ');
  }
  const a=node.answers?.find(a=>a.key===selected);
  if(!a)return '';
  const paper=evidence(c).find(q=>has(c,prefix(node.id)+'proof.'+q.id));
  return [a.claim,paper?.title,a.reason,a.result].join('\n\n');
}
