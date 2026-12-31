import {seaEncounter,seaBattleAvailable,seaVictory,seaDrawer} from './bellhaven.js';
import { gearSlotCapacity, grantStoryGearSlots } from './gear-slots.js';
import { unlockCharacter } from './ownership.js';
import { prologue, cinderella, reopened, comparisons, loosePapers } from '../../data/blair-cases.js';

export const blairBooks = [prologue, cinderella];
export {reopened,comparisons};
export {enlargements} from '../../data/blair-cases.js';
const nodes = [...blairBooks.flatMap(book => book.nodes), ...reopened];
const flag = id => 'blair.' + id;
// Earlier saves went straight to the ball. Keep the added fitting replayable without relocking the case.
export const onFile = (campaign, id) => campaign.storyFlags.includes(flag(id))
  || (id === 'dress' && campaign.storyFlags.includes(flag('ball')));
export const caseEvidence = book => book.nodes.flatMap(node => node.clues ?? []);
export const deskOpen = c => c.claimedFirstClearRewards.includes('east_ke_08') || c.storyFlags.includes('east_campaign_completed');
// Existing saves already record the endings. Never derive access to the sealed file from this list.
export const drawerPapers = campaign => onFile(campaign,'end')
  ? [...loosePapers.filter(paper=>onFile(campaign,paper.milestone)),...seaDrawer(campaign)]
  : [];

export function drawerRewardMessage(campaign, content, item) {
  const saved = 'Đã cất ' + item + ' vào ngăn tủ.';
  return gearSlotCapacity(campaign, content, 'blair') < content.economy.default.maxGearSlots
    ? saved + ' Blair mở thêm 1 ô trang bị.' : saved;
}

export function caseAvailable(c, id) {
  if(seaEncounter(id))return seaBattleAvailable(c,id);
  const index = nodes.findIndex(node => node.id === id);
  return index >= 0 && deskOpen(c) && nodes.slice(0,index).every(n => onFile(c,n.id));
}

function record(campaign, id) {
  const next = structuredClone(campaign);
  next.storyFlags.push(flag(id));
  return next;
}

export function fileCaseAction(campaign, content, id, input = {}) {
  const node = nodes.find(n => n.id === id);
  if (!node || !caseAvailable(campaign,id) || node.kind === 'combat')
    throw Error('Chưa thể khép lại phần hồ sơ này.');
  if (node.kind === 'deduction') {
    const found = caseEvidence(cinderella).filter(item => onFile(campaign,item.id));
    if (!node.questions.every(([,answer],i) => found.some(item => item.id === answer) && input.answers?.[i] === answer))
      throw Error('Lời giải chưa khớp với vật chứng. Hãy đối chiếu lại.');
  }
  if (onFile(campaign,id)) return campaign;
  if (node.kind === 'arrange') {
    const row=comparisons.find(r=>r.id===input.row);
    if (!row || !Array.isArray(input.items) || row.keys.length!==input.items.length ||
        !row.keys.every(key=>onFile(campaign,key)&&input.items.includes(key))) throw Error('Cần kiểm tra lại bản đối chiếu.');
    if(onFile(campaign,row.id))return campaign;
    const next=record(campaign,row.id);
    if(comparisons.every(r=>onFile(next,r.id)))next.storyFlags.push(flag(id));
    return next;
  }
  if (node.kind === 'search') {
    if (!node.clues.some(item => item.id === input.clue)) throw Error('Vật chứng không thuộc hiện trường này.');
    if (onFile(campaign,input.clue)) return campaign;
    const next = record(campaign,input.clue);
    if (node.clues.every(item => onFile(next,item.id))) next.storyFlags.push(flag(id));
    return next;
  }
  const next = record(campaign,id);
  if(id==='review')next.storyFlags.push(flag('invoice'));
  if (node === prologue.nodes.at(-1)) unlockCharacter(next,content,'blair');
  grantStoryGearSlots(next,content,'blair');
  return next;
}

export function recordCaseVictory(campaign, id) {
  if(seaEncounter(id))return seaVictory(campaign,id);
  if (!caseAvailable(campaign,id) || !nodes.some(node => node.id === id && node.kind === 'combat'))
    throw Error('Chưa mở trận chiến trong hồ sơ này.');
  if (!onFile(campaign,id)) campaign.storyFlags.push(flag(id));
}
