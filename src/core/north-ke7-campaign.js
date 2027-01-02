import {northKe6Key} from './north-ke6-campaign.js';

export const northKe7Key = 'north_ke_07';
export const northKe7Hunts = ['north_hunt_14','north_hunt_15','north_hunt_16'];

export const northKe7Statuses = [
  {id:'north7_sleep',name:'Ngủ',kind:'debuff',durationClock:'main_turn',skipTurn:true,skipMainOnly:true,
    description:'Bỏ qua lượt chính kế tiếp. Hộ Ấn chặn khi áp dụng và Thanh Tẩy có thể gỡ.'},
];

export function northernKe7Data(skill,unit,quest,anabelTemplate) {
  const hit=(element,multiplier,extra={})=>({type:'damage',damageType:'physical',element,multiplier,...extra});
  const move=(id,name,target,effects,extra={})=>skill('north7.'+id,name,target,effects,{mp:0,...extra});
  const abilities=[
    move('maul','Ngoạm Bờ Đá','enemy',[hit('water',1.25)]),
    move('wash','Sóng Vỗ Hang Băng','all_enemies',[hit('water',.94)]),
    move('add_bite','Cắn Bám Vây','enemy',[hit('water',.82)]),
    move('flock_peck','Mổ Vỡ Đá','enemy',[hit('fire',1.2)]),
    move('flock_gust','Rít Gió Qua Vách','all_enemies',[hit('wind',.86)]),
    move('flock_sparks','Quạt Tàn Lửa','enemy_splash',[hit('fire',.62,{primaryMultiplier:1.22})],{cooldown:1}),
    move('lullaby','Ru Ngủ Dưới Sương','enemy',[
      hit('dark',.55,{damageType:'magical'}),{type:'status',status:'north7_sleep',duration:1,requiresDamageHit:true},
    ],{description:'Gây Ngủ trong 1 lượt chính.'}),
    move('dream_tide','Sương Mộng Tràn Bờ','all_enemies',[hit('dark',1.05,{damageType:'magical'})]),
    move('vilgard_sweep','Đại Kiếm Vỡ Hàng','all_enemies',[hit('dark',1.13)]),
    move('vilgard_burst','Trọng Kiếm Dồn Lực','enemy',[hit('dark',1.85)],{
      cooldown:2,bossHeavy:true,windup:{rounds:1,message:'Vilgard dồn lực vào đại kiếm. Chuẩn bị Khiên cho mục tiêu.'},
    }),
    move('patricia_guard','Nền Đá Hộ Trận','all_allies',[{type:'shield',scalingStat:'defense',multiplier:2.3}],{cooldown:2}),
    move('patricia_strike','Địa Mạch Chấn Động','enemy',[hit('earth',1.18)]),
  ];

  const ids=(...names)=>names.map(name=>'north7.'+name);
  const phase=(name,atHpRatio,rotation)=>({name,atHpRatio,actionsPerTurn:1,rotation:rotation.map(id=>[id])});
  const scripted=(name,rotation)=>({type:'scripted',restorePartyMpOnTransition:false,phases:[phase(name,1,rotation)]});
  const enemy=(id,name,element,stats,weaknesses,skills,extra={})=>
    unit('north7_'+id,name,element,...stats,weaknesses,skills,extra);
  const shoal=ids('maul','wash'),spirit=ids('lullaby','dream_tide');
  const vilgard=ids('vilgard_sweep','vilgard_burst'),patricia=ids('patricia_guard','patricia_strike');
  const flock=(id,name,element,weaknesses,rotation,speed)=>enemy(id,name,element,
    [30000,39,19,45,43,speed],weaknesses,rotation,{ai:{priorities:[],rotation}});
  const anabel={...anabelTemplate,id:'north7_anabel',stats:{...anabelTemplate.stats,maxHp:28000}};
  const enemies=[
    enemy('shoal_king','Vua Thủy Tích Bờ Băng','water',[22400,47,18,54,46,17],['earth','thunder'],shoal,{
      controlImmunities:['stun'],northKe7Brood:true,
      boss:{type:'phased',restorePartyMpOnTransition:false,
        phases:[1,.85,.70,.55,.40,.25].map((hp,index)=>phase(index?'Giữ Bầy · '+index:'Trấn Bờ',hp,shoal))},
    }),
    enemy('shoal_add','Thủy Tích Hộ Bầy','water',[1900,29,8,31,29,15],['wind'],ids('add_bite')),
    flock('flock_leader','Hỏa Vũ Mào Đỏ','fire',['water'],ids('flock_peck','flock_sparks'),22),
    flock('flock_wind','Hỏa Vũ Cánh Xám','wind',['plain'],ids('flock_gust','flock_peck'),19),
    flock('flock_ember','Hỏa Vũ Đuôi Than','fire',['earth'],ids('flock_sparks','flock_peck'),17),
    enemy('dreamer','U Linh Màn Mộng','dark',[36500,18,56,41,58,20],['light','fire'],spirit,{
      boss:scripted('Sương Ru Ngủ',[spirit[0],spirit[1],spirit[0],spirit[1]]),controlImmunities:['stun'],
    }),
    anabel,
    enemy('vilgard','Vilgard · Đại Kiếm Viễn Chinh','dark',[26500,57,14,49,42,18],['light'],vilgard,{
      boss:scripted('Phá Hàng',[vilgard[0],vilgard[1],vilgard[0]]),controlImmunities:['stun'],
    }),
    enemy('patricia','Patricia · Tuyến Chắn Viễn Chinh','earth',[24500,44,17,63,46,21],['wind'],patricia,{
      boss:scripted('Giữ Tuyến',[patricia[1],patricia[0],patricia[1]]),controlImmunities:['stun'],
    }),
  ];

  const fixed={enemyLevel:55,fixedEnemyLevel:55,hpReferenceLevel:55,hpScalingVersion:2,
    defaultDifficulty:'north_55',allowedDifficulties:['north_55']};
  const hunt=(index,name,description,enemies)=>quest(northKe7Hunts[index],name,description,21+index,
    [enemies],{firstClear:northKe6Key},{...fixed,northHunt:true});
  const encounters=[
    hunt(0,'Tổ Thủy Tích Dưới Bờ Băng','Vua Thủy Tích gọi đệ ở năm mốc HP. Mỗi đệ còn sống giảm 49% sát thương boss nhận vào, tối đa hai đệ.', ['north7_shoal_king']),
    hunt(1,'Bầy Hỏa Vũ Trên Sườn Đá','Ba con Hỏa Vũ làm tổ sát nhau trên vách đá. Chúng phối hợp mổ, quạt lửa và đánh cả đội từ trên cao.',
      ['north7_flock_wind','north7_flock_leader','north7_flock_ember']),
    hunt(2,'Sương Ru Bên Dốc Núi','Một bóng ma nấp trong màn sương, liên tục ru ngủ người đi đường. Hộ Ấn và Thanh Tẩy giúp giữ đủ lượt hành động.',
      ['north7_dreamer']),
    quest(northKe7Key,'Lằn Ranh Dưới Chân Núi',
      'Đoàn Viễn Chinh yêu cầu kiểm tra thị trấn dưới núi. Người bản địa từ chối mở cửa khi chưa biết đoàn sẽ khám những nhà nào và có đưa ai đi hay không. Arthur đứng về phía dân trấn và đề nghị bàn điều kiện trước. Anabel yêu cầu cậu tránh sang một bên. Khi Patricia dựng tuyến chắn và Vilgard tiến lên, Arthur rút kiếm giữ lối vào.',
      24,[['north7_vilgard','north7_anabel','north7_patricia']],{firstClears:[northKe6Key,...northKe7Hunts]},{
        ...fixed,requiredPartyIds:['arthur'],requiredPartyFirstClearOnly:true,
        victoryLog:'Anabel cho hạ vũ khí. Đoàn Viễn Chinh lui khỏi cổng, còn Arthur ở lại cùng đại diện thị trấn để bàn điều kiện kiểm tra.',
      }),
  ];
  return {abilities,enemies,encounters};
}

export function northKe7FormationAllowed(encounter,enemies) {
  return encounter.id===northKe7Key && enemies.length===3 &&
    ['north7_vilgard','north7_anabel','north7_patricia'].every(id=>enemies.some(enemy=>enemy.id===id));
}
