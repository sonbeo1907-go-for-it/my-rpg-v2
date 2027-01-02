import {northKe7Key} from './north-ke7-campaign.js';

export const northKe8Key = 'north_ke_08';
export const northKe8Hunts = ['north_hunt_17','north_hunt_18'];
export const northKe8Statuses = [
  {id:'airborne',name:'Bay',kind:'buff',durationClock:'round',dispelImmune:true,
    description:'Né 50% đòn vật lí và ma pháp. Kẻ địch chỉ có thể đánh trúng bằng kỹ năng diện rộng hoặc sát thương lan.'},
  {id:'north8_lantern_resolve',name:'Đèn Chưa Tắt',kind:'buff',persistent:true,dispelImmune:true,
    modifiers:{defense:.5,resistance:.5},description:'DEF và RES tăng 50% đến hết trận.'},
];

export function northernKe8Data(skill,unit,quest) {
  const id=name=>'north8.'+name;
  const hit=(element,multiplier,damageType='physical')=>({type:'damage',element,multiplier,damageType});
  const move=(key,name,target,effects,extra={})=>skill(id(key),name,target,effects,{mp:0,...extra});
  const ids=(...keys)=>keys.map(id);
  const phase=(name,atHpRatio,keys)=>({name,atHpRatio,actionsPerTurn:1,rotation:keys.map(key=>[key])});
  const boss=(...phases)=>({type:phases.length===1?'scripted':'phased',restorePartyMpOnTransition:false,phases});
  const abilities=[
    move('ember_bite','Nanh Than Lạnh','enemy',[hit('fire',1.22)]),
    move('tail_arc','Quét Đuôi Qua Mỏm Đá','all_enemies',[hit('earth',.94)]),
    move('sky_fire','Lửa Từ Tầng Mây','enemy',[hit('fire',1.33,'magical')]),
    move('wing_gust','Bão Cánh Tro','all_enemies',[hit('wind',1.12)]),
    move('take_flight','Bay Qua Sườn Núi','self',[{type:'status',status:'airborne',duration:2}]),
    move('tide_claw','Móng Vảy Nước','enemy',[hit('water',1.16)]),
    move('foam','Bọt Tràn Khe Đá','all_enemies',[hit('water',.38,'magical'),{type:'summon_enemy',enemyId:'north8_foam_orb',count:2,maxAdds:2,to:'self',removeOnDefeat:true}]),
    move('tide_wave','Triều Xoáy Ven Bờ','all_enemies',[hit('water',1.03,'magical')]),
    move('foam_crash','Bong Bóng Vỡ Bờ','enemy',[hit('water',2.1,'magical')]),
    move('flynn_jab','Chặn Đường Bằng Mũi Kích','enemy',[hit('thunder',1.27)]),
    move('flynn_sweep','Quét Đèn Qua Đường Tuyết','all_enemies',[hit('thunder',1.02)]),
    move('flynn_verdict','Giữ Lấy Ánh Đèn Cuối','all_enemies',[
      {...hit('thunder',.82),primaryMultiplier:1.28,additionalElements:['moon']},
      {type:'command_moonlight',blessingId:'thunder_wrath',multiplier:.8,primaryMultiplier:1.12,optional:true},
    ],{cooldown:2,presentation:'moonlight_flynn'}),
  ];
  const ground=ids('ember_bite','tail_arc'),sky=ids('sky_fire','wing_gust','take_flight');
  const tide=ids('tide_claw','foam','tide_wave'),flynn=ids('flynn_jab','flynn_sweep','flynn_verdict');
  const enemy=(key,name,element,stats,weaknesses,abilities,extra={})=>
    unit('north8_'+key,name,element,...stats,weaknesses,abilities,extra);
  const enemies=[
    enemy('ember_drake','Tẫn Dực Bờ Đá','fire',[48000,54,24,51,43,19],['water','plain'],ground,{
      northKe8Role:'ground_drake',controlImmunities:['stun'],
      boss:boss(phase('Canh Tổ',1,ground),phase('Hai Bóng Cánh',.70,ground)),
    }),
    enemy('sky_drake','Hỏa Dực Vòm Mây','fire',[45000,45,48,46,53,23],['thunder','earth'],sky,{
      initialStatuses:[{status:'airborne',duration:2}],controlImmunities:['stun'],boss:boss(phase('Luân Phiên Cất Cánh',1,sky)),
    }),
    enemy('tidebeast','Thủy Ly Đồng Bọt','water',[55000,50,48,48,52,20],['earth','dark'],tide,{
      controlImmunities:['stun'],boss:boss(phase('Dòng Nước Xoáy',1,[tide[0],tide[1],tide[2],tide[1]])),
    }),
    enemy('foam_orb','Bong Bóng Triều Xoáy','water',[2300,0,66,19,19,1],[],ids('foam_crash'),{
      northKe8Role:'foam_orb',controlImmunities:['stun'],
    }),
    enemy('flynn','Flynn · Người Giữ Đèn','thunder',[28000,55,15,51,48,20],['wind','earth'],flynn,{
      northKe8Role:'flynn',controlImmunities:['stun'],
      boss:boss(phase('Bên Này Ngọn Đèn',1,[flynn[0],flynn[1]])),
    }),
  ];
  const fixed={enemyLevel:55,fixedEnemyLevel:55,hpReferenceLevel:55,hpScalingVersion:2,
    defaultDifficulty:'north_55',allowedDifficulties:['north_55']};
  const hunt=(index,name,description,enemy,extra={})=>quest(northKe8Hunts[index],name,description,25+index,
    [[enemy]],{firstClear:northKe7Key},{...fixed,northHunt:true,...extra});
  return {abilities,enemies,encounters:[
    hunt(0,'Hai Bóng Cánh Trên Vách Đá','Tẫn Dực giữ tổ một mình. Ở 70% HP, Hỏa Dực nhập trận trong trạng thái Bay. Hạ cả hai để thắng.','north8_ember_drake'),
    hunt(1,'Bong Bóng Dưới Lớp Băng','Thủy Ly gọi bong bóng vào trận. Đập vỡ bằng sát thương hiệu ứng trước lượt của chúng ở vòng sau.','north8_tidebeast',{victoryEnemyId:'north8_tidebeast'}),
    quest(northKe8Key,'Ngọn Đèn Chặn Lối',
      'Đoàn Viễn Chinh tiếp tục truy lùng vào vùng bản địa, đánh bại những Người Giữ Đèn đứng chắn đường. Khi Stella đến con dốc dẫn vào khu dân cư, Flynn đặt chiếc đèn rỉ xuống giữa lối. Anh bảo những người bị thương lui về sau rồi nâng kích, chặn đoàn trước khi họ tiến thêm một bước.',
      27,[['north8_flynn']],{firstClears:[northKe7Key,...northKe8Hunts]},{
        ...fixed,requiredPartyIds:['stella'],requiredPartyFirstClearOnly:true,
        firstClearRewards:[{type:'gear_slot',characterId:'stella'}],
        victoryLog:'Stella ra hiệu dừng truy đuổi. Flynn nhặt chiếc đèn lên và quay lại đón những Người Giữ Đèn bị thương.',
      }),
  ]};
}
