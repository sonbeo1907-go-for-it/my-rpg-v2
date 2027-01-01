import {primaryDamageEffect} from '../core/combat-math.js';
import {statusApplicationChance} from '../core/status-chance.js';
import {STAT_LABELS} from '../core/catalog.js';
import {ELEMENT_NAMES} from '../core/content.js';
import {elementLabel} from '../core/elements.js';
import {selectedTeamCost,spentTeamHits} from '../core/team-resources.js';
import {preferredLifeDebtCost,lifeDebt} from '../core/life-debt.js';
import {previewPaidMp} from '../core/powder-combat.js';
import {SPECIAL_EXCLUSIVE_TYPES,specialSkillStatBonuses} from '../core/exclusive-specials.js';
import {resolveRankedAbility} from '../core/skill-resolver.js';
import {extendedFieldDuration} from '../core/exclusive-field.js';
import {nativeEvasion,evasionBaseSpeed} from '../core/evasion.js';
import {exclusiveDamageEffect,exclusivePassive,exclusivePassives} from '../core/exclusive-hooks.js';
import {exclusiveShieldAmount,previewExclusiveStat} from '../core/exclusive-shield.js';
import {periodicPotency} from '../core/periodic-damage.js';
import { formulaDamage, formulaPower, FORMULA_NAMES } from '../core/formula-field.js';
import { scalingValue, scalingLabel } from '../core/scaling.js';
import {gearSupportMultiplier,previewGearShieldCaster} from '../core/gear-effects.js';
import { damageMultiplier, supportAmount, effectiveStat, speedDamageBonus, speedDamageRatio, mpRestoreAmount, EMERGENCY_HEAL_MULTIPLIER, EMERGENCY_HP_THRESHOLD } from '../core/combat-math.js';
import { mpCost, hpCost, resourceCost,mpPaymentCap,mpPaymentRatio,paidMpDamageEffect } from '../core/conditional-combat.js';
import {scaledTeamEffect,teamResourceDefinition,scaledSpentTeamEffect,teamSpendStatBonuses} from '../core/team-resources.js';
import { battleMaxMp,battleStat } from '../core/stat-values.js';

// Shared presentation for preparation previews and combat commands.
// Numeric previews use the same multiplier / support rounding as the battle engine.
export function skillDescription(skill) {
  if (skill.description) return skill.description;
  if (skill.id === '$attack' && new Set(skill.effects.map(effect => effect.damageType)).size > 1) return 'Đòn cơ bản không tốn MP. Phần vật lí tính qua DEF, phần ma pháp tính qua RES.';
  return skill.id === '$defend'
    ? 'Giảm 40% sát thương đến hết lượt kế tiếp và hồi ngay 5% MP tối đa (làm tròn lên, không vượt MP tối đa).'
    : 'Đòn cơ bản, không tốn tài nguyên.';
}

export function skillCost(skill, actor, battle) {
  const costs = [];
  if(skill.cost?.currentMp){
    const cap=mpPaymentCap(skill,actor);
    const estimate=actor?.mp!==undefined ? mpCost(skill,actor,battle)+' MP' : percent(mpPaymentRatio(skill,actor))+' MP hiện tại';
    costs.push(estimate+(cap===null?'':' · tối đa '+cap+' MP'));
  }
  if(skill.cost?.preferLifeDebtRatio){const n=Math.ceil(actor.stats.maxHp*skill.cost.preferLifeDebtRatio);costs.push('Ưu tiên '+n+' Thế Chấp ('+Math.round(skill.cost.preferLifeDebtRatio*100)+'% HP tối đa) · Không đủ: '+mpCost({...skill,cost:{mp:skill.cost.mp}},actor)+' MP');if(actor.hp!==undefined)costs.push('Hiện tại: '+(preferredLifeDebtCost(skill,actor)?n+' Thế Chấp':mpCost(skill,actor)+' MP'));}
  if(skill.cost?.consumeAllLifeDebt)costs.push('Toàn bộ Thế Chấp'+(actor.hp!==undefined?' ('+lifeDebt(actor)+' HP)':''));
  if(skill.cost?.preferTeamResource){const r=skill.cost.preferTeamResource,name=actor.teamResources?.[r.id]?.name??'Hồn Kiếm';costs.push('Ưu tiên '+(r.all?'toàn bộ (ít nhất '+r.min+')':r.amount)+' '+name+' · Thiếu: '+mpCost({...skill,cost:{mp:skill.cost.mp}},actor)+' MP');if(battle)costs.push('Hiện tại: '+(selectedTeamCost(battle,actor,skill)?(r.all?battle.teamResources?.[actor.team]?.[r.id]?.value:r.amount)+' '+name:mpCost(skill,actor,battle)+' MP'));}
  const preferred=skill.cost?.preferResource;
  if (preferred) {
    const name=actor.resources[preferred.id].name;
    costs.push('Ưu tiên '+preferred.amount+' '+name+' · Thiếu tầng: '+skill.cost.mp+' MP');
    if (actor.resourceValues) costs.push('Hiện tại: '+(resourceCost(skill,actor) ? preferred.amount+' '+name : mpCost(skill,actor)+' MP'));
  }
  if (skill.cost?.mp && !preferred && !skill.cost?.preferLifeDebtRatio && !skill.cost?.preferTeamResource) {
    const base=mpCost(skill,actor);
    const cap=actor.passive?.type==='extra_mp_damage' && skill.effects.some(effect=>effect.type==='damage') ? Math.ceil(base*actor.passive.extraCostRatio) : 0;
    const extra=actor.mp===undefined?cap:Math.min(cap,Math.max(0,actor.mp-base));
    costs.push((extra ? base+'–'+(base+extra) : base)+' MP'+(base<skill.cost.mp?' (gốc '+skill.cost.mp+')':''));
  }
  if (skill.cost?.resource) {
    const cost = skill.cost.resource;
    const name = actor.resources[cost.id].name;
    costs.push(`${cost.all ? `Toàn bộ ${name}${cost.min?' (ít nhất '+cost.min+')':' đang có'}` : `${cost.amount} ${name}`}${cost.consumeAt === 'after' ? ' · Tiêu sau khi thi triển' : ''}`);
  }
  if(skill.cost?.teamResource){const r=skill.cost.teamResource,name=actor.teamResources?.[r.id]?.name??'Bằng Chứng Đanh Thép';costs.push(r.all?'Toàn bộ '+name+' (ít nhất '+r.min+')':r.amount+' '+name);}
  if(skill.cost?.hpMaxRatio)costs.push(hpCost(skill,actor)+' HP ('+Math.round(skill.cost.hpMaxRatio*100)+'% HP tối đa)');
  if (skill.requiresFormula) costs.push('Cần Đại Đồ Thức'+(skill.minFormulaEntries?' · '+skill.minFormulaEntries+' dấu':''));
  if (skill.requiresResource) costs.push('Cần '+skill.requiresResource.min+' '+actor.resources[skill.requiresResource.id].name);
  const exitCooldown=actor.combatModes?.[skill.effects?.find(e=>e.type==='enter_mode')?.mode]?.exitCooldown;
  if(exitCooldown?.abilityId===skill.id)costs.push('Hồi chiêu sau khi rời dạng: '+exitCooldown.rounds+' vòng');
  const initialCooldownZero=exclusivePassives(actor).some(p=>p.type==='initial_cooldown_zero'&&p.abilityIds?.includes(skill.id));
  if(skill.initialCooldown)costs.push(initialCooldownZero?'Khởi đầu: sẵn sàng nhờ Trấn Phái':'Khởi đầu: '+skill.initialCooldown+' vòng');
  if (skill.cooldown) costs.push(`Hồi chiêu: ${skill.cooldown} vòng`);
  return costs.join(' · ') || 'Không tốn MP';
}

