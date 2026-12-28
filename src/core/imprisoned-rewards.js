import {dungeonDay} from './dungeon-rules.js';
export const IMPRISONED_WEEKLY_LIMIT=12;
export const GOD_REWARD_TIERS=[[0,2],[12,4],[20,7],[25,10],[30,12]];
export const NAME_FRAMES=[{id:'bronze',name:'Đồng',score:30},{id:'silver',name:'Bạc',score:40},{id:'gold',name:'Vàng',score:50},{id:'prisma',name:'Prisma',score:60}];
const fail=()=>{throw Error('Tiến độ Thần Bị Giam Cầm không hợp lệ.');};
function validDate(s){return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;}
export function godWeek(now=new Date()){
 const day=dungeonDay(now),d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10);
}
export function normalizeGodLedger(input){
 if(input===undefined)return {week:null,earned:0,lastSerial:0,best:{},selectedFrame:null};
 if(!input||typeof input!=='object'||Array.isArray(input))fail();
 const {week,earned,lastSerial,best,selectedFrame=null}=input;
 if(week!==null&&(!validDate(week)||new Date(week+'T00:00:00Z').getUTCDay()!==1)||!Number.isSafeInteger(earned)||earned<0||earned>12||week===null&&earned!==0||!Number.isSafeInteger(lastSerial)||lastSerial<0||!best||typeof best!=='object'||Array.isArray(best)||Object.keys(best).length>100||Object.entries(best).some(([k,n])=>!/^imprisoned_[a-z_]+$/.test(k)||!Number.isInteger(n)||n<0||n>60))fail();
 if(selectedFrame!==null&&!NAME_FRAMES.some(f=>f.id===selectedFrame&&f.score<=Math.max(0,...Object.values(best))))fail();
 return {week,earned,lastSerial,best:{...best},selectedFrame};
}
export function godWeeklyState(campaign,now=new Date()){
 const s=normalizeGodLedger(campaign.imprisonedLedger),week=godWeek(now);return {...s,...(s.week===null||week>s.week?{week,earned:0}:{}),remaining:s.week===null||week>s.week?12:12-s.earned};
}
export function godRewardAt(score){return GOD_REWARD_TIERS.findLast(([n])=>score>=n)?.[1]??0;}
export function godRewardPreview(campaign,selection,now=new Date()){const s=godWeeklyState(campaign,now);return {originalPrisma:Math.max(0,godRewardAt(selection.score)-s.earned),remaining:s.remaining,total:godRewardAt(selection.score)};}
export function settleGodReward(campaign,battle,now=new Date()){
 const s=godWeeklyState(campaign,now),serial=battle.trial.serial,score=battle.trial.selection.score;
 if(!Number.isSafeInteger(serial)||serial<1||serial>s.lastSerial+1||!Number.isInteger(score)||score<0||score>60)fail();
 if(serial<=s.lastSerial)return {campaign,reward:{},duplicate:true};
 const amount=godRewardPreview(campaign,{score},now).originalPrisma,next=structuredClone(campaign);
 next.imprisonedLedger={week:s.week,earned:s.earned+amount,lastSerial:serial,best:{...s.best,[battle.encounterId]:Math.max(s.best[battle.encounterId]??0,score)},selectedFrame:s.selectedFrame};
 return {campaign:next,reward:amount?{originalPrisma:amount}:{},duplicate:false};
}
export function selectNameFrame(campaign,id){const next=structuredClone(campaign),s=normalizeGodLedger(campaign.imprisonedLedger);if(id==='window'&&!next.storyFlags.includes('blair.after'))throw Error('Chưa khép hồ sơ Blair.');
 next.storyFlags=next.storyFlags.filter(f=>f!=='blair.window_selected');
 if(id==='window')next.storyFlags.push('blair.window_selected');
 next.imprisonedLedger=normalizeGodLedger({...s,selectedFrame:id==='window'?null:id});return next;}
