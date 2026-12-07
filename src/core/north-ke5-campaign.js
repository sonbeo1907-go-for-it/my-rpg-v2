import {northKe5Hunts, blastStatusId} from './north-ke5-rules.js';

const hit = (multiplier, element = 'earth', extra = {}) =>
  ({type:'damage',damageType:'physical',element,multiplier,...extra});
const scripts = (...phases) => ({
  type:phases.length>1?'phased':'scripted',restorePartyMpOnTransition:false,
  phases:phases.map(([name,atHpRatio,rotation])=>({
    name,atHpRatio,actionsPerTurn:1,rotation:rotation.map(id=>[id]),
  })),
});
const fracture = {status:'shield_fracture',duration:2};

export const northKe5Statuses = [
  {id:'north5_roar_stun',name:'Choáng',kind:'debuff',durationClock:'main_turn',skipTurn:true,skipMainOnly:true},
  {id:blastStatusId,name:'Bộc Phá',kind:'debuff',persistent:true,maxStacks:3},
];

export function northernKe5Data(skill, unit, quest) {
  const body = ['north5.cleave','north5.lunge','north5.spread'];
  const wing = ['north5.wing_strike','north5.wing_shot','north5.wing_sweep'];
  const cat = ['north5.claw','north5.pounce','north5.ambush'];
  const roar = ['north5.charge','north5.stun_roar','north5.break_roar'];
  const blast = ['north5.knuckle','north5.pair','north5.slam'];
  const abilities = [
    skill(body[0],'Vuốt Xuyên Tuyết','enemy',[hit(1.25,'light')],{mp:0}),
    skill(body[1],'Đâm Xuyên Hàng Khiên','enemy',[hit(1.65,'light')],{mp:14,cooldown:1}),
    skill(body[2],'Vòng Quét Vảy Bạc','all_enemies',[hit(1.12,'dark')],{mp:18,cooldown:2}),
    skill(wing[0],'Vẩy Cánh Bạc','enemy',[hit(.82,'wind')],{mp:0}),
    skill(wing[1],'Mũi Cánh Xé Gió','enemy',[hit(1.2,'wind')],{mp:12,cooldown:1}),
    skill(wing[2],'Quét Cánh Qua Đèo','all_enemies',[hit(.92,'wind')],{mp:20,cooldown:2}),
    skill(cat[0],'Vuốt Dưới Tán Thông','enemy',[hit(1.12,'dark')],{mp:0}),
    skill(cat[1],'Phóng Qua Bụi Gai','enemy',[hit(1.55,'wind')],{mp:12,cooldown:1}),
    skill(cat[2],'Vồ Từ Tán Tối','all_enemies',[hit(1.75,'dark')],{mp:0,bossHeavy:true,
      description:'Lao khỏi bụi gai, vồ cả đội.'}),
    skill(roar[0],'Húc Vỡ Lũy','enemy',[hit(1.55,'earth',{onHitStatus:fracture})],{mp:0}),
    skill(roar[1],'Gầm Óc Dội','all_enemies',[hit(1.10,'earth',{onHitStatus:fracture})],{mp:14,cooldown:2,bossHeavy:true,
      description:'Gây Choáng một lượt chính nếu mục tiêu không có khiên. Mục tiêu có khiên chịu gấp đôi sát thương của tiếng gầm.',
      windup:{rounds:1,message:'Dựng khiên để tránh Choáng hoặc chuẩn bị thanh tẩy.'}}),
    skill(roar[2],'Gầm Vỡ Thành','all_enemies',[hit(1.25,'earth',{onHitStatus:fracture,onHitDispelCount:1})],{mp:14,cooldown:2,bossHeavy:true,
      description:'Gây Rạn Khiên và xóa một buff trên mỗi mục tiêu trúng đòn.',
      windup:{rounds:1,message:'Tiếng gầm sắp xóa một buff trên mỗi người trúng đòn.'}}),
    skill(blast[0],'Quyền Nham Nứt','enemy',[hit(1.1,'fire')],{mp:0}),
    skill(blast[1],'Song Quyền Vùi Tro','enemy',[hit(.85,'fire',{hits:2})],{mp:10,cooldown:1}),
    skill(blast[2],'Nham Chấn Băng Hà','all_enemies',[hit(1.04,'fire')],{mp:16,cooldown:2}),
  ];
  const boss = (id,name,element,stats,weaknesses,ids,northKe5,boss) =>
    unit(id,name,element,...stats,weaknesses,ids,{northKe5,boss,controlImmunities:['stun']});
  const makeWing = (side,name,spd) => boss('north5_wing_'+side,name,'wind',
    [20000,32,12,240,260,spd],[],wing,'wing',
    scripts(['Cánh Bạc',1,[wing[0],wing[1],wing[2]]]));
  const enemies = [
    boss('north5_paladinos','Paladinos — Long Kỵ Cánh Bạc','light',
      [60000,54,39,63,61,19],['dark','plain'],body,'paladinos',
      scripts(['Long Kỵ Cánh Bạc',1,[body[0],body[1]]],['Cuồng Nộ Cánh Bạc',.8,[body[0],body[2],body[1]]])),
    makeWing('left','Paladinos · Cánh Trái',17),
    makeWing('right','Paladinos · Cánh Phải',16),
    boss('north5_stalker','Hắc Miêu Sườn Tuyết','dark',
      [35000,54,17,43,41,28],['light','wind'],cat,'stalker',
      scripts(['Dấu Vuốt',1,[cat[0],cat[1]]],['Lẩn Trong Rừng',.7,[cat[0],cat[1]]],['Tán Tối Phủ Lối',.35,[cat[0],cat[1]]])),
    unit('north5_thicket','Bụi Gai Phủ Tuyết','earth',1300,0,0,16,16,0,['fire'],[],{northKe5:'thicket'}),
    boss('north5_ravager','Bá Nha Nứt Núi','earth',
      [44000,59,12,52,43,23],['wind','plain'],roar,'ravager',
      scripts(['Tiếng Gầm Xé Đèo',1,[roar[0],roar[1],roar[0],roar[2]]])),
    boss('north5_blastbeast','Nham Thú Bộc Phá','fire',
      [48000,48,20,48,57,17],['earth','light'],blast,'blastbeast',
      scripts(['Bộc Phá',1,[blast[0],blast[1],blast[2],blast[1]]])),
  ];
  const key = 'north_ke_05';
  const fixed = {enemyLevel:55,fixedEnemyLevel:55,defaultDifficulty:'north_55',allowedDifficulties:['north_55'],
    hpScalingVersion:2,hpReferenceLevel:55};
  const hunt = (index,name,description,id) => quest(
    'north_hunt_'+(11+index),name,description,16+index,[[id]],{firstClear:key},{...fixed,northHunt:true});
  return {abilities,enemies,encounters:[
    quest(key,'Đôi Cánh Trên Đường Tuần Tra',
      'Stella cùng đội Viễn Chinh kiểm tra cột mốc trên đèo. Khi cô cúi xuống xem những vết xước trên đá, Paladinos hạ cánh giữa đường. Đánh hạ thân rồng để thắng. Bạo Kích gây thêm 25% sát thương lên cánh.',
      15,[['north5_wing_left','north5_paladinos','north5_wing_right']],{firstClears:northKe5Hunts},{
        ...fixed,requiredPartyIds:['stella'],requiredPartyFirstClearOnly:true,victoryEnemyId:'north5_paladinos',
        firstClearRewards:[{type:'gear_slot',characterId:'stella'}],
        victoryLog:'Paladinos rời sườn đèo. Stella ghi lại đường bay của nó và mang báo cáo về trại.',
      }),
    hunt(0,'Dấu Vuốt Dưới Tán Thông','Ở rừng thông tuyết, Hắc Miêu ẩn mình sau năm bụi gai. Phá hết bụi để ép nó lộ diện trước cú vồ.','north5_stalker'),
    hunt(1,'Tiếng Gầm Xé Lưng Đèo','Bá Nha phá thành và luân phiên hai tiếng gầm. Khiên ngăn Choáng từ Gầm Óc Dội nhưng khiến đòn này mạnh gấp đôi. Gầm Vỡ Thành xóa một buff.','north5_ravager'),
    hunt(2,'Tro Nóng Bên Khe Băng','Đòn đánh của Nham Thú gắn Bộc Phá. Khi nổ, sát thương lan sang ô kề. Phòng Thủ gỡ bớt tầng hoặc hoãn nổ. Thanh tẩy gỡ toàn bộ.','north5_blastbeast'),
  ]};
}