export const TARGET_NAMES = {
  enemy_splash: 'Mục tiêu chính và hai ô kề', enemy: 'Một kẻ địch', all_enemies: 'Mọi kẻ địch', random_enemies: 'Kẻ địch ngẫu nhiên',
  ally: 'Một đồng đội', all_allies: 'Toàn đội', adjacent_allies: 'Hai ô kề', self: 'Bản thân'
};

export function passiveDescription(actor, content) {
  const passive = actor.passive;
  if(['damage_penetration','element_received_charge','powder_ally_followup','spent_shared_damage','base_speed_physical_guard','altered_defense_damage','vampire_contingency','received_damage_counter','element_ally_charge','spent_team_resource_stat','mp_stat_conversion','formation_stance','mode_support_charge'].includes(passive?.type))return passive.name+': '+passive.description;
  if (!passive) return null;
  if(['target_study','team_damage_guard','guild_leadership','critical_breaker','round_attack_growth','element_weakness_critical','team_mp_charge_mode'].includes(passive.type))return passive.name+': '+passive.description;
  if (['unbuffed_target_damage','agony_revenant','ally_support_followup','kill_mp_discount','target_debuff_damage','end_round_team_mp','shield_break_mp','shielded_damage_bonus','debuff_received_heal','formula_scholar','dot_potency_bonus','attack_status','shield_survival_followup','low_hp_damage','target_buff_damage','ally_skill_counter','enemy_support_counter'].includes(passive.type)) return passive.name+': '+passive.description;
  if (passive.type==='detonation_base_growth') return passive.name+': '+passive.description;
  if (passive.type==='later_target_base_stat') return passive.name+': '+passive.description+' +'+passive.amount+' '+(passive.stat==='magic'?'MAG':'ATK')+'.';
  if (passive.type==='combat_mode') return passive.name+': '+passive.description;
  if (["extra_mp_damage","marked_ally_magic","hp_difference_damage","ally_heal_mp","stat_conversion","end_round_lowest_mp"].includes(passive.type)) return `${passive.name}: ${passive.description}`;
  if (['team_flat_self', 'team_flat_aura'].includes(passive.type)) {
    const names = { attack: 'ATK', magic: 'MAG', defense: 'DEF', resistance: 'RES', speed: 'SPD' };
    const group = passive.tag === 'valmont' ? 'Valmont' : passive.tag;
    const bonus = Object.entries(passive.modifiers).map(([key, value]) => `+${value} ${names[key]} căn bản`).join(', ');
    const recipient = passive.type === 'team_flat_self' ? `cho bản thân, với mỗi ${group} trong đội${passive.excludeSelf ? ' trừ bản thân' : ' (gồm bản thân)'}` : `cho mọi thành viên ${group}, với mỗi ${group} trong đội${passive.countSelf ? ' (gồm bản thân)' : ' trừ người cấp nội tại'}`;
    return `${passive.name}: ${bonus} ${recipient}. Cộng trước buff %, chốt theo đội hình lúc bắt đầu trận; đồng đội gục không làm mất bonus. Nhân vật ngoài đội chưa được cộng bonus đội hình trong preview.`;
  }
  if(passive.type==='defend_adjacent_mp')return passive.name+': khi dùng Phòng thủ, hồi '+percent(exclusivePassive(actor,'defend_adjacent_support')?.ratio??passive.ratio)+' MP tối đa hiện tại cho hai đồng đội ở hai ô kề, nối vòng ô 1 và 4. Không tính bản thân, ô trống hoặc người đã gục.';
  if (passive.type === 'end_turn_mp_regen') return `${passive.name}: cuối lượt của chính mình, hồi ${percent(passive.ratio)} MP tối đa cho từng đồng đội còn sống, tăng thành ${percent(passive.ratio * passive.tagMultiplier)} với ${passive.tag === 'valmont' ? 'Valmont' : passive.tag} (gồm bản thân nếu đúng nhóm). Làm tròn lên, không vượt MP tối đa; bị choáng vẫn hồi, đã gục thì không kích hoạt.`;
  if (passive.type === 'field_growth') {
    const label = { attack: 'ATK', magic: 'MAG', defense: 'DEF', resistance: 'RES', speed: 'SPD' }[passive.stat];
    return `${passive.name}: mỗi đầu lượt còn ${content?.statuses[passive.statusId]?.name ?? 'đám mây'}, tăng ${percent(passive.ratio)} ${label} trước đòn mây, tối đa ${percent(passive.ratio * passive.maxStacks)}. ${label} tính trên chỉ số nền gồm trang bị, cộng tỷ lệ với buff khác. Mây hết hoặc người gọi gục thì mất toàn bộ bonus. Mây đánh tự động không hưởng/tiêu buff đòn kế tiếp.`;
  }
  if (passive.type === 'resource_stat_boost') {
    const names = { attack: 'ATK', magic: 'MAG', defense: 'DEF', resistance: 'RES', speed: 'SPD' };
    const resource = actor.resources[passive.resource];
    return `${passive.name}: mỗi ${resource.name} tăng ${percent(passive.ratio)} ${names[passive.stat]} trên chỉ số nền gồm trang bị; tối đa ${resource.max} điểm (+${percent(passive.ratio * resource.max)}). Hiệu lực thay đổi ngay khi tích hoặc tiêu điểm, cộng tỷ lệ với buff/debuff chỉ số khác.`;
  }
  if (passive.type === 'stat_boost') {
    const names = { attack: 'ATK', magic: 'MAG', defense: 'DEF', resistance: 'RES', speed: 'SPD' };
    return `${passive.name}: ${Object.entries(passive.modifiers).map(([key, amount]) => `${amount >= 0 ? '+' : '−'}${percent(Math.abs(amount))} ${names[key]} vĩnh viễn (${number(actor.baseStats?.[key] ?? actor.stats[key])} ${actor.gearBonuses?.[key] ? 'nền gồm gear' : 'cơ bản'} → ${number(effectiveStat(actor, key))})`).join('; ')}. Buff trong trận cộng tỷ lệ trên chỉ số nền${actor.gearBonuses ? ' gồm gear' : ''}.`;
  }
  if(passive.type==='team_critical_support'||passive.suppressArenaCounters)return passive.description;
  if (passive.type === 'damage_reduction') return `${passive.requiresStatus?`Khi có ${content.statuses[passive.requiresStatus].name}, giảm`:'Luôn giảm'} ${Math.round(passive.amount * 100)}% sát thương nhận.`;
  if (passive.type === 'shield_break_attack_buff') {
    const status = content?.statuses[passive.statusId];
    return `${passive.name}: khi tự đánh vỡ khiên của kẻ địch, nhận ${status?.name ?? passive.statusId}. Đòn tấn công kế tiếp gây ${percent(status?.modifiers.attackMultiplier ?? 2)} sát thương (chỉ lấy mức lớn nhất với buff khuếch đại khác). Hiệu lực bắt đầu sau toàn bộ đòn phá khiên, không cộng dồn; Phòng thủ/hỗ trợ giữ buff, đánh lại vỡ khiên sẽ cấp buff mới sau khi dùng buff cũ.`;
  }
  if (passive.type === 'shield_break_status') return `${passive.name}: khi khiên bị đánh vỡ và vẫn còn sống, nhận ${passive.statuses.map(status => `${content?.statuses?.[status.id]?.name ?? status.id}${status.duration ? ` (${status.duration} lượt)` : ''}`).join(', ')}.`;
  if (passive.type === 'speed_damage') return `${passive.name}: cộng ${percent(passive.ratio)} SPD hiện tại vào sát thương gốc của mỗi nhát vật lí, trước phòng thủ và điểm yếu. Áp dụng cho đánh thường và kỹ năng; tốc độ từ gear và buff đều có hiệu lực.`;
  if (passive.type === 'shield_break_heal') return `Khi khiên do ${actor.name} tạo bị phá, hồi tối đa ${Math.round(actor.stats.magic * passive.multiplier)} HP cho người mang khiên nếu cả hai còn đứng vững.`;
  if(passive.type==='dodge_counter'&&passive.evasion)return passive.name+': né vật lý và phép '+percent(nativeEvasion(actor,'physical'))+'; né thành công phản công và gắn 2 Sơ hở Quang, một lần mỗi vòng. SPD căn bản gồm trang bị, không gồm buff %.';
  if (passive.type === 'true_strike') return passive.description;
  if (passive.type === 'dodge_counter') return `Né thành công sẽ phản công có Hội Tâm và tạo 1 ${actor.resources[passive.resource].name}, tối đa một lần mỗi vòng.`;
  if (passive.type === 'magic_followup_mp') {
    const effect = content?.abilities[passive.followUpAbility]?.effects[0];
    const attack = effect ? `${percent(effect.multiplier ?? 1)} MAG hệ ${effect.element.toUpperCase()}` : 'một đòn phép';
    return `${passive.name}: mỗi vòng một lần, khi đồng đội khác gây sát thương phép đơn mục tiêu lên kẻ địch còn sống, liên kích ${attack} và tích 1 ${actor.resources[passive.resource].name}. Đòn của bản thân không kích hoạt liên kích. Đầu lượt nếu có ít nhất ${passive.threshold} ${actor.resources[passive.resource].name}, tiêu hết để hồi ${percent(passive.mpRestoreRatio)} MP tối đa cho mỗi đồng đội còn sống, gồm bản thân. Liên kích (FuA) không kích hoạt liên kích khác.`;
  }
  return null;
}

