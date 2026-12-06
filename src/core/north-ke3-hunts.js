import {CRITICAL_GEAR_ELEMENTS} from './elements.js';

// Northern hunts after the visit to the hunters' guild. Stats are authored at Lv1.
export const northHuntStatuses = [
  {"id":"ke3_ward_defense","name":"Phù Hộ DEF","kind":"buff","durationClock":"main_turn","modifiers":{"defense":0.3}},
  {"id":"ke3_ward_resistance","name":"Phù Hộ RES","kind":"buff","durationClock":"main_turn","modifiers":{"resistance":0.3}},
  {"id":"ke3_ward_attack","name":"Phù Hộ ATK","kind":"buff","durationClock":"main_turn","modifiers":{"attack":0.3}},
  {"id":"ke3_ward_magic","name":"Phù Hộ MAG","kind":"buff","durationClock":"main_turn","modifiers":{"magic":0.3}},
  {"id":"ke3_soul_vigil","name":"Thủ Hộ Hồn Kiếm","kind":"buff","durationClock":"main_turn","taunt":true,"modifiers":{}},
  {"id":"ke3_enfeeble","name":"Tước Sức","kind":"debuff","durationClock":"main_turn","modifiers":{"attack":-0.2,"magic":-0.2}},
  { id: 'north_frost_slow', name: 'Lạnh Tê Buốt', kind: 'debuff', durationClock: 'main_turn', modifiers: { speed: -.15 } },
  { id: 'north_crane_short', name: 'Chập Mạch', kind: 'debuff', durationClock: 'main_turn', modifiers: { attack: -.25 } },
  { id: 'north_geogre_stun', name: 'Choáng', kind: 'debuff', durationClock: 'main_turn', skipTurn: true, skipMainOnly: true },
  { id: 'north_geogre_dread', name: 'Đêm Đè Vai', kind: 'debuff', durationClock: 'main_turn', modifiers: { attack: -.3, magic: -.3 } },
  { id: 'north_expedition_cover', name: 'Giữ Rào', kind: 'buff', durationClock: 'main_turn', cover: true, coverTeam: true },
  { id: 'north_moon_guard', name: 'Vòng Đèn Hộ Lễ', kind: 'buff', durationClock: 'main_turn', modifiers: { defense: .15, resistance: .15 } },
];

const ordinaryRevenant = {
  group: 'agony',
  passive: { type: 'agony_revenant', name: 'Oán Hận', description: 'Ở 0 HP, trụ đến hết vòng sau. Sát thương tiếp theo trừ HP tối đa. Nguyệt đánh thẳng vào HP tối đa.' },
  agony: { roundsAfterTrigger: 1, damageReduction: .3 },
};
const ke3GearRewards = [
  'north_hearth_brooch', 'north_warded_blade', 'north_steadfast_attack', 'north_steadfast_magic',
  'north_ward_defense', 'north_ward_resistance', 'north_ward_attack', 'north_ward_magic',
  'north_soul_vigil', 'north_ruse',
  'vital_mp_share', 'shield_team_resilience', 'moonlight_follow_up',
  ...CRITICAL_GEAR_ELEMENTS.flatMap(element =>
    ['attack','magic'].map(stat => 'north_crit_' + element + '_' + stat)),
].map(recipeId => ({ type: 'gear_recipe', recipeId }));

export const GEOGRE_ARTS = ['north.geogre_dispel', 'north.geogre_bell', 'north.geogre_dread', 'north.geogre_shift'];
const ward = { type: 'status', status: 'effect_ward' };
const physical = (ratio, element = 'earth') => ({ type: 'damage', multiplier: ratio, element, damageType: 'physical' });
const magic = (ratio, element = 'light') => ({ type: 'damage', multiplier: ratio, element, damageType: 'magical' });
const status = (id, duration, to) => ({ type: 'status', status: id, duration, ...(to ? { to } : {}) });
const shield = (flat, to) => ({ type: 'shield', flat, ...(to ? { to } : {}) });
const warning = message => ({ rounds: 1, message });

