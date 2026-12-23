import {nirvanaDisease, nirvanaAftermath, nirvanaRecovery} from './nirvana.js';

export const northKe6Key = 'north_ke_06';
export const northKe6Hunts = ['north_hunt_11','north_hunt_12','north_hunt_13'];
export const nirvanaEncounter = 'north_nirvana';

export const northKe6Statuses = [
  {id:nirvanaDisease,name:'Dịch Bệnh',kind:'debuff',persistent:true,encounterBound:true,
    description:'Nhận thêm 20% sát thương từ Nirvana và hai cánh. Đánh vỡ thanh Dịch Bệnh để giải.'},
  {id:nirvanaAftermath,name:'Dịch Bệnh Bùng Phát',kind:'debuff',persistent:true,encounterBound:true,
    description:'Nhận thêm 50% sát thương từ Nirvana và hai cánh. Mất 5% MP tối đa mỗi cuối vòng.'},
  {id:nirvanaRecovery,name:'Vượt Qua Dịch Bệnh',kind:'buff',durationClock:'round',
    description:'Nhận thêm 12 ATK và MAG căn bản.'},
];

export function northernKe6Data(skill,unit,quest) {
  const hit=(element,multiplier,extra={})=>({type:'damage',damageType:'physical',element,multiplier,...extra});
  const debuff=(id,duration=2)=>({type:'status',status:id,duration,requiresDamageHit:true});
  const callSong={type:'command_moonlight',blessingId:'nameless_song',multiplier:.72,hits:1,optional:true};
  const scripted=(name,rotation)=>({type:'scripted',restorePartyMpOnTransition:false,
    phases:[{name,atHpRatio:1,actionsPerTurn:1,rotation:rotation.map(id=>[id])}]});
  const phyllis=['north6.phyllis_sweep','north6.phyllis_challenge','north6.phyllis_song'];
  const elsa=['north6.elsa_lantern','north6.elsa_guard','north6.elsa_song'];
  const body=['nirvana.maul','nirvana.breath','nirvana.pulse'];
  const left=['nirvana.left_claw'],right=['nirvana.right_spores'];
  const abilities=[
    skill(phyllis[0],'Quét Đèn Qua Lối','all_enemies',[hit('dark',.92),debuff('time_weakened'),debuff('shield_fracture')],{mp:0}),
    skill(phyllis[1],'Lệnh Giữ Đường','enemy',[hit('dark',1.35),debuff('elma_res_down'),{type:'status',status:'exposure_dark',stacks:1,requiresDamageHit:true}],{mp:8,cooldown:1}),
    skill(phyllis[2],'Xướng Danh Giữa Đêm','all_enemies',[hit('dark',.85),callSong,{type:'extend_debuffs',turns:1}],{mp:12,cooldown:3}),
    skill(elsa[0],'Ánh Đèn Soi Giấy','all_enemies',[hit('light',.79),debuff('danisa_exposed_guard'),debuff('phyllis_slow')],{mp:0}),
    skill(elsa[1],'Giữ Vững Đèn Dầu','all_allies',[{type:'shield',scalingStat:'attack',multiplier:1.05}],{mp:9,cooldown:1}),
    skill(elsa[2],'Đáp Lời Đội Trưởng','all_enemies',[hit('light',.86,{onHitDispelCount:1}),callSong],{mp:12,cooldown:2}),
    skill(body[0],'Móng Cào Nứt Đá','enemy',[hit('dark',1.38)],{mp:0}),
    skill(body[1],'Hơi Thở Cuối Khe','all_enemies',[hit('dark',.93,{damageType:'magical'})],{mp:15,cooldown:2}),
    skill(body[2],'Cuộn Bụi Đen','all_enemies',[hit('dark',1.02)],{mp:12,cooldown:1}),
    skill(left[0],'Cánh Trái · Móng Phá Khiên','enemy',[hit('earth',1.22)],{mp:0}),
    skill(right[0],'Cánh Phải · Mưa Bào Tử','all_enemies',[hit('wind',.71,{damageType:'magical',mpDrainRatio:.04})],{mp:0}),
  ];
  const enemy=(id,name,element,stats,weaknesses,ids,extra)=>unit(id,name,element,...stats,weaknesses,ids,{
    controlImmunities:['stun'],boss:scripted(name,ids),...extra,
  });
  const lampkeeper={northKe6Role:'lampkeeper',moonlightBlessings:['nameless_song']};
  const dragon={bossClass:'super'};
  const enemies=[
    enemy('north6_phyllis','Phyllis · Đội Trưởng Giữ Đèn','dark',[35000,46,16,54,48,22],['fire','light'],phyllis,lampkeeper),
    enemy('north6_elsavetta','Elsavetta · Người Giữ Đèn','light',[30000,40,16,46,60,26],['earth','dark'],elsa,lampkeeper),
    enemy('nirvana_body','Nirvana · Rồng Cánh Mù','dark',[80000,56,50,68,66,21],['fire','light'],body,{...dragon,nirvanaPart:'body'}),
    enemy('nirvana_left','Nirvana · Cánh trái','earth',[35000,40,12,65,55,17],['wind'],left,{...dragon,nirvanaPart:'left'}),
    enemy('nirvana_right','Nirvana · Cánh phải','wind',[35000,13,35,55,65,16],['earth'],right,{...dragon,nirvanaPart:'right'}),
  ];
  const encounters=[
    quest(northKe6Key,'Qua Lằn Ranh Người Giữ Đèn',
      'Stella cùng đội Kị sĩ Viễn Chinh đến ranh giới vùng bản địa. Phyllis và Elsavetta chặn lối, yêu cầu giấy thông hành mà cả đội không có. Stella cố thương lượng. Khi cuộc nói chuyện bế tắc, Belochkin ra lệnh cho Người Giữ Đèn mở đường. Phyllis hạ đèn xuống, gọi Elsavetta giữ chốt, và hai bên tuốt vũ khí.',
      19,[['north6_phyllis','north6_elsavetta']],{firstClears:northKe6Hunts},{
        enemyLevel:55,fixedEnemyLevel:55,hpReferenceLevel:55,hpScalingVersion:2,
        defaultDifficulty:'north_55',allowedDifficulties:['north_55'],requiredPartyIds:['stella'],requiredPartyFirstClearOnly:true,
        firstClearRewards:[{type:'gear_slot',characterId:'stella'},{type:'gear_recipe',recipeId:'north_counter_chalice'},{type:'gear_recipe',recipeId:'north_counter_edge'}],
        victoryLog:'Stella yêu cầu cả hai bên hạ vũ khí. Elsavetta chỉ cho đoàn lối vòng tránh khu dân cư và báo rằng Nirvana đã xuất hiện trong khe núi.',
      }),
    {id:nirvanaEncounter,name:'Nirvana · Rồng Cánh Mù',
      description:'Đánh vào thân để phá thanh Dịch Bệnh. Sát thương hiệu ứng bào thanh nhanh hơn 25%. Làm suy yếu hai cánh để giảm sức ép, rồi hạ thân rồng.',
      category:'north_super',northOrder:20,enemyLevel:60,referenceLevel:1,hpReferenceLevel:60,hpScalingVersion:2,
      rewardTier:'super',hpScalingProfile:'superboss',superLevels:[60,70,80,90],bgm:'drageshelmfjall_boss',
      enemies:['nirvana_left','nirvana_body','nirvana_right'],victoryEnemyId:'nirvana_body',requires:{firstClear:northKe6Key}},
  ];
  return {abilities,enemies,encounters};
}

export function northKe6FormationAllowed(encounter,enemies) {
  if(encounter.id===northKe6Key)
    return enemies.length===2&&new Set(enemies.map(enemy=>enemy.id)).size===2&&enemies.every(enemy=>enemy.northKe6Role==='lampkeeper');
  if(encounter.id!==nirvanaEncounter||encounter.category!=='north_super') return false;
  const parts=enemies.map(enemy=>enemy.nirvanaPart);
  return parts.length===3&&['left','body','right'].every(part=>parts.includes(part))&&
    enemies.find(enemy=>enemy.nirvanaPart==='body')?.id===encounter.victoryEnemyId;
}