const number = value => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value);
const percent = value => `${number(value * 100)}%`;

export function skillPreviewOptions(skill, actor, content) {
  const controls = [];
  if(actor.teamResources?.gunpowder&&previewPaidMp(skill,actor)>=5)controls.push({key:'powderSpent',label:'Thuốc Súng giả định',min:0,max:Math.min(6,Math.floor(previewPaidMp(skill,actor)/5))});
  if(skill.cost?.preferTeamResource)controls.push({key:'teamSpent',label:'Hồn Kiếm tiêu giả định',min:0,max:skill.cost.preferTeamResource.all?10:skill.cost.preferTeamResource.amount});
  if(skill.cost?.teamResource?.all){const r=skill.cost.teamResource;controls.push({key:'teamSpent',label:(actor.teamResources?.[r.id]?.name??'Bằng Chứng')+' tiêu giả định',min:r.min,max:actor.teamResources?.[r.id]?.max??6});}
  if(skill.formationVariants)controls.push({key:'formationPosition',label:'Vị trí giả định',min:1,max:4,initial:(actor.formationSlot??0)+1});
  const shared=skill.effects.find(e=>e.teamResourceScaling)?.teamResourceScaling;if(shared)controls.push({key:'teamResourceStacks',label:(actor.teamResources?.[shared.id]?.name??'Tài nguyên đội')+' giả định',min:0,max:actor.teamResources?.[shared.id]?.max??6});
  if (skill.effects.some(effect=>effect.formulaScaling)) controls.push({key:'formulaCorrect',label:'Số dấu đúng vị trí giả định',min:0,max:3},{key:'formulaContributors',label:'Đồng đội góp dấu khác nhau',min:0,max:actor.passive?.maxSources??3});
  if (actor.passive?.type==='target_debuff_damage' && skill.effects.some(effect=>effect.type==='damage')) controls.push({key:'debuffCount',label:'Số loại debuff trên mục tiêu',min:0,max:Math.ceil(actor.passive.cap/actor.passive.ratio)});
  if((actor.passive?.type==='target_buff_damage'||skill.effects.some(e=>e.perTargetBuff))&&skill.effects.some(e=>e.type==='damage'))controls.push({key:'buffCount',label:'Số loại buff đang có trên mục tiêu',min:0,max:Math.max(...skill.effects.map(e=>e.maxTargetBuffs??0),actor.passive?.type==='target_buff_damage'?Math.ceil(actor.passive.cap/actor.passive.ratio):0)});
  if (actor.passive?.type === 'field_growth' && skill.effects.some(effect => effect.type === 'damage')) controls.push({ key: 'fieldStacks', label: 'Uy lôi giả định', min: 0, max: actor.passive.maxStacks });
  if (skill.effects.some(effect => effect.perResource) && skill.cost?.resource?.all) {
    const resource = skill.cost.resource;
    controls.push({ key: 'spent', label: `${actor.resources[resource.id].name} giả định`, min: resource.min ?? 1, max: actor.resources[resource.id].max });
  }
  const mark = skill.effects.find(effect => effect.consumeStatus && effect.perStack);
  if (mark) controls.push({ key: 'stacks', label: `${content.statuses[mark.consumeStatus].name} trên mỗi mục tiêu`, min: 0, max: content.statuses[mark.consumeStatus].maxStacks ?? 1 });
  if (skill.effects.some(effect => effect.lowHpBonus) || actor.passive?.type==='low_hp_damage' && skill.effects.some(effect=>effect.type==='damage')) controls.push({ key: 'hpPercent', label: 'HP người dùng (%)', min: 1, max: 100 });
  return controls;
}

