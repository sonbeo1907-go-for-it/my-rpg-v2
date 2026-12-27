import { requireMirageAccess } from './story-gates.js';
import { normalizeStudies, studyBonus } from './mirage-studies.js';
import { DANGERS, dangerChoices, dangerStories, foggedRooms, mirageHazard, roomConditions } from './mirage-hazards.js';
import { seededRandom } from './random.js';
import { grantMirageSeals, mirageDifficulty, normalizeMirageWeek, sealWallet } from './mirage-rewards.js';
import { isValidParty } from './party.js';
import { assertOwnedParty } from './ownership.js';

export const FLOORS = [
  { name: 'Rừng Gương', fights: ['forest_patrol','goblin_cave','marsh_trail'], elites: ['wolf_pack','giant_boar_trial'], boss: 'giant_spider_lair' },
  { name: 'Hẻm Núi Vọng Âm', fights: ['bat_roost','flickering_woods','beetle_orchard'], elites: ['ogre_trial','giant_spider_lair'], boss: 'giant_pangolin_lair' },
  { name: 'Đỉnh Trời Nứt Vỡ', fights: ['wolf_pack','ogre_trial','giant_boar_trial'], elites: ['wyvern_trial_5','wyvern_trial_6'], boss: 'wyvern_trial_10' },
  { name: 'Thành Trì Đảo Ngược', fights: ['giant_spider_lair','giant_pangolin_lair','ogre_trial'], elites: ['wyvern_trial_1','wyvern_trial_4'], boss: 'wyvern_trial_9' },
  { name: 'Điện Gương Vô Tận', fights: ['wyvern_trial_1','wyvern_trial_2','wyvern_trial_3'], elites: ['wyvern_trial_8','wyvern_trial_9'], boss: 'mirage_throne' },
];
export const ROOM_NAMES = { fight:'Giao tranh', elite:'Tinh anh', boss:'Trùm tầng', event:'Biến cố', rest:'Nghỉ chân', shop:'Thương nhân' };
export const RELICS = {
  fang: ['Nanh sói bạc', 'ATK +25%.', { attack: .25 }],
  quill: ['Bút sao băng', 'MAG +25%.', { magic: .25 }],
  drum: ['Trống hành quân', 'ATK và MAG +15%.', { attack:.15, magic:.15 }],
  boots: ['Hài gió', 'SPD +25%.', { speed:.25 }],
  mail: ['Giáp vảy kính', 'DEF và RES +25%.', { defense:.25, resistance:.25 }],
  helm: ['Mũ kỵ binh', 'DEF +40%, ATK +10%.', { defense:.4, attack:.1 }],
  scarf: ['Khăn dệt sương', 'RES +40%, MAG +10%.', { resistance:.4, magic:.1 }],
  dawn: ['Sương mai', 'Sau mỗi chiến thắng, hồi 15% HP cho người còn đứng vững.'],
  well: ['Mạch nước ngầm', 'Sau mỗi chiến thắng, hồi 18% MP cho người còn đứng vững.'],
  aegis: ['Khiên bình minh', 'Đầu trận, mỗi đồng đội nhận khiên bằng 20% HP tối đa.'],
  crown: ['Vương miện vỡ', 'Đối đầu trùm tầng, tăng 35% ATK và MAG.'],
  bell: ['Chuông bạc', 'Gặp tinh anh hoặc trùm, tăng 20% SPD, DEF và RES.'],
  coin: ['Đồng xu hai mặt', 'Nhận thêm 15 Mảnh Gương sau mỗi trận thắng.'],
  ember: ['Than hồng', 'Mỗi người dưới 50% HP khi vào trận nhận thêm 40% ATK và MAG.'],
  thorn: ['Gai pha lê', 'ATK và MAG +35%, DEF và RES −15%.', { attack:.35, magic:.35, defense:-.15, resistance:-.15 }],
  wing: ['Lông chim ưng', 'SPD +15%, ATK và MAG +10%.', { speed:.15, attack:.1, magic:.1 }],
  edge: ['Gươm hoàng hôn', 'ATK +20%, SPD +10%.', { attack:.2, speed:.1 }],
  star: ['Sao dẫn đường', 'MAG +20%, SPD +10%.', { magic:.2, speed:.1 }],
  mirror: ['Phiến kính đôi', 'ATK, MAG, DEF và RES +10%.', { attack:.1, magic:.1, defense:.1, resistance:.1 }],
  cloak: ['Áo choàng dạ hành', 'SPD, DEF và RES +15%.', { speed:.15, defense:.15, resistance:.15 }],
  anvil: ['Đe đá cổ', 'ATK và DEF +20%.', { attack:.2, defense:.2 }],
  tome: ['Sách bọc bạc', 'MAG và RES +20%.', { magic:.2, resistance:.2 }],
  mist: ['Khói tím', 'Khi vào trận với ít hơn 50% MP, tăng ATK và MAG thêm 35%.'],
  chalice: ['Ly sương giá', 'Sau mỗi trận tinh anh hoặc trùm, hồi 30% HP và MP cho người còn đứng vững.'],
  lantern: ['Lồng đèn thủy tinh', 'Khi vào trận với đầy HP, nhận khiên bằng 30% HP tối đa.'],
  blade: ['Đao săn rồng', 'Trong trận tinh anh hoặc trùm, tăng ATK và MAG thêm 20%.'],
};
export const MIRAGE_STEPS = 5;
export const totalSteps = MIRAGE_STEPS * FLOORS.length;
export const emptyMirage = () => ({ run:null, clears:0, best:0, wallet:sealWallet(), weekly:null, dust:0, studies:{} });
export const floorIndex = run => Math.floor(run.path.length / MIRAGE_STEPS);
export const stepIndex = run => run.path.length % MIRAGE_STEPS;
export const isFight = node => Boolean(node?.encounter);
const validCount = n => Number.isSafeInteger(n) && n >= 0;
function check(ok) { if (!ok) throw Error('Lựa chọn không hợp lệ trong Hầm Ngục Ảo Ảnh.'); }
function shuffled(items, rand) {
  const result = [...items];
  for (let i=result.length-1;i>0;i--) {
    const j=Math.floor(rand()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

// Only the seed and visited lanes are saved. Looking ahead never advances combat RNG.
export function mirageMap(run, index = floorIndex(run)) {
  const floor = FLOORS[index], rand = seededRandom(run.seed + 73847 * index);
  const fights = shuffled(floor.fights,rand), elites = shuffled(floor.elites,rand);
  const fight = () => ({kind:'fight', encounter:fights.pop()});
  const elite = () => ({kind:'elite', encounter:elites.pop()});
  const events = shuffled(['altar','spring','toll'],rand);
  const dangers=mirageHazard(run.level)?dangerStories(run,index):[];
  const event = () => ({kind:'event', story:dangers.pop()??events.pop()});
  return [
    [fight()],
    shuffled([event(),fight()],rand),
    shuffled([elite(),fight(),rand() < .5 ? event() : elite()],rand),
    shuffled([{kind:'rest'},{kind:'shop'}],rand),
    [{kind:'boss', encounter:floor.boss}],
  ];
}
// Hide the actual room in both the map and the action list until its lane is chosen.
export function visibleMirageMap(run) {
  const floor=floorIndex(run), fog=foggedRooms(run,floor);
  return mirageMap(run).map((column,i)=>column.map((room,j)=>{
    if(fog.has(i+':'+j) && (i>stepIndex(run)||i===stepIndex(run)&&run.lane!==j))
      return {kind:'hidden'};
    return isFight(room)?{...room,conditions:roomConditions(run,floor,i,j,room.kind)}:room;
  }));
}
export function connected(from, to, column) {
  return column === 1 || column === 4 || (column === 2 ? to === from || to === from+1 : to === from || to === from-1);
}
export function reachable(run, lane) {
  const col=stepIndex(run);
  return validCount(lane) && Boolean(mirageMap(run)[col][lane]) && (col===0 || connected(run.path.at(-1),lane,col));
}
export function currentRoom(run) {
  // A battle already in progress keeps its original boss until settlement.
  if(run.path.length===totalSteps-1 && run.snapshot?.encounterId==='wyvern_trial_7')
    return {kind:'boss',encounter:run.snapshot.encounterId};
  return mirageMap(run)[stepIndex(run)][run.lane];
}
export function mirageOffers(run) {
  return shuffled(Object.keys(RELICS).filter(id=>!run.relics.includes(id)),
    seededRandom(run.seed + 8191 * run.path.length + run.lane * 1337)).slice(0,floorIndex(run)<studyBonus(run,'choice')?4:3);
}

export function newMirage(campaign, content, seed, resolve, level=20) {
  requireMirageAccess(campaign);
  mirageDifficulty(level);
  check(!campaign.mirage?.run && validCount(seed) && seed <= 0xffffffff);
  check(isValidParty(campaign.party,content.characters));
  assertOwnedParty(campaign);
  const members = campaign.party.filter(Boolean).map(id=>{
    const hero = resolve(content,campaign,id);
    return { hero, hp:hero.stats.maxHp, mp:hero.stats.maxMp };
  });
  const run = { seed, level, party:[...campaign.party], members, path:[], lane:null, phase:'map',
    studies:normalizeStudies(campaign.mirage?.studies), relics:[], shards:0, snapshot:null };
  run.shards=studyBonus(run,'purse');
  return { ...campaign, mirage:{ ...(campaign.mirage ?? emptyMirage()), run } };
}
export function selectMirageRoom(campaign, lane) {
  requireMirageAccess(campaign);
  const run = campaign.mirage.run;
  check(run?.phase==='map' && reachable(run,lane));
  const selected = { ...run, lane };
  selected.phase = isFight(currentRoom(selected)) ? 'battle' : 'choice';
  return { ...campaign, mirage:{ ...campaign.mirage, run:selected } };
}
function advance(state) {
  const {run} = state;
  run.path.push(run.lane);
  run.phase='map';
  run.lane=null;
  run.snapshot=null;
  state.best=Math.max(state.best,run.path.length);
}
function recover(run, hp, mp, revive=false) {
  for(const m of run.members) {
    if(!m.hp && !revive) continue;
    const stats=m.hero.stats;
    m.hp=Math.min(stats.maxHp,m.hp+Math.ceil(hp*stats.maxHp));
    m.mp=Math.min(stats.maxMp,m.mp+Math.ceil(mp*stats.maxMp));
  }
}
export function mirageSupplies(run){
  return { relic:45-studyBonus(run,'discount'), potion:20-studyBonus(run,'medicine'),
    camp:45+studyBonus(run,'camp'), tonic:30+studyBonus(run,'tonic'), search:40+studyBonus(run,'search') };
}
export function shardGain(run,kind){
  return (kind==='elite'?45:25)+(run.relics.includes('coin')?15:0)+studyBonus(run,'bounty');
}
export function mirageChoices(run) {
  const supplies=mirageSupplies(run);
  const node = currentRoom(run);
  const relics = (price=0) => mirageOffers(run).map(id=>({ id, title:RELICS[id][0], text:RELICS[id][1], price }));
  if(run.phase==='relic') return relics();
  if(run.phase!=='choice') return [];
  if(Object.hasOwn(DANGERS,node.story)) return dangerChoices(run,node.story);
  if(node.kind==='rest') return [
    {id:'camp', title:'Đốt lửa trại', text:'Hồi '+supplies.camp+'% HP và MP cho cả đội, kể cả người đã gục.'},
    {id:'search', title:'Tìm trong tro tàn', text:'Nhận '+supplies.search+' Mảnh Gương.'},
  ];
  if(node.kind==='shop') return [...relics(supplies.relic),
    {id:'tonic', title:'Thuốc hồi phục', text:'Hồi '+supplies.tonic+'% HP và MP, kể cả người đã gục.',price:supplies.potion},
    {id:'leave', title:'Rời quầy', text:'Giữ lại Mảnh Gương.'}];
  if(node.story==='altar') return [
    {id:'blood',title:'Chạm gương máu',text:'Đổi 20% HP tối đa mỗi người lấy một di vật tự chọn. HP không xuống dưới 1.'},
    {id:'search',title:'Nhặt mảnh vỡ',text:'Nhận '+supplies.search+' Mảnh Gương.'},
  ];
  if(node.story==='spring') return [
    {id:'spring',title:'Uống nước suối',text:'Đồng đội còn đứng vững hồi 20% HP và 50% MP.'},
    {id:'search',title:'Vớt tinh thể',text:'Nhận '+supplies.search+' Mảnh Gương.'},
  ];
  return [
    {id:'toll',title:'Đáp lời vọng âm',text:'Đổi 30% MP tối đa mỗi người lấy một di vật tự chọn.'},
    {id:'camp',title:'Ngủ dưới vòm đá',text:'Hồi '+supplies.camp+'% HP và MP, kể cả người đã gục.'},
  ];
}
export function chooseMirage(campaign, id) {
  requireMirageAccess(campaign);
  const state = structuredClone(campaign.mirage), run=state.run;
  check(run && ['choice','relic'].includes(run.phase));
  const choice = mirageChoices(run).find(c=>c.id===id);
  check(choice && run.shards >= (choice.price ?? 0));
  run.shards -= choice.price ?? 0;
  if(Object.hasOwn(RELICS,id)) run.relics.push(id);
  const supplies=mirageSupplies(run);
  if(id==='camp') recover(run,supplies.camp/100,supplies.camp/100,true);
  if(id==='tonic') recover(run,supplies.tonic/100,supplies.tonic/100,true);
  if(id==='spring') recover(run,.20,.50);
  if(id==='search') run.shards+=supplies.search;
  if(id==='drain') run.shards+=35;
  if(choice.hpCost || choice.mpCost){
    for(const m of run.members.filter(m=>m.hp>0)){
      m.hp=Math.max(1,m.hp-Math.ceil((choice.hpCost??0)*m.hero.stats.maxHp/100));
      m.mp=Math.max(0,m.mp-Math.ceil((choice.mpCost??0)*m.hero.stats.maxMp/100));
    }
    if(id==='burn'||id==='cross')run.phase='relic';
    else advance(state);
  } else if(id==='blood'||id==='toll'){
    for(const m of run.members.filter(m=>m.hp>0)){
      if(id==='blood') m.hp=Math.max(1,m.hp-Math.ceil(.2*m.hero.stats.maxHp));
      else m.mp=Math.max(0,m.mp-Math.ceil(.3*m.hero.stats.maxMp));
    }
    run.phase='relic';
  } else advance(state);
  return { ...campaign, mirage:state };
}

export function mirageBonuses(run, member, kind) {
  const modifiers = {};
  function add(stats) {
    for(const [key,n] of Object.entries(stats ?? {})) modifiers[key]=(modifiers[key]??0)+n;
  }
  for(const key of ['attack','magic','defense','resistance','speed']){
    if(studyBonus(run,key))modifiers[key]=studyBonus(run,key)/100;
  }
  for(const id of run.relics){
    add(RELICS[id][2]);
    if(id==='crown' && kind==='boss') add({ attack:.35, magic:.35 });
    if(id==='bell' && kind!=='fight') add({ speed:.2, defense:.2, resistance:.2 });
    if(id==='mist' && member.mp < member.hero.stats.maxMp/2) add({ attack:.35, magic:.35 });
    if(id==='blade' && kind!=='fight') add({ attack:.2, magic:.2 });
    if(id==='ember' && member.hp < member.hero.stats.maxHp/2) add({ attack:.4, magic:.4 });
  }
  const shield = run.relics.includes('aegis') && member.hp>0 ? Math.ceil(.2*member.hero.stats.maxHp) : 0;
  const extra = run.relics.includes('lantern') && member.hp===member.hero.stats.maxHp ? Math.ceil(.3*member.hp) : 0;
  const protection=member.hp>0?Math.ceil(studyBonus(run,'shield')*member.hero.stats.maxHp/100):0;
  return { ...member, modifiers, shield:shield+extra+protection };
}
export function leaveMirage(campaign) {
  check(campaign.mirage?.run);
  return { ...campaign, mirage:{...campaign.mirage, run:null} };
}

// Victory, reward receipt and room transition belong to one save operation.
export function resolveMirageRoom(campaign, battle, now=new Date()) {
  requireMirageAccess(campaign);
  const state = structuredClone(campaign.mirage), run=state.run;
  check(run?.phase==='battle' && battle.mirage?.seed===run.seed && battle.mirage.step===run.path.length
    && currentRoom(run).encounter===battle.encounterId && battle.outcome);
  if(battle.outcome!=='victory') return leaveMirage(campaign);
  for(const member of run.members){
    const actor=battle.actors.find(a=>a.team==='party' && a.id===member.hero.id);
    member.hp=Math.max(0,Math.min(member.hero.stats.maxHp,actor?.hp??0));
    member.mp=Math.max(0,Math.min(member.hero.stats.maxMp,actor?.mp??0));
  }
  // Attrition applies between battles, before relic and study recovery. It cannot KO or revive.
  const fatigue=mirageHazard(run.level)?.fatigue??0;
  if(fatigue && run.path.length+1<totalSteps) {
    for(const member of run.members.filter(m=>m.hp>0)){
      member.hp=Math.max(1,member.hp-Math.ceil(fatigue*member.hero.stats.maxHp/100));
      member.mp=Math.max(0,member.mp-Math.ceil(fatigue*member.hero.stats.maxMp/100));
    }
  }
  run.snapshot=null;
  run.shards += shardGain(run,currentRoom(run).kind);
  if(run.relics.includes('chalice') && currentRoom(run).kind!=='fight') recover(run,.3,.3);
  recover(run,((run.relics.includes('dawn')?15:0)+studyBonus(run,'heal'))/100,
    ((run.relics.includes('well')?18:0)+studyBonus(run,'mana'))/100);
  state.best=Math.max(state.best,run.path.length+1);
  if(run.path.length+1 < totalSteps){
    run.phase='relic';
    return { ...campaign, mirage:state };
  }
  grantMirageSeals(state,run.level,now);
  state.clears++;
  state.run=null;
  return { ...campaign, mirage:state };
}

export function normalizeMirage(input,content,campaign){
  if(input===undefined) return emptyMirage();
  check(input && validCount(input.best) && input.best<=totalSteps && validCount(input.clears));
  const state={best:input.best,clears:input.clears,wallet:sealWallet(input.wallet),weekly:normalizeMirageWeek(input.weekly),run:input.run};
  state.dust=input.dust===undefined?0:input.dust;
  check(validCount(state.dust));
  state.studies=normalizeStudies(input.studies);
  if(state.run===null) return state;
  // The original three floors used a fixed level sequence and had no level field.
  if(state.run && state.run.level===undefined && input.wallet===undefined) state.run={...state.run,level:50};
  mirageDifficulty(state.run?.level);
  const run=state.run={...state.run,studies:normalizeStudies(state.run.studies)};
  check(run && validCount(run.seed) && run.seed<=0xffffffff && validCount(run.shards)
    && isValidParty(run.party,content.characters) && Array.isArray(run.members)
    && run.members.length===run.party.filter(Boolean).length && Array.isArray(run.path)
    && run.path.length<totalSteps && Array.isArray(run.relics) && new Set(run.relics).size===run.relics.length
    && run.relics.every(id=>typeof id==='string' && Object.hasOwn(RELICS,id)));
  assertOwnedParty({...campaign,party:run.party});
  for(const [i,m] of run.members.entries()){
    check(m?.hero?.id===run.party.filter(Boolean)[i] && Number.isFinite(m.hp) && Number.isFinite(m.mp)
      && m.hp>=0 && m.mp>=0 && m.hp<=m.hero.stats?.maxHp && m.mp<=m.hero.stats?.maxMp
      && Array.isArray(m.hero.abilities) && m.hero.abilities.every(id=>Object.hasOwn(content.abilities,id)));
  }
  for(const [i,lane] of run.path.entries()) check(reachable({...run,path:run.path.slice(0,i)},lane));
  if(run.phase==='map') check(run.lane===null);
  else {
    check(reachable(run,run.lane));
    const node=currentRoom(run);
    check(run.phase==='battle' && isFight(node) || run.phase==='choice' && !isFight(node)
      || run.phase==='relic' && (isFight(node) || node.kind==='event'));
  }
  if(run.phase==='battle'){
    const s=run.snapshot;
    check(s?.encounterId===currentRoom(run).encounter && validCount(s.rngState));
    const b=JSON.parse(s.state);
    check(b.mirage?.seed===run.seed && b.mirage.step===run.path.length && !b.outcome
      && b.encounterId===s.encounterId && Array.isArray(b.actors) && !b.arena && !b.chronicle);
  } else check(run.snapshot===null);
  return state;
}