export function northernHuntData(skill, unit, quest) {
  const abilities = [
    skill('north.wolf_bite', 'Nanh Xé Gió', 'enemy', [physical(1.02, 'wind')], { mp: 0 }),
    skill('north.wolf_gust', 'Gió Rít Trên Đèo', 'all_enemies', [physical(.65, 'wind'), status('north_frost_slow', 2)], { mp: 8, cooldown: 1 }),
    skill('north.wolf_whiteout', 'Bão Trắng Tràn Đèo', 'all_enemies', [physical(.95, 'wind')], {
      mp: 15, cooldown: 3, bossHeavy: true, windup: warning('Sói Bắc Phong tụ gió. Hãy dựng khiên hoặc Phòng Thủ trước đòn quét.'),
    }),
    skill('north.crane_hook', 'Móc Sắt Vung Ngang', 'enemy', [physical(.95)], { mp: 0 }),
    skill('north.crane_sweep', 'Quét Dầm Thép', 'all_enemies', [physical(.85)], {
      mp: 12, cooldown: 2, windup: warning('Cần Cẩu nâng dầm thép. Đánh trúng bằng Lôi liên tiếp để giảm ATK, hoặc dựng khiên để chặn đòn.'),
    }),
    skill('north.lamp_scout', 'Bước Chân Trong Tuyết', 'enemy', [physical(.85, 'dark'), status('north_frost_slow', 2)], { mp: 0 }),
    skill('north.lamp_pike', 'Mũi Kích Giữ Đường', 'enemy', [physical(1.05, 'dark')], { mp: 0 }),
    skill('north.lamp_cover', 'Dựng Trụ Trước Đèn', 'all_allies', [shield(65)], { mp: 10, cooldown: 2 }),
    skill('north.lamp_sweep', 'Đêm Tuần Cuối Cùng', 'all_enemies', [physical(.90, 'dark')], {
      mp: 10, cooldown: 2, windup: warning('Lão Binh nhấc kích quét ngang. Hãy chuẩn bị đỡ đòn.'),
    }),
    skill('north.expedition_stand', 'Giữ Lối Qua Rào', 'self', [shield(110), status('north_expedition_cover', 2)], { mp: 10, cooldown: 2 }),
    skill('north.expedition_pike', 'Đẩy Lùi Khỏi Rào', 'enemy', [physical(1.05, 'light')], { mp: 0 }),
    skill('north.expedition_support', 'Lệnh Tập Hợp', 'all_allies', [shield(55), status('north_moon_guard', 2)], { mp: 10, cooldown: 2 }),
    skill('north.rite_ward', 'Châm Đèn Hộ Lễ', 'all_allies', [shield(65), ward], { mp: 12, cooldown: 2 }),
    skill('north.rite_guard', 'Giữ Bậc Đá', 'self', [shield(95), status('north_expedition_cover', 2)], { mp: 10, cooldown: 2 }),
    skill('north.rite_light', 'Ánh Đèn Qua Tuyết', 'all_enemies', [magic(.70)], { mp: 8, cooldown: 1 }),
    skill('north.geogre_lunge', 'Kích Gác Mộ', 'enemy', [physical(.98, 'dark')], { mp: 0 }),
    skill('north.geogre_dispel', 'Dập Đèn', 'all_enemies', [{ type: 'dispel', count: 2 }, physical(.45, 'dark')], { mp: 8, cooldown: 2 }),
    skill('north.geogre_bell', 'Hồi Chuông Tắt Lối', 'all_enemies', [status('north_geogre_stun', 1)], {
      mp: 12, cooldown: 3,
    }),
    skill('north.geogre_dread', 'Đêm Đè Vai', 'all_enemies', [physical(.5, 'dark'), status('north_geogre_dread', 2)], { mp: 8, cooldown: 2 }),
    skill('north.geogre_shift', 'Đổi Ca', 'all_allies', [{
      type: 'reduce_cooldowns', amount: 1, excludeAbilityIds: ['north.geogre_shift', 'north.geogre_bell'],
    }], { mp: 6, cooldown: 2 }),
  ];

  const stunImmune = ['stun'];
  const rotation = (...ids) => ({ ai: { priorities: [], rotation: ids.map(id => 'north.' + id) } });
  const revenant = (id, name, hp, attack, defense, speed, ...moves) => unit(
    id, name, 'dark', hp, attack, 10, defense, 22, speed, ['moon'], moves.map(id => 'north.' + id),
    { ...ordinaryRevenant, ...rotation(...moves) },
  );
  const enemies = [
    unit('north_wind_wolf', 'Sói Bắc Phong', 'wind', 3873, 44, 16, 31, 28, 23, ['fire'],
      ['north.wolf_bite', 'north.wolf_gust', 'north.wolf_whiteout'], {
        northMechanic: 'wind_wolf', controlImmunities: stunImmune,
        boss: { type: 'phased', restorePartyMpOnTransition: false, phases: [
          { name: 'Rình Mồi', atHpRatio: 1, actionsPerTurn: 1, rotation: [['north.wolf_bite'], ['north.wolf_gust']] },
          { name: 'Bão Bắc Phong', atHpRatio: .5, actionsPerTurn: 1, rotation: [['north.wolf_whiteout'], ['north.wolf_bite'], ['north.wolf_gust']] },
        ] },
      }),
    revenant('north_lamp_scout', 'Vong Hồn Dò Đường', 618, 28, 21, 23, 'lamp_scout'),
    revenant('north_lamp_pike', 'Vong Hồn Lính Kích', 764, 33, 24, 17, 'lamp_pike'),
    revenant('north_lamp_guard', 'Vong Hồn Giữ Lối', 909, 29, 29, 15, 'lamp_cover', 'lamp_pike'),
    revenant('north_lamp_veteran', 'Vong Hồn Lão Binh', 1091, 37, 27, 13, 'lamp_sweep', 'lamp_pike'),
    unit('north_runaway_crane', 'Cần Cẩu Mất Kiểm Soát', 'earth', 2421, 32, 6, 34, 25, 14, ['thunder'],
      ['north.crane_hook', 'north.crane_sweep'], {
        northMechanic: 'runaway_crane', controlImmunities: stunImmune, ...rotation('crane_hook', 'crane_sweep', 'crane_hook'),
      }),
    unit('north_expedition_captain', 'Đội Phó Viễn Chinh', 'light', 1330, 40, 10, 31, 28, 22, ['dark'],
      ['north.expedition_stand', 'north.expedition_pike'], { ...rotation('expedition_stand', 'expedition_pike'), controlImmunities: stunImmune }),
    unit('north_expedition_guard', 'Lính Kích Viễn Chinh', 'earth', 520, 31, 10, 25, 21, 17, ['wind'], ['north.expedition_pike']),
    unit('north_expedition_aide', 'Liên Lạc Viễn Chinh', 'wind', 470, 21, 23, 20, 25, 20, ['thunder'],
      ['north.expedition_support', 'north.expedition_pike'], rotation('expedition_support', 'expedition_pike')),
    unit('north_rite_keeper', 'Người Giữ Đèn Lễ', 'light', 1150, 22, 34, 23, 31, 19, ['dark'],
      ['north.rite_ward', 'north.rite_light'], rotation('rite_ward', 'rite_light')),
    unit('north_rite_guard', 'Người Canh Bậc Đá', 'earth', 800, 32, 8, 30, 22, 17, ['water'],
      ['north.rite_guard', 'north.expedition_pike'], rotation('rite_guard', 'expedition_pike')),
    unit('north_geogre', 'Geogre — Người Giữ Đèn Huyền Thoại', 'dark', 1743, 29, 18, 30, 29, 18, [],
      ['north.geogre_lunge', ...GEOGRE_ARTS], {
        ...ordinaryRevenant, northMechanic: 'geogre', controlImmunities: stunImmune, ...rotation('geogre_lunge'),
        passive: { type: 'agony_revenant', name: 'Ca Gác Sau Cùng', description: 'Oán Hận kéo dài đến hết vòng sau. Chống Nguyệt, chặn Bạo Kích và giảm thêm sát thương thường khi Oán Hận. Khi trở lại, cộng thêm 20% HP tối đa lúc vào Oán Hận, giới hạn ở 150% HP đầu trận, rồi hồi đầy. Chúc Phúc đang hoạt động ngăn các chiêu Oán Hận.' },
        agony: { ...ordinaryRevenant.agony, returnMaxHpGrowth: .2, maxHpCapRatio: 1.5 },
      }),
  ];
  const hunt = (index, name, description, waves, extra = {}) => quest(
    'north_hunt_0' + index, name, description, 3 + index, waves, { firstClear: 'north_ke_03' },
    { northHunt: true, ...extra },
  );
  const encounters = [
    quest('north_ke_03', 'Lời Thề Dưới Gió Bắc',
      'Sau đêm tại quán trọ, Arthur và các bạn gặp Clara đang lần dấu ma vật. Cô dẫn họ đến Hội Thợ Săn Drageshelmfjall. Trong chuyến tuần tra đầu tiên, cả nhóm phải chặn Sói Bắc Phong trước khi nó xuống đường vào thị trấn. Sói miễn Bạo Kích đối với các đòn đánh vào nó.',
      3, [['north_wind_wolf']], { firstClear: 'north_ke_02' }, {
        requiredPartyIds: ['arthur'], requiredPartyFirstClearOnly: true, firstClearRewards: ke3GearRewards, victoryLog: 'Clara đưa cả nhóm về hội. Những người thợ săn miền tuyết ghi tên đội Arthur và giao cho họ năm nhiệm vụ đầu tiên.',
      }),
    hunt(1, 'Những Ngọn Đèn Chưa Tắt',
      'Phyllis và Elsavetta nhờ nhóm Arthur giúp giữ lối qua nghĩa trang. Trong tuyết dày, đèn của những người từng trực ở đây lần lượt sáng lên. Bốn dạng Vong Hồn Người Giữ Đèn yếu Nguyệt và có thể trở lại nếu chưa bị hạ hết HP tối đa.',
      [['north_lamp_scout', 'north_lamp_pike'], ['north_lamp_scout', 'north_lamp_pike', 'north_lamp_guard'], ['north_lamp_pike', 'north_lamp_guard', 'north_lamp_veteran']],
      { bgm: 'drageshelmfjall', rewardTier: 'normal', hpScalingProfile: 'normal' }),
    hunt(2, 'Cánh Tay Sắt Nổi Loạn',
      'Arthur gặp Aisha và Noelle tại xưởng Rhett đúng lúc cần cẩu bị mất kiểm soát. Máy yếu Lôi. Ba hit Lôi liên tiếp làm giảm 25% ATK. Đòn của máy gây 150% sát thương lên HP và 60% lên khiên.',
      [['north_runaway_crane']]),
    hunt(3, 'Một Bước Qua Rào',
      'Một tổ kị sĩ Viễn Chinh chặn đường qua khu sạt lở. Hai bên hiểu nhầm ý định của nhau và xảy ra ẩu đả. Hạ Đội Phó để Anabel can thiệp và kết thúc trận.',
      [['north_expedition_captain', 'north_expedition_guard', 'north_expedition_guard', 'north_expedition_aide']],
      { victoryEnemyId: 'north_expedition_captain', victoryLog: 'Anabel ra lệnh hạ vũ khí. Hai nhóm trao đổi tin về vụ sạt lở trước khi tách đường.' }),
    hunt(4, 'Trước Giờ Dâng Đèn',
      'Nhóm Arthur vô tình đi vào con đường đang đóng để chuẩn bị lễ dâng đèn. Người bản địa chặn họ lại bằng khiên và Hộ Ấn.',
      [['north_rite_keeper', 'north_rite_guard', 'north_rite_guard']],
      { victoryLog: 'Shashthi dừng cuộc ẩu đả và giải thích vì sao lối lên đền phải được giữ yên đêm nay.' }),
    hunt(5, 'Một Bó Hoa Cho Geogre',
      'Flynn mang hoa đến mộ Geogre. Ngọn đèn của người lính già sáng lại sau hàng bia. Geogre chống sát thương Nguyệt. Khi thoát Oán Hận, ông cộng thêm 20% HP tối đa lúc vào trạng thái, giới hạn ở 150% HP đầu trận, rồi hồi đầy. Chúc Phúc đang hoạt động kìm những chiêu nguy hiểm của ông.',
      [['north_geogre']], { victoryLog: 'Flynn đặt lại bó hoa bên bia đá. Lần này, ngọn đèn bên mộ tắt hẳn.' }),
  ];
  return { abilities, enemies, encounters };
}