export function skillScaling(skill, actor, content, choices = {}) {
  if(choices.formationPosition!==undefined)actor={...actor,formationSlot:choices.formationPosition-1};
  skill=resolveRankedAbility(content,actor,skill);
  const lines = [];
  const valueOf = key => choices.live ? battleStat(content, actor, key,false,bonuses[key]??0,choices.baseStatBonuses?.[key]??0) : effectiveStat(actor, key,bonuses[key]??0);
  const cost = resourceCost(skill,actor);
  const resourceName = cost ? actor.resources[cost.id].name : '';
  const sharedCost=(skill.cost?.teamResource??skill.cost?.preferTeamResource),teamSpent=choices.teamSpent??(sharedCost?.all?sharedCost.min:sharedCost?.amount??0);
  const spent = choices.spent ?? (cost?.all ? actor.resources[cost.id].max : cost?.amount ?? 0);
  const bonuses=specialSkillStatBonuses(actor,skill,{spentResource:cost?.id,spent,fullExtraPayment:actor.passive?.type==='extra_mp_damage'&&skill.cost?.mp>0&&skill.effects.some(e=>e.type==='damage')&&(actor.mp===undefined||actor.mp>=mpCost(skill,actor)+Math.ceil(skill.cost.mp*actor.passive.extraCostRatio))});
  for(const[k,n]of Object.entries(teamSpendStatBonuses(actor,skill,teamSpent)))bonuses[k]=(bonuses[k]??0)+n;
  const perPerson = skill.target === 'all_allies' ? '/người' : '';
  for (const authoredEffect of skill.effects) {
    const effect=spentTeamHits(exclusiveDamageEffect(actor,skill.id,formulaDamage(scaledSpentTeamEffect(scaledTeamEffect(content,authoredEffect,choices.teamResourceStacks??0),teamSpent),{correct:choices.formulaCorrect??0})),teamSpent);
    if (effect.type==='formula_field') lines.push('Đại Đồ Thức: '+effect.durationRounds+' vòng · '+effect.sequence.map(tag=>FORMULA_NAMES[tag]).join(' → ')+'.');
    if (effect.type==='edit_formula') lines.push('Đổi chỗ hai dấu hoặc viết lại một dấu; viết lại mang nguồn người hiệu chỉnh.');
    if (effect.type==='end_formula') lines.push('Kết thúc Đại Đồ Thức sau khi thi triển.');
    if (effect.type === 'turn_order_field') lines.push((effect.kind==='speed_shift'?'Toàn đội +'+Math.round(effect.allySpeed*100)+'% SPD, toàn địch '+Math.round(effect.enemySpeed*100)+'% SPD; hiệu ứng bàn đấu. ':'Đồng minh đi trước, đối thủ đi sau; giữ SPD trong từng phe. ')+extendedFieldDuration(actor,skill.id,effect)+' vòng, tính cả vòng thi triển.');
    if(effect.type==='steal_base_stat')lines.push('Cướp '+percent(effect.ratio)+' '+({attack:'ATK',magic:'MAG',defense:'DEF',resistance:'RES',speed:'SPD'}[effect.stat])+' căn bản; tối đa +'+effect.cap+' đang giữ. Hộ ấn chặn cả lượt cướp; buff và debuff có thể bị xóa riêng.');
    if(effect.spentTeamResourceScaling){const r=effect.spentTeamResourceScaling;lines.push('Tiêu '+teamSpent+' Bằng Chứng: '+percent(effect.multiplier)+' ATK. Đủ '+r.fullSpend.at+': +'+percent(r.fullSpend.damageBonus)+' sát thương, xuyên '+percent(r.fullSpend.penetration)+' DEF.');}
    if (effect.type === 'damage') {
      const stat = scalingLabel(effect,{maxHp:'HP tối đa',attack:'ATK',magic:'MAG',defense:'DEF',resistance:'RES',speed:'SPD'});
      let formula = effect.primaryMultiplier !== undefined ? `${percent(effect.primaryMultiplier)} ${stat} mục tiêu chính / ${percent(effect.multiplier)} ${stat} còn lại` : `${percent(effect.multiplier ?? 1)} ${stat}`;
      if(effect.divideAmongTargets)formula+=' chia đều cho mọi địch';
      if(effect.primaryPerResource!==undefined)formula+=' + '+percent(effect.primaryPerResource)+'/'+percent(effect.perResource)+' '+stat+' chính/kề mỗi '+resourceName+' đã tiêu';
      else if (effect.perResource) formula += ` + ${percent(effect.perResource)} ${stat} mỗi ${resourceName} đã tiêu`;
      if(effect.fullStackCriticalChance)lines.push('Đủ '+content.statuses[effect.consumeStatus].maxStacks+' '+content.statuses[effect.consumeStatus].name+': +'+percent(effect.fullStackCriticalChance)+' tỷ lệ Bạo Kích. Tiêu Luận Chứng sau đòn đánh.');
      if (effect.perStack) formula += ` + ${percent(effect.perStack)} ${stat} mỗi ${content.statuses[effect.consumeStatus].name}`;
      if(effect.perTargetBuff)formula+=' + '+percent(effect.perTargetBuff)+' '+stat+' mỗi buff địch (tối đa '+effect.maxTargetBuffs+')';
      if (effect.lowHpBonus) formula += ` + tối đa ${percent(effect.lowHpBonus)} ${stat} theo tỷ lệ HP đã mất`;
      const speedRatio = speedDamageRatio(actor, effect.damageType, effect.speedMultiplier ?? 0);
      if (speedRatio > 0) formula += ` + ${percent(speedRatio)} SPD`;
      if(effect.additionalElements)lines.push('Nguyên tố: '+elementLabel(effect,ELEMENT_NAMES)+' · điểm yếu chỉ áp dụng một lần.');
      if(effect.paidMpScaling){
        const paid=mpCost(skill,actor);
        lines.push((actor.mp===undefined?'Tối đa '+percent(effect.multiplier):percent(paidMpDamageEffect(skill,actor,effect,paid).multiplier))+' MAG · đạt trần ở '+mpPaymentCap(skill,actor)+' MP');
        continue;
      }
      const hitPrefix = effect.hits > 1 ? `${effect.hits} hit × (` : '';
      const hybrid = new Set(skill.effects.filter(effect => effect.type === 'damage').map(effect => effect.damageType)).size > 1;
      lines.push(`${effect.to==='primary'?'Mục tiêu chính · ':''}Hệ số${hybrid ? effect.damageType === 'physical' ? ' phần vật lí (tính DEF)' : ' phần ma pháp (tính RES)' : ''}: ${hitPrefix}${formula}${hitPrefix ? ')' : ''}.`);
      if (actor.passive?.type === 'field_growth' && !choices.live) {
        const passive = actor.passive;
        const growth = choices.fieldStacks ?? actor.statuses?.find(status => status.id === passive.statusId)?.growth ?? 0;
        const assumed = { ...actor, statuses: [{ id: passive.statusId, growth }] };
        const label = { attack: 'ATK', magic: 'MAG', defense: 'DEF', resistance: 'RES', speed: 'SPD' }[passive.stat];
        lines.push(`Giả định ${growth} ${passive.name}: +${percent(growth * passive.ratio)} ${label} → ${number(effectiveStat(assumed, passive.stat))} ${label} trước buff/debuff khác.`);
      }
      if (speedRatio > 0) lines.push(`Phần cộng từ tốc độ ${choices.live ? 'hiện tại' : 'chuẩn bị'}: ${number(speedDamageBonus(actor, effect.damageType, valueOf('speed'), effect.speedMultiplier ?? 0))} sát thương mỗi nhát, trước phòng thủ${effect.speedMultiplier && actor.passive?.type === 'speed_damage' ? ', đã gồm nội tại' : ''}.`);
      if (effect.perResource || effect.perStack || effect.lowHpBonus || effect.perTargetBuff) {
        const stacks = choices.stacks ?? (content.statuses[effect.consumeStatus]?.maxStacks ?? 0);
        const multiplier = damageMultiplier(effect, { spent, stacks, hpRatio: (choices.hpPercent ?? 100) / 100,buffs:choices.buffCount??0 });
        const primary=effect.primaryPerResource===undefined?'':percent(damageMultiplier(primaryDamageEffect(effect,true),{spent}))+' '+stat+' chính / ';
        lines.push(`Hệ số ${choices.live ? 'với trạng thái hiện tại' : 'theo giả định'}: ${primary}${effect.hits > 1 ? `${effect.hits} hit × ` : ''}${percent(multiplier)} ${stat}${primary?' ô kề':''}.`);
        if (actor.passive?.type === 'resource_stat_boost' && actor.passive.resource === cost?.id && !choices.live) {
          const passive = actor.passive;
          const assumed = { ...actor, resourceValues: { ...actor.resourceValues, [cost.id]: spent } };
          lines.push(`Với ${spent} ${resourceName}: +${percent(spent * passive.ratio)} ${stat} nền → ${number(effectiveStat(assumed, passive.stat))} ${stat} trước buff/debuff trong trận.`);
        }
      }
      if (cost?.consumeAt === 'after') lines.push('Giữ bonus chỉ số từ tài nguyên khi gây sát thương, tiêu số điểm đã dùng sau khi thi triển.');
      if(effect.bonusVsExposure)lines.push('Gây thêm '+percent(effect.bonusVsExposure)+' sát thương nếu mục tiêu đang có Sơ hở bất kỳ.');
      if (effect.penetration) lines.push(`Xuyên ${percent(effect.penetration)} ${effect.damageType === 'physical' ? 'DEF' : 'RES'} của mục tiêu.`);
      if (effect.formulaScaling) { const power=formulaPower(actor,{correct:choices.formulaCorrect??0,contributors:choices.formulaContributors??0});lines.push((choices.live?'Hiện tại':'Giả định')+': '+power.correct+'/3 dấu đúng · +'+power.baseMagic+' MAG căn bản cho cả ba hit.'); }
      if (effect.unavoidable) lines.push('Hội Tâm: bỏ qua né tránh.');
    }
    if(effect.spentLifeDebtRatio!==undefined){lines.push('Bản thân hồi '+percent(effect.spentLifeDebtRatio)+' khoản Thế Chấp vừa tiêu. Xóa nợ trước khi hồi; Vết Thương Sâu vẫn giảm hồi.');continue;}
    if(effect.targetMaxHpRatio!==undefined){lines.push('Hồi '+percent(effect.targetMaxHpRatio)+' HP tối đa của người nhận.');continue;}
    if (effect.type === 'heal' || effect.type === 'shield') {
      const label = scalingLabel(effect,{attack:'ATK',magic:'MAG',defense:'DEF',resistance:'RES'});
      const prepared=effect.type==='shield'?previewGearShieldCaster(actor,skill,content):actor;
      const readStat=prepared===actor?valueOf:key=>battleStat(content,prepared,key,false,bonuses[key]??0,choices.baseStatBonuses?.[key]??0);
      const value = scalingValue(effect,readStat);
      const formula = [effect.multiplier ? `${percent(effect.multiplier)} ${label}` : '', effect.flat ? number(effect.flat) : ''].filter(Boolean).join(' + ') || '0';
      const amount = Math.round(supportAmount(effect, value)*gearSupportMultiplier(actor,effect.type,skill));
      lines.push(`${effect.type === 'shield' ? 'Khiên' : 'Hồi phục'}: ${formula} → ${number(amount)} ${effect.type === 'shield' ? 'khiên' : 'HP'}${perPerson}.`);
      if (effect.durationRounds) lines.push('Khiên tồn tại '+effect.durationRounds+' vòng, tính cả vòng thi triển; hết thời hạn không kích hoạt hiệu ứng vỡ khiên.');
      if (effect.type === 'heal' && effect.emergency) lines.push(`Khi mục tiêu còn ≤${percent(EMERGENCY_HP_THRESHOLD)} HP: lượng hồi ×${number(EMERGENCY_HEAL_MULTIPLIER)} → ${number(Math.round(supportAmount(effect, value, true)*gearSupportMultiplier(actor,effect.type,skill)))} HP${perPerson}.`);
    }
    if(effect.onHitDispelCount)lines.push('Nếu gây sát thương HP hoặc khiên: xóa '+effect.onHitDispelCount+' buff trên mục tiêu trúng đòn.');
    if (effect.type === 'revive') {
      const hp=percent(effect.hpRatio ?? 1), mp=percent(effect.mpRatio ?? 1);
      lines.push(`Hồi sinh toàn đội: người đã gục trở lại với ${hp} HP tối đa; cả đội được hồi về ${hp} HP và ${mp} MP tối đa.`);
      lines.push('Người hồi sinh không hành động trong vòng đang diễn ra; hiệu ứng bất lợi trên người đã gục bị xóa.');
    }
    if (effect.type === 'resource') {
      const recipient = effect.to === 'self' || skill.target === 'self' ? ' cho bản thân' : '';
      if (effect.resource === 'mp' && effect.maxMpRatio !== undefined) {
        const formula = `${effect.amount ? `${effect.amount} + ` : ''}${percent(effect.maxMpRatio)} MP tối đa`;
        const amount = recipient ? ` → ${number(mpRestoreAmount(effect, choices.live?battleMaxMp(content,actor):actor.stats.maxMp))} MP${recipient}` : ' của người nhận';
        lines.push(`Hồi ${formula}${amount}; phần theo tỷ lệ làm tròn lên, không vượt MP tối đa.`);
      } else lines.push(`${effect.resource === 'mp' ? 'Hồi' : 'Tạo'} ${effect.amount} ${effect.resource === 'mp' ? 'MP' : actor.resources[effect.resource]?.name ?? effect.resource}${recipient}.`);
    }
    if(effect.mpDrainRatio)lines.push('Hút '+percent(effect.mpDrainRatio)+' MP tối đa của mỗi địch trúng đòn, không vượt MP đang có.');
    if(effect.onHitStatus?.charges)lines.push(content.statuses[effect.onHitStatus.status].name+': '+effect.onHitStatus.charges+' lần dùng kỹ năng tiêu MP.');
    if(effect.onHitStatus?.moonlightMultiplier)lines.push('Có Chúc Phúc hoạt động: '+Object.entries(content.statuses[effect.onHitStatus.status].modifiers).map(([key,n])=>'−'+percent(Math.abs(n)*effect.onHitStatus.moonlightMultiplier)+' '+STAT_LABELS[key]).join(' · ')+'.');
    if(effect.lifeStealRatio)lines.push('Hút máu '+percent(effect.lifeStealRatio)+' sát thương HP thực gây ra; không tính khiên hoặc overkill.');
    if(effect.type==='shield'&&effect.primaryMultiplier!==undefined)lines.push('Mục tiêu chính: '+percent(effect.primaryMultiplier)+' '+scalingLabel(effect,{defense:'DEF',speed:'SPD'})+'; các đồng đội còn lại: '+percent(effect.multiplier)+' cùng chỉ số.');
    if(effect.moonlightDouble)lines.push('Khi có Chúc Phúc cùng phe, chỉ số căn bản được cấp gấp đôi.');
    if(effect.entryTargetStatus){
      const mode=actor.combatModes[effect.mode],mark=content.statuses[effect.entryTargetStatus.id];
      const duration=mode.lifetime==='rounds'?mode.durationRounds+' vòng':mode.durationTurns+' lượt chính';
      lines.push('Có ít nhất '+effect.entryTargetStatus.min+' '+mark.name+' trước khi dùng chiêu: '+(effect.refreshActiveMode?'vào hoặc làm mới ':'vào ')+mode.name+' trong '+duration+'. '+mode.description);
    }
    if(effect.type==='enter_mode'&&actor.combatModes[effect.mode].debuffAttack){const mode=actor.combatModes[effect.mode],f=effect.rankDamageFactor??1;lines.push('Đầu vòng sau: '+percent(content.abilities[mode.roundStartAbility].effects[0].multiplier*f)+' ATK toàn địch và Bài Ca Liên kích '+percent(content.abilities[mode.roundStartAbility].effects[1].multiplier*f)+' ATK Chúc Phúc. Cuối vòng: '+percent(content.abilities[mode.roundEndAbility].effects[0].multiplier*f)+' ATK toàn địch, khiên '+percent(content.abilities[mode.roundEndAbility].effects[1].multiplier*f)+' ATK toàn đội.');}
    if(effect.type==='enter_mode'&&actor.combatModes[effect.mode].moonlightField){const f=actor.combatModes[effect.mode].moonlightField;lines.push('Địch −20% ATK/MAG và nhận thêm 30% sát thương Nguyệt. Đầu vòng giải 1 debuff và cấp Hộ Ấn toàn đội; có Chúc Phúc thì cuối vòng gây '+percent(content.abilities[f.roundEndAbility].effects[0].multiplier*(effect.rankDamageFactor??1))+' HP tối đa, loại đòn và hệ theo Chúc Phúc.');}
    if(effect.type==='extend_debuffs')lines.push('Kéo dài debuff còn thời hạn trên toàn địch thêm '+effect.turns+' lượt.');
    if(effect.type==='command_moonlight'){const f=effect.rankDamageFactor??1,d=content.moonlightBlessings[effect.blessingId];lines.push('Ra lệnh '+d.name+' Liên kích'+(effect.multiplier?' · '+(effect.primaryMultiplier?percent(effect.primaryMultiplier*f)+' chính / ':'')+percent(effect.multiplier*f)+(effect.primaryMultiplier?' còn lại':'')+' '+(d.stat==='magic'?'MAG':'ATK')+' Chúc Phúc':'')+(effect.spendResource?' mỗi đợt · tối đa '+effect.spendResource.max+' đợt, mỗi đợt tiêu 1 '+actor.resources[effect.spendResource.id].name+(effect.targetMode==='selected'?' · chỉ mục tiêu có hạt giống':' · toàn địch, cả chuỗi tiêu 1 Sơ Hở Ám mỗi địch'):'')+'; không thay đợt tự động hoặc làm mới thời hạn.');}
    if(effect.type==='reduce_cooldowns')lines.push('Giảm '+effect.amount+' vòng hồi chiêu đang có, không xuống dưới 0.');
    if(effect.selectAlly)lines.push('Chọn đồng đội Hồn Kiếm khác còn sống ở ô nhỏ nhất; thiếu mục tiêu thì chỉ bản thân nhận lượt.');
    if(effect.onHitStatus?.chanceScaling){const q=effect.onHitStatus.chanceScaling;lines.push('Choáng: '+Number((statusApplicationChance(content,{...actor,statuses:actor.statuses??[]},q)*100).toFixed(1))+'%, tối đa '+Number(q.cap*100)+'% tại '+q.at+' '+STAT_LABELS[q.stat]+' ('+(q.basis==='base'?'căn bản':'hiện tại')+'). Boss miễn nhiễm.');}
    if(effect.requiresDamageHit)lines.push('Cần mục tiêu thực sự nhận sát thương HP hoặc khiên từ chiêu.');
    if(effect.onHitStatus?.primaryStacks)lines.push('Sơ Hở: '+effect.onHitStatus.primaryStacks+' tầng ở mục tiêu chính / '+effect.onHitStatus.stacks+' ở mục tiêu còn lại.');
    if (effect.type === 'grant_extra_turn') lines.push('Cấp 1 Lượt Thêm trong Vòng Phụ hiện tại; tối đa 1/người/vòng. Không chen lượt chính. Trong Vòng Phụ, chỉ bỏ qua hiệu ứng cấp lượt; vẫn tiêu MP và hồi chiêu.');
    if (effect.onHitStatus) {
      const mark=content.statuses[effect.onHitStatus.status];
      if(mark.exposedElement)lines.push('Mỗi hit trúng gắn '+(effect.onHitStatus.stacks??1)+' '+mark.name+', tối đa '+mark.maxStacks+' tầng; duy trì đến khi hết tầng hoặc bị giải.');
      else if(!mark.persistent){
        const stacks=mark.maxStacks>1?' · tối đa '+mark.maxStacks+' tầng':'';
        const clock=mark.durationClock==='main_turn'?' lượt chính của mục tiêu':' lượt của mục tiêu';
        lines.push('Mỗi hit trúng gắn '+mark.name+' trong '+effect.onHitStatus.duration+clock+stacks+'.');
      }
      if (mark.damageOverTime) lines.push('Độc: '+periodicPotency(mark,actor,valueOf)+' HP mỗi đầu lượt/mỗi tầng, tối đa '+(mark.maxStacks??1)+' tầng. Bỏ qua giáp và khiên; chốt khi gắn độc.');
      if (mark.modifiers && !mark.modifiersPerStack) lines.push(Object.entries(mark.modifiers).map(([key,n])=>(n<0?'−':'+')+percent(Math.abs(n))+' '+({attack:'ATK',magic:'MAG',defense:'DEF',resistance:'RES',speed:'SPD',directDamageTakenBonus:'sát thương trực tiếp nhận'}[key]??key)).join(' · '));
      if (mark.modifiersPerStack) lines.push(Object.entries(mark.modifiers).map(([key,n])=>percent(n)+' '+(key==='resistance'?'RES':key)+' mỗi tầng').join(', '));
    }
    if(effect.type==='dispel')lines.push('Xóa '+(effect.all?'toàn bộ':effect.count)+' buff địch; không xóa khiên hay combatMode.');
    if (effect.type === 'cleanse') lines.push('Giải toàn bộ hiệu ứng bất lợi trên người nhận.');
    if (['status', 'toggle_status'].includes(effect.type)) {
      const status = content.statuses[effect.status];
      const extension=exclusivePassive(actor,'skill_status_duration',skill.id);
      const effectiveDuration=(effect.duration??status.defaultDuration) + (extension?.type==='skill_status_duration' && extension.statusId===effect.status && extension.abilityIds.includes(skill.id) ? extension.extraDuration : 0);
      const duration = status.persistent && effect.duration === undefined ? status.expiresOnShieldGain ? 'đến khi nhận khiên mới' : 'duy trì đến khi tắt hoặc hết trận' : `${effectiveDuration} ${status.durationClock==='round'?'vòng':'lượt của người nhận'}`;
      if(status.bypassedByBuffedAttacker)lines.push('Mỗi tầng giảm '+percent(status.modifiers.damageReduction)+' sát thương; người tấn công đang có buff bỏ qua lớp giảm này. Không tự tiêu tầng.');
      if(status.buffRejection)lines.push(`${status.name}: chặn ${effect.charges??status.buffRejection.charges} buff mới, rồi tiêu hiệu ứng; không xóa buff đang có. Dùng lại làm mới.`);
      if(status.consumeOnPaidSkill)lines.push(`Tăng ${percent(status.mpCostIncrease)} MP tiêu hao cho một lần trả MP thành công; không tiêu với chiêu 0 MP.`);
      if(status.healingDebt)lines.push(`Thế Chấp ${percent(effect.debtMaxHpRatio??status.healingDebt.maxHpRatio)} HP tối đa, cộng nợ tối đa ${percent(status.healingDebt.capMaxHpRatio)}. Hồi HP trả nợ trước; phần dư mới hồi HP. Có thể giải, không tự hết theo lượt.`);
      if(status.healingReceivedReduction)lines.push(`Giảm ${percent(status.healingReceivedReduction)} mọi HP hồi nhận, gồm hút máu · ${duration}.`);
      if(status.shieldReceivedReduction)lines.push(`Giảm ${percent(status.shieldReceivedReduction)} khiên mới nhận; giữ khiên đang có · ${duration}.`);
      if (status.effectImmunity) lines.push(`${status.name}: chặn ${status.effectImmunity.charges} hiệu ứng bất lợi mới${status.effectImmunity.hostileOnly ? ' từ kẻ địch (không chặn hình phạt tự gây)' : ''}, rồi tiêu hiệu ứng khi hết số lần. Không giải hiệu ứng đã có; mỗi debuff tiêu một lần, không chặn cả chiêu nhiều debuff. Dùng lại làm mới, không cộng dồn · ${duration}.`);
      if (effect.type === 'toggle_status') lines.push(`Bật/tắt ${status.name}; dùng lại để xuống ngựa, không cộng dồn.`);
      const labels = { criticalChanceBonus:'tỷ lệ Bạo Kích',criticalDamageBonus:'sát thương Bạo Kích', attack: 'ATK', magic: 'MAG', defense: 'DEF', resistance: 'RES (kháng phép)', speed: 'SPD', damageBonus: 'sát thương gây ra', damageBonusPhysical: 'sát thương vật lí', damageBonusMagical: 'sát thương ma pháp', evasion: 'khả năng né đòn vật lí' };
      for (const [key, value] of Object.entries(effect.appliedModifiers ?? status.modifiers ?? {})) {
        if (key === 'damageVsShielded') lines.push(`Gây thêm ${percent(value)} sát thương nếu mục tiêu có khiên lúc từng hit bắt đầu; so mức lớn nhất với buff khuếch đại khác, áp dụng cả khiên và sát thương tràn vào HP · ${duration}.`);
        else if (key === 'attackMultiplier') lines.push(`Đòn tấn công kế tiếp gây ${percent(value)} sát thương, chỉ lấy mức lớn nhất với buff khuếch đại khác · ${duration}.`);
        else if(key==='maxMp')lines.push('+'+percent(value)+' MP tối đa · '+duration+'; không tự hồi MP.');
        else if (key === 'damageTakenBonus') lines.push(`Nhận thêm ${percent(value)} sát thương · ${duration}.`);
        else lines.push(key === 'damageReduction' ? `Giảm ${percent(value)} sát thương nhận · ${duration}.` : `${value >= 0 ? '+' : '−'}${percent(Math.abs(value))} ${labels[key] ?? key} · ${duration}.`);
      }
      if(status.elementDamageBonus)lines.push('+'+percent(status.elementDamageBonus.ratio)+' khuếch đại sát thương '+ELEMENT_NAMES[status.elementDamageBonus.element]+'.');
      if (status.skipTurn) lines.push(`Bỏ qua hành động trong ${duration}; hiệu ứng đầu lượt vẫn xử lý.`);
      if(status.counterDamageBonus)lines.push('+'+percent(status.counterDamageBonus)+' khuếch đại Phản Công · '+status.damageUses+' lần.');
      else if(status.damageUses)lines.push('Mỗi người: '+status.damageUses+' lần gây sát thương trực tiếp; nhiều hit/diện rộng chỉ tiêu một lần.');
      if (status.regen) lines.push(`Hồi ${percent(status.regen)} HP tối đa của người nhận vào đầu lượt · ${duration}.`);
      if (status.onDamagedResource) lines.push(`Mỗi hit chịu đựng tạo 1 ${actor.resources?.[status.onDamagedResource]?.name ?? status.onDamagedResource} · ${duration}.`);
      if (status.onAttackResource) {
        const trigger = status.onAttackResource;
        lines.push(`Mỗi hành động tấn công có ${percent(trigger.chance)} cơ hội tạo ${trigger.amount ?? 1} ${actor.resources?.[trigger.resource]?.name ?? trigger.resource} sau khi đánh (một lần/hành động) · ${duration}.`);
      }
      if (status.damageOverTime) {
        const dot = status.damageOverTime;
        const scaling = dot.scalingStat === 'attack' ? 'ATK' : 'MAG';
        lines.push(`Độc: ${number(dot.flat ?? 0)} + ${percent(dot.multiplier ?? 0)} ${scaling} → ${number(Math.max(1, supportAmount(dot, valueOf(dot.scalingStat))))} HP mỗi đầu lượt mục tiêu, trong ${effect.duration} lần.`);
        lines.push(`Bỏ qua giáp và khiên; không hưởng điểm yếu, không kích hoạt liên kích. ${status.maxStacks?'Cộng dồn tối đa '+status.maxStacks+' tầng; dùng lại làm mới thời hạn và lượng độc mỗi tầng.':'Không cộng dồn; dùng lại làm mới.'} Lượng độc ghi nhận chỉ số lúc sử dụng và vẫn duy trì khi người gây độc gục.`);
      }
      if (status.cover) lines.push(`Nhận đòn đơn mục tiêu thay người nhận · ${duration}.`);
      if (status.taunt) lines.push(`Thu hút các đòn đơn mục tiêu · ${duration}.`);
      if (status.blockResourceGain) lines.push(`Chặn tích tài nguyên · ${duration}.`);
      if (status.maxStacks) lines.push(`Đặt ${status.name}, tối đa ${status.maxStacks} tầng · ${duration}.`);
      if (effect.extraStacksIfPresent) lines.push(`Nếu mục tiêu đã có ${status.name} trước chiêu, gắn thêm ${effect.extraStacksIfPresent} tầng, vẫn tuân thủ giới hạn.`);
      if (status.durationClock === 'round') lines.push('Tính cả vòng thi triển; giảm thời hạn sau toàn bộ Vòng Phụ.');
      if (status.durationClock === 'main_turn') lines.push('Thời hạn giảm theo lượt Vòng Chính của người nhận; Vòng Phụ không giảm thời hạn.');
      if (status.consumeOnAttack) lines.push('Tiêu hiệu ứng sau hành động tấn công tiếp theo.');
      for (const statusId of effect.linkedStatuses ?? []) {
        lines.push(`Buff đi kèm: ${content.statuses[statusId].name} (gỡ cùng trạng thái chính nếu do trạng thái này cấp).`);
        lines.push(...skillScaling({ target: skill.target, effects: [{ type: 'status', status: statusId, appliedModifiers:effect.linkedAppliedModifiers?.[statusId] }] }, actor, content, choices));
      }
    }
  }
  const exclusives=exclusivePassives(actor);
  for(const p of exclusives){
    if(p.abilityIds&&!p.abilityIds.includes(skill.id))continue;
    if(p.type==='after_skill_shield'){
      const stats={attack:'ATK',magic:'MAG',defense:'DEF',resistance:'RES',speed:'SPD'};
      const amount=exclusiveShieldAmount(content,p,skill,key=>previewExclusiveStat(content,actor,key));
      const where=p.target==='all_allies'?'toàn đội':p.target==='self'?'bản thân':'đồng đội HP thấp nhất';
      lines.push(`Trấn Phái · ${p.name}: Khiên ${where} ${number(amount)} (${percent(p.ratio)} ${stats[p.stat]??p.stat} · Rank ${skill.skillRank??1}).`);
    } else {
      lines.push('Trấn Phái · ' + p.name + ': ' + p.description);
    }
  }
  if (actor.passive?.type==='extra_mp_damage' && skill.cost?.mp > 0 && skill.effects.some(effect=>effect.type==='damage')) {
    const cap=Math.ceil(skill.cost.mp*actor.passive.extraCostRatio);
    const available=choices.live ? Math.max(0,actor.mp-skill.cost.mp) : cap;
    const spent=Math.min(cap,available);
    lines.push('Nội tại: tiêu thêm '+spent+'/'+cap+' MP một lần cho cả chiêu → sát thương ×'+number(1+actor.passive.maxDamageBonus*spent/cap)+'; không tính riêng mỗi mục tiêu/hit.');
  }
  if(actor.passive?.type==='spent_team_resource_stat'&&teamSpent>0)lines.push('Nội tại: +'+percent(actor.passive.ratio)+' ATK riêng cho kỹ năng tiêu Bằng Chứng.');
  if(skill.spentTeamStatBonus){const r=skill.spentTeamStatBonus;lines.push('Mỗi Hồn Kiếm tiêu vượt '+r.above+': +'+percent(r.perStack)+' '+STAT_LABELS[r.stat]+' cho chiêu này.');}
  return lines;
}
