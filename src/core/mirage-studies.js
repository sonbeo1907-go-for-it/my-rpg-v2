import { requireMirageAccess } from './story-gates.js';

// Each study is bought once per rank for the whole save. Only new expeditions read the ranks.
export const STUDY_COSTS = [15,25,35,45,55];
export const STUDY_GROUPS = [
  {name:'Chiến đấu', icon:'sword', entries:[
    ['attack','Lưỡi kiếm phản chiếu','ATK toàn đội',5,'%'],
    ['magic','Dòng ma lực','MAG toàn đội',5,'%'],
    ['defense','Thiết giáp','DEF toàn đội',4,'%'],
    ['resistance','Màn pha lê','RES toàn đội',4,'%'],
    ['speed','Bước chân nhẹ','SPD toàn đội',2,'%'],
  ]},
  {name:'Sinh tồn', icon:'shield', entries:[
    ['heal','Suối lành','Hồi HP sau chiến thắng',2,'%'],
    ['mana','Mạch ngầm','Hồi MP sau chiến thắng',2,'%'],
    ['shield','Lớp tráng bạc','Khiên đầu trận theo HP tối đa',3,'%'],
    ['camp','Lửa trại','Hồi thêm HP và MP khi nghỉ',5,'%'],
    ['tonic','Thảo dược','Thuốc hồi thêm HP và MP',4,'%'],
  ]},
  {name:'Tiếp tế', icon:'shop', entries:[
    ['purse','Hành trang','Mảnh Gương khi vào hầm',10,''],
    ['bounty','Chiến lợi phẩm','Mảnh Gương sau trận thắng',3,''],
    ['search','Tận thu','Mảnh Gương khi tìm kiếm',5,''],
    ['discount','Mặc cả','Giảm giá mỗi di vật',4,' mảnh'],
    ['medicine','Khách quen','Giảm giá mỗi bình thuốc',2,' mảnh'],
  ]},
  {name:'Thám hiểm', icon:'moon', entries:[
    ['scout','La bàn sao','Hé lộ thêm phòng mỗi tầng có sương',1,' phòng'],
    ['ward','Bùa hộ mệnh','Giảm HP và MP mất ở biến cố nguy hiểm',10,'%'],
    ['choice','Lựa chọn thứ tư','Thêm một di vật để chọn ở các tầng đầu',1,' tầng'],
    ['fracture','Kính phân cực','Kéo dài bất lợi của quái một lượt ở các tầng đầu',1,' tầng'],
    ['purify','Nến thanh tẩy','Chặn bất lợi của phòng suốt trận trùm ở các tầng đầu',1,' tầng'],
  ]},
];
const studies = new Map(STUDY_GROUPS.flatMap(group=>group.entries.map(entry=>[entry[0],entry])));
export const TOTAL_STUDY_COST = studies.size * STUDY_COSTS.reduce((sum,n)=>sum+n,0);

export function normalizeStudies(input={}) {
  if(!input || typeof input!=='object'||Array.isArray(input)
    ||Object.entries(input).some(([id,n])=>!studies.has(id)||!Number.isInteger(n)||n<1||n>STUDY_COSTS.length))
    throw Error('Cấp nâng cấp Ảo Ảnh không hợp lệ.');
  return {...input};
}
export function studyBonus(run,id) {
  return (run.studies?.[id]??0) * studies.get(id)[3];
}
export function buyMirageStudy(campaign,id) {
  requireMirageAccess(campaign);
  const state=campaign.mirage;
  if(!studies.has(id)||state.run)throw Error('Chỉ nâng cấp tại cửa ngục trước chuyến đi.');
  const ranks=normalizeStudies(state.studies);
  const rank=ranks[id]??0, price=STUDY_COSTS[rank];
  if(!price)throw Error('Đã đạt cấp tối đa.');
  if(!Number.isSafeInteger(state.dust)||state.dust<price)throw Error('Không đủ Bụi Sao.');
  ranks[id]=rank+1;
  return {...campaign,mirage:{...state,dust:state.dust-price,studies:ranks}};
}
