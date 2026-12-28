import { unlockCharacter } from './ownership.js';
import { prologue, cinderella } from '../../data/blair-cases.js';

export const blairBooks = [prologue, cinderella];
const nodes = blairBooks.flatMap(book => book.nodes);
const flag = id => 'blair.' + id;
// Earlier saves went straight to the ball. Keep the added fitting replayable without relocking the case.
export const onFile = (campaign, id) => campaign.storyFlags.includes(flag(id))
  || (id === 'dress' && campaign.storyFlags.includes(flag('ball')));
export const caseEvidence = book => book.nodes.flatMap(node => node.clues ?? []);
export const deskOpen = c => c.claimedFirstClearRewards.includes('east_ke_08') || c.storyFlags.includes('east_campaign_completed');
export function caseAvailable(c, id) {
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
  if (node.kind === 'search') {
    if (!node.clues.some(item => item.id === input.clue)) throw Error('Vật chứng không thuộc hiện trường này.');
    if (onFile(campaign,input.clue)) return campaign;
    const next = record(campaign,input.clue);
    if (node.clues.every(item => onFile(next,item.id))) next.storyFlags.push(flag(id));
    return next;
  }
  const next = record(campaign,id);
  if (node === prologue.nodes.at(-1)) unlockCharacter(next,content,'blair');
  return next;
}

export function recordCaseVictory(campaign, id) {
  if (!caseAvailable(campaign,id) || !nodes.some(node => node.id === id && node.kind === 'combat'))
    throw Error('Chưa mở trận chiến trong hồ sơ này.');
  if (!onFile(campaign,id)) campaign.storyFlags.push(flag(id));
}
