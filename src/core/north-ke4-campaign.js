const hit = (multiplier, element = 'earth', damageType = 'physical', extra = {}) =>
  ({ type: 'damage', multiplier, element, damageType, ...extra });
const status = (id, duration) => ({ type: 'status', status: id, duration });
const phases = (fallback, rules) => ({
  type: rules.length === 1 ? 'scripted' : 'phased',
  restorePartyMpOnTransition: false,
  phases: rules.map(([name, atHpRatio, rotation]) => ({
    name, atHpRatio, actionsPerTurn: 1,
    rotation: [fallback, ...rotation].map(id => [id]),
  })),
});

export const northKe4Statuses = [
  { id: 'north4_crit_lock', name: 'Rung Chấn Vỡ Giáp', kind: 'debuff', durationClock: 'main_turn', suppressCritical: true },
  { id: 'north4_digging', name: 'Ẩn Dưới Nền Đá', kind: 'buff', durationClock: 'round' },
  { id: 'north4_sentry', name: 'Lá Chắn Dưới Hang', kind: 'buff', persistent: true, cover: true, coverTeam: true, taunt: true },
  { id: 'north4_anabel_attack', name: 'Quân Lệnh Viễn Chinh', kind: 'buff', durationClock: 'main_turn', modifiers: { attack: .35 } },
  { id: 'north4_escort_ward', name: 'Giữ Tuyến Trại', kind: 'buff', durationClock: 'main_turn', cover: true, coverTeam: true },
];

