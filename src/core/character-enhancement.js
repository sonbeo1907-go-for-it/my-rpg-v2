import {exclusiveRollRange} from './blacksmith-rules.js';

export const ENHANCEMENT_LEVEL = 60;
export const ENHANCEMENT_LINES = 4;
export const ENHANCEMENT_MAX_LOCKS = 2;
const stats = ['maxHp','maxMp','attack','magic','defense','resistance'];

export const ENHANCEMENT_TYPES = [
  ...stats.map(stat=>({id:stat+'_flat',kind:'flat',stat})),
  ...stats.map(stat=>({id:stat+'_percent',kind:'percent',stat,
    min:stat==='maxHp'||stat==='maxMp'?15:10,max:stat==='maxHp'||stat==='maxMp'?30:20})),
  {id:'mp_regen',kind:'special',min:3,max:5,label:'Hồi MP đầu Lượt Chính'},
  {id:'crit_chance',kind:'special',min:6,max:12,label:'Tỷ lệ Bạo Kích'},
  {id:'crit_damage',kind:'special',min:12,max:24,label:'Sát thương Bạo Kích'},
];
const types = Object.fromEntries(ENHANCEMENT_TYPES.map(type=>[type.id,type]));
const record = value => Boolean(value && typeof value==='object' && !Array.isArray(value));

export function enhancementRange(content,id){
  if(!Object.hasOwn(types,id))throw Error('Loại chỉ số tăng cường không hợp lệ.');
  const type=types[id];
  return type.kind==='flat' ? exclusiveRollRange(content,type.stat) : {min:type.min,max:type.max};
}

export function enhancementCost(lockedCount=0){
  if(!Number.isInteger(lockedCount)||lockedCount<0||lockedCount>ENHANCEMENT_MAX_LOCKS)throw Error('Chỉ khóa được tối đa hai dòng.');
  return 15+5*lockedCount;
}

function validLocks(slots){
  return Array.isArray(slots)&&slots.length<=ENHANCEMENT_MAX_LOCKS&&new Set(slots).size===slots.length&&
    slots.every(index=>Number.isInteger(index)&&index>=0&&index<ENHANCEMENT_LINES);
}

function normalizeLines(content,lines){
  if(!Array.isArray(lines)||lines.length!==ENHANCEMENT_LINES)throw Error('Cần đúng bốn dòng chỉ số tăng cường.');
  const seen=new Set();
  return lines.map(line=>{
    if(!record(line)||typeof line.id!=='string'||seen.has(line.id))throw Error('Dòng chỉ số tăng cường không hợp lệ hoặc bị trùng.');
    const {min,max}=enhancementRange(content,line.id);
    if(!Number.isInteger(line.value)||line.value<min||line.value>max)throw Error('Giá trị chỉ số tăng cường ngoài khoảng cho phép.');
    seen.add(line.id);
    return {id:line.id,value:line.value};
  });
}

export function normalizeEnhancement(content,level,state){
  if(state===undefined)return undefined;
  if(!record(state)||level<ENHANCEMENT_LEVEL)throw Error('Sức Mạnh Tăng Cường yêu cầu Level '+ENHANCEMENT_LEVEL+'.');
  const lines=normalizeLines(content,state.lines);
  if(state.pending===null)return {lines,pending:null};
  if(!record(state.pending)||!validLocks(state.pending.lockedSlots))throw Error('Kết quả tái rèn tăng cường không hợp lệ.');
  const candidate=normalizeLines(content,state.pending.lines);
  const lockedSlots=[...state.pending.lockedSlots];
  if(lockedSlots.some(index=>candidate[index].id!==lines[index].id||candidate[index].value!==lines[index].value))
    throw Error('Dòng chỉ số đã khóa phải giữ nguyên.');
  return {lines,pending:{lines:candidate,lockedSlots}};
}

