// Common rounds only. The flooded station is local to a single attempt.
function load(b){
  const left=b.round%2===1;
  const working=b.actors.some(a=>a.definitionId===(left?'bh_port':'bh_starboard')&&a.team==='enemy'&&a.hp>0);
  return {side:left?'trái':'phải',working};
}
export function tideNotices(b){
  const t=b.tide;
  if(!t||b.outcome)return [];
  const {side,working}=load(b);
  const held=t.held===b.round;
  return [{id:'bellhaven',name:'Trạm số 7 · '+(held?'Đã ghì phanh':'Tời '+side+(working?' đang kéo':' đã hỏng')),
    lines:[
      'Cuối vòng nước dâng '+(held||!working?1:2)+' vạch. Đầy bể sẽ thua trận.',
      'Hai tời luân phiên kéo thêm 1 vạch. Phá tời hoặc Phòng Thủ một lần để chặn lực kéo vòng này.',
      ...(t.releases?['Chìa van phụ · Phòng Thủ còn xả 1 vạch nước. Còn '+t.releases+' lần.']:[])
    ],meter:{hp:t.level,maxHp:t.limit,label:'Mực nước'}}];
}
export function holdBrake(b,actor,write){
  const t=b.tide;
  if(!t||actor.team!=='party'||t.held===b.round)return;
  t.held=b.round;
  const release=t.releases>0&&t.level>0;
  if(release){t.level--;t.releases--;}
  write(b,'Trạm số 7 · Đã ghì phanh.'+(release?' Van phụ xả 1 vạch nước.':''));
}
export function tideEnd(b,write){
  const t=b.tide;
  if(!t||t.lastRound===b.round||b.outcome)return false;
  t.lastRound=b.round;
  t.level=Math.min(t.limit,t.level+1+Number(t.held!==b.round&&load(b).working));
  write(b,'Trạm số 7 · Mực nước '+t.level+'/'+t.limit+'.');
  if(t.level<t.limit)return false;
  write(b,'Nước ngập phòng máy. Hãy thử lại từ trước lúc mở van.');
  b.outcome='defeat';
  return true;
}