export function northernKe4Data(skill, unit, quest) {
  const abilities = [
    skill('north4.dragon_claw', 'Móng Xé Sườn Núi', 'enemy', [hit(1.1, 'wind')], { mp: 0 }),
    skill('north4.dragon_gust', 'Đuôi Gió Đỏ', 'all_enemies', [hit(.75, 'wind')], { mp: 0 }),
    skill('north4.dragon_arc', 'Vệt Lửa Qua Trại', 'enemy', [hit(1.35, 'fire', 'magical')], { mp: 0 }),
    skill('north4.dragon_wipe', 'Sao Đỏ Rơi Xuống', 'all_enemies', [hit(36, 'wind', 'magical', { unavoidable: true })], {
      mp: 0, bossHeavy: true,
      description: 'Đòn bổ nhào có sức công phá đủ quét sạch đội hình. Hạ rồng trước khi nó lao xuống.',
    }),
    skill('north4.lizard_bite', 'Nanh Phiến Đá', 'enemy', [hit(1.05)], { mp: 0 }),
    skill('north4.lizard_quake', 'Lưng Đá Rung Chuyển', 'all_enemies', [hit(.85)], { mp: 0 }),
    skill('north4.blade_bite', 'Ngoạm Qua Than Hồng', 'enemy', [hit(1.15, 'fire')], { mp: 0 }),
    skill('north4.blade_sweep', 'Vòng Chém Than Hồng', 'all_enemies', [hit(.9, 'fire')], { mp: 0, bossHeavy: true }),
    skill('north4.blade_crush', 'Nhát Chém Nung Đỏ', 'enemy', [hit(1.4, 'fire')], { mp: 0 }),
    skill('north4.horn_ram', 'Sừng Cày Sườn Đá', 'enemy', [hit(1.15)], { mp: 0 }),
    skill('north4.horn_roar', 'Gầm Vỡ Hốc Đá', 'all_enemies', [hit(.8)], { mp: 0 }),
    skill('north4.dig', 'Lặn Dưới Nền Đá', 'self', [status('north4_digging', 3)], { mp: 0 }),
    skill('north4.erupt', 'Sừng Trồi Phá Đất', 'all_enemies', [hit(1.15)], { mp: 0, bossHeavy: true }),
    skill('north4.ambush', 'Hất Sừng Từ Lòng Đất', 'enemy', [hit(.9)], { mp: 0, activation: 'passive' }),
    skill('north4.call', 'Tiếng Gọi Trong Hang', 'self', [
      { type: 'summon_enemy', to: 'self', enemyId: 'north4_cave_guard', count: 2, maxAdds: 2, addTag: 'cave_guard', removeOnDefeat: true },
    ], { mp: 0 }),
    skill('north4.guard_bash', 'Húc Cản Đường', 'enemy', [hit(.85)], { mp: 0 }),
    skill('north4.anabel_slash', 'Trảm Quang Tỉ Thí', 'enemy', [hit(1.45, 'light')], { mp: 0 }),
    skill('north4.anabel_dawn', 'Ánh Bình Minh Trên Mũi Kiếm', 'all_enemies', [hit(1.12, 'light')], {
      mp: 0, cooldown: 2, bossHeavy: true, windup: { rounds: 1, message: 'Anabel nâng kiếm. Hãy chuẩn bị khiên trước đòn quét.' },
    }),
    skill('north4.anabel_order', 'Quân Lệnh Viễn Chinh', 'self', [status('north4_anabel_attack', 2)], { mp: 0 }),
    skill('north4.escort_blade', 'Lưỡi Kiếm Giữ Trại', 'enemy', [hit(.95, 'light')], { mp: 0 }),
    skill('north4.escort_guard', 'Giữ Tuyến Trại', 'self', [status('north4_escort_ward', 2)], { mp: 0, cooldown: 2 }),
    skill('north4.escort_arrow', 'Tên Trắng Buốt', 'enemy', [hit(1.05, 'wind')], { mp: 0 }),
    skill('north4.escort_shot', 'Phát Súng Qua Làn Tuyết', 'enemy', [hit(1.15, 'thunder')], { mp: 0 }),
  ];
  const boss = (id, name, element, hp, attack, magic, defense, resistance, speed, weaknesses, ids, mechanic, script) =>
    unit(id, name, element, hp, attack, magic, defense, resistance, speed, weaknesses, ids, {
      boss: script, northKe4: mechanic, controlImmunities: ['stun'],
    });
  const dragon = ['north4.dragon_claw', 'north4.dragon_gust', 'north4.dragon_arc', 'north4.dragon_wipe'];
  const lizard = ['north4.lizard_bite', 'north4.lizard_quake'];
  const blade = ['north4.blade_bite', 'north4.blade_sweep', 'north4.blade_crush'];
  const horn = ['north4.horn_ram', 'north4.horn_roar', 'north4.dig', 'north4.erupt', 'north4.call'];
  const duel = ['north4.anabel_slash', 'north4.anabel_dawn', 'north4.anabel_order'];
  const enemies = [
    boss('north4_red_comet', 'Hồng Tinh — Long Dực Xé Mây', 'wind', 9650, 54, 57, 108, 144, 19, ['earth', 'dark'], dragon, 'dragon',
      phases(dragon[0], [['Lượn Qua Dãy Núi', 1, [dragon[1]]], ['Vệt Lửa Đỏ', .7, [dragon[2], dragon[1]]], ['Sao Đỏ Rơi Xuống', .35, [dragon[1], dragon[2], dragon[1]]]])),
    boss('north4_stone_lizard', 'Thằn Lằn Vảy Phiến', 'earth', 4670, 51, 24, 50, 40, 14, ['fire', 'wind'], lizard, 'lizard',
      phases(lizard[0], [['Áo Giáp Phiến Đá', 1, [lizard[1]]], ['Phiến Đá Khép Lại', .5, [lizard[1], lizard[1]]]])),
    boss('north4_emberblade', 'Hỏa Tích Đuôi Kiếm', 'fire', 7000, 55, 25, 56, 48, 17, ['water'], blade, 'tail_body',
      phases(blade[0], [['Lưỡi Kiếm Nằm Im', 1, [blade[2]]], ['Kiếm Đuôi Nung Đỏ', .7, [blade[2], blade[1]]], ['Nhát Chém Cuối', .35, [blade[1], blade[2]]]])),
    unit('north4_ember_tail', 'Đuôi Kiếm Nung Đỏ', 'fire', 2340, 0, 0, 44, 42, 0, ['water'], [], {
      northKe4: 'tail_part', controlImmunities: ['stun'],
    }),
    boss('north4_hollow_horn', 'Song Giác Đục Núi', 'earth', 6230, 54, 25, 48, 42, 16, ['wind'], horn, 'burrow',
      phases(horn[0], [['Dưới Sống Núi', 1, [horn[1]]], ['Hang Đá Động', .7, [horn[1], horn[0]]], ['Sừng Cày Vực Sâu', .35, [horn[1], horn[1]]]])),
    unit('north4_cave_guard', 'Hộ Thú Khe Hang', 'earth', 710, 31, 10, 38, 32, 14, ['wind'], ['north4.guard_bash'], {
      initialStatuses: [{ status: 'north4_sentry' }],
    }),
    boss('north4_anabel', 'Anabel — Trưởng Đoàn Viễn Chinh', 'light', 4352, 66, 12, 57, 47, 19, ['dark'], duel, 'duelist',
      phases(duel[0], [['Lời Thách Đấu', 1, [duel[2], duel[0], duel[1]]]])),
    unit('north4_expedition_knight', 'Kị Sĩ Giữ Trại', 'earth', 820, 37, 15, 38, 30, 15, ['plain'], ['north4.escort_blade', 'north4.escort_guard'], {
      ai: { priorities: [], rotation: ['north4.escort_blade', 'north4.escort_guard'] },
    }),
    unit('north4_expedition_bow', 'Cung Thủ Vách Tuyết', 'wind', 650, 37, 13, 27, 30, 20, ['fire'], ['north4.escort_arrow']),
    unit('north4_expedition_gunner', 'Xạ Thủ Đèo Phủ', 'thunder', 650, 39, 13, 26, 29, 18, ['earth'], ['north4.escort_shot']),
  ];
  const fixed = { enemyLevel: 55, fixedEnemyLevel: 55, defaultDifficulty: 'north_55', allowedDifficulties: ['north_55'], hpScalingVersion: 2 };
  const hunt = (number, name, description, waves, extra = {}) => quest(
    'north_hunt_' + String(5 + number).padStart(2, '0'), name, description, 9 + number, waves,
    { firstClear: 'north_ke_04' }, { ...fixed, northHunt: true, ...extra },
  );
  const encounters = [
    quest('north_ke_04', 'Dưới Vệt Sao Đỏ', 'Arthur cùng nhóm bạn gặp Anabel, Hildegard và Patricia ở trại Viễn Chinh. Khi họ đang bàn cách xuống đèo, một con rồng xé mây lao qua lều. Hạ nó khỏi không trung trước cú bổ nhào. Sát thương hiệu ứng phá thế bay nhanh gấp đôi.',
      9, [['north4_red_comet']], { firstClear: 'north_ke_03' }, {
        ...fixed, requiredPartyIds: ['arthur'], requiredPartyFirstClearOnly: true,
        firstClearRewards: [
          { type: 'character', characterId: 'stella' },
          { type: 'gear_recipe', recipeId: 'north_lampkeeper_insignia' },
          { type: 'gear_recipe', recipeId: 'north_witch_grimoire' },
          { type: 'gear_recipe', recipeId: 'north_knightly_standard' },
          { type: 'gear_recipe', recipeId: 'north_valmont_signet' },
          { type: 'gear_recipe', recipeId: 'north_moonblood_relic' },
          { type: 'gear_recipe', recipeId: 'north_hunter_badge' },
          { type: 'gear_recipe', recipeId: 'north_spirit_fracture' },
          { type: 'gear_recipe', recipeId: 'north_vanguard_banner' },
        ],
        victoryLog: 'Anabel cho dựng lại lều và mở sổ thảo phạt mới. Năm tuyến đường quanh trại đã có thể đi qua.',
      }),
    hunt(1, 'Ca Gác Trên Sườn Trắng', 'Theo dấu ba tổ Người Giữ Đèn quá giờ trở về. Mỗi đợt đưa nhóm Arthur tới một vọng gác bị vùi trong tuyết.',
      [['north_lamp_scout', 'north_lamp_pike', 'north_lamp_guard'],
       ['north_lamp_pike', 'north_lamp_guard', 'north_lamp_guard', 'north_lamp_veteran'],
       ['north_lamp_guard', 'north_lamp_veteran', 'north_lamp_veteran', 'north_lamp_scout']],
      { bgm: 'drageshelmfjall', rewardTier: 'normal', hpScalingProfile: 'normal' }),
    hunt(2, 'Khi Phiến Đá Vỡ', 'Thằn lằn dựng khiên bằng một phần ba HP tối đa ở đầu trận và mốc 50%. Phá khiên để nó mất lượt. Khi đứng dậy, nó khóa Bạo Kích cả đội trong 4 lượt chính. Có thể giải debuff này.',
      [['north4_stone_lizard']]),
    hunt(3, 'Lưỡi Kiếm Trong Than', 'Hỏa tích giảm 25% sát thương thường chừng nào đuôi còn nguyên. Ở mốc 70% và 35% HP, thân dừng lại và để lộ đuôi đang nung đỏ.',
      [['north4_emberblade', 'north4_ember_tail']], { victoryEnemyId: 'north4_emberblade' }),
    hunt(4, 'Tiếng Sừng Từ Lòng Đá', 'Song Giác chui xuống đất để tránh sát thương thường và phản công. Kéo nó lên bằng sát thương hiệu ứng. Ở mốc 70% và 35%, nó gọi hộ thú có Khiêu Khích và Che Chắn.',
      [['north4_hollow_horn']], { victoryEnemyId: 'north4_hollow_horn' }),
    hunt(5, 'So Kiếm Bên Lửa Trại', 'Anabel cùng hai kị sĩ, một cung thủ và một xạ thủ nhận lời tỉ thí. Cô đỡ sát thương thường ở vòng lẻ và hồi máu mỗi hai lần đỡ. Khi chịu tổng cộng hơn 4.000 sát thương qua hai vòng liên tiếp có trúng đòn, cô giữ thế đỡ suốt vòng kế tiếp.',
      [['north4_anabel', 'north4_expedition_knight', 'north4_expedition_knight', 'north4_expedition_bow', 'north4_expedition_gunner']],
      { victoryEnemyId: 'north4_anabel', victoryLog: 'Anabel thu kiếm khi thấy nhóm Arthur vẫn giữ được hàng. Cô mời họ về lều dùng bữa.' }),
  ];
  return { abilities, enemies, encounters };
}