function rollInteger(min,max,random){
  const value=random();
  if(!Number.isFinite(value)||value<0||value>=1)throw Error('Nguồn tạo chỉ số không hợp lệ.');
  return min+Math.floor(value*(max-min+1));
}

function rollLines(content,random,current=[],lockedSlots=[]){
  const lockedTypes=new Set(lockedSlots.map(index=>current[index].id));
  const pool=ENHANCEMENT_TYPES.filter(type=>!lockedTypes.has(type.id));
  return Array.from({length:ENHANCEMENT_LINES},(_,index)=>{
    if(lockedSlots.includes(index))return {...current[index]};
    const [{id}]=pool.splice(rollInteger(0,pool.length-1,random),1);
    const {min,max}=enhancementRange(content,id);
    return {id,value:rollInteger(min,max,random)};
  });
}

function editableCharacter(campaign,id,battleActive){
  if(battleActive||campaign.arenaProgress?.pending||campaign.chronicles?.activeSession)
    throw Error('Hãy kết thúc trận hoặc chuyến đi trước khi thay đổi Sức Mạnh Tăng Cường.');
  if(!campaign.unlockedCharacterIds.includes(id))throw Error('Chưa sở hữu nhân vật này.');
  const character=campaign.characters[id];
  if(!character||character.level<ENHANCEMENT_LEVEL)throw Error('Sức Mạnh Tăng Cường yêu cầu Level '+ENHANCEMENT_LEVEL+'.');
  return character;
}

function updateEnhancement(campaign,id,enhancement,cost=0){
  return {
    ...campaign,
    recruitmentShards:campaign.recruitmentShards-cost,
    characters:{...campaign.characters,[id]:{...campaign.characters[id],enhancement}},
  };
}

export function activateEnhancement(campaign,content,id,{battleActive=false,random=Math.random}={}){
  const character=editableCharacter(campaign,id,battleActive),cost=enhancementCost();
  if(character.enhancement)throw Error('Nhân vật đã kích hoạt Sức Mạnh Tăng Cường.');
  if(campaign.recruitmentShards<cost)throw Error('Không đủ Pure Prisma.');
  return updateEnhancement(campaign,id,{lines:rollLines(content,random),pending:null},cost);
}

export function reforgeEnhancement(campaign,content,id,lockedSlots,{battleActive=false,random=Math.random}={}){
  const character=editableCharacter(campaign,id,battleActive),state=character.enhancement;
  if(!state)throw Error('Hãy kích hoạt Sức Mạnh Tăng Cường trước.');
  if(state.pending)throw Error('Hãy chọn kết quả đang chờ trước khi tái rèn.');
  if(!validLocks(lockedSlots))throw Error('Danh sách dòng khóa không hợp lệ.');
  const cost=enhancementCost(lockedSlots.length);
  if(campaign.recruitmentShards<cost)throw Error('Không đủ Pure Prisma.');
  const lines=rollLines(content,random,state.lines,lockedSlots);
  return updateEnhancement(campaign,id,{lines:state.lines,pending:{lines,lockedSlots:[...lockedSlots]}},cost);
}

export function chooseEnhancement(campaign,id,accept,{battleActive=false}={}){
  const character=editableCharacter(campaign,id,battleActive),state=character.enhancement;
  if(!state?.pending)throw Error('Không có kết quả tái rèn đang chờ.');
  if(typeof accept!=='boolean')throw Error('Lựa chọn kết quả tái rèn không hợp lệ.');
  return updateEnhancement(campaign,id,{lines:accept?state.pending.lines:state.lines,pending:null});
}

export function enhancementBonuses(state){
  const flat={},percent={},special={};
  for(const {id,value} of state.enhancement?.lines??[]){
    const type=types[id];
    if(type.kind==='flat')flat[type.stat]=value;
    else if(type.kind==='percent')percent[type.stat]=value/100;
    else special[type.id]=value/100;
  }
  return {flat,percent,special};
}
