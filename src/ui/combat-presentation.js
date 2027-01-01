import {rankedCounterBaseAttack} from '../core/valmont-staff.js';
import {northKe4Targetable} from '../core/north-ke4-rules.js';
import {eligibleSecondaryAlly} from '../core/witch-cycle.js';
import {rankedSupportFollowup} from '../core/support-charge.js';
import {flatMagicSkillTotal,magicalSkillHitCount} from '../core/performance-stage.js';
import {primaryDamageEffect} from '../core/combat-math.js';
import {elementLabel} from '../core/elements.js';
import {selectedTeamCost,spentTeamHits} from '../core/team-resources.js';
import {lifeDebt} from '../core/life-debt.js';
import {projectedPowderSpend,previewPaidMp,nativePenetration,sharedPenetration,spentSharedDamage} from '../core/powder-combat.js';

import {scaledTeamEffect,teamResourceValue,teamResourceDefinition,scaledSpentTeamEffect,teamCostAmount} from '../core/team-resources.js';
import {alteredDefenseBonus} from '../core/tactical-passives.js';
import {isAlive} from "../core/actor-life.js";
import {activeCombatMode,modeLifetime} from '../core/combat-modes.js';
import {resolveRankedAbility,resolveLinkedPassiveAbility} from '../core/skill-resolver.js';
import {exclusiveDamageEffect} from '../core/exclusive-hooks.js';
import { formulaSnapshot, formulaDamage } from '../core/formula-field.js';
import { scalingValue, scalingLabel } from '../core/scaling.js';
import { targetsAsGroup, resourceCost, debuffTypeCount, debuffDamageBonus, buffTypeCount, buffDamageBonus, lowHpDamageBonus, mpCost, paidMpDamageEffect } from '../core/conditional-combat.js';
import { targetsFor, selectedTargets } from '../core/battle.js';
import { damageMultiplier, supportAmount, speedDamageRatio } from '../core/combat-math.js';
import { battleStat } from '../core/stat-values.js';
import { skillBaseStatBonuses } from '../core/turn-order.js';
import { skillPresentation } from './skill-copy.js';
import { skillScaling } from './skill-presentation.js';

export const compactNumber = value => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(value);
const percent = value => `${compactNumber(value * 100)}%`;
const statNames = { criticalChanceBonus:'tỷ lệ Bạo Kích',criticalDamageBonus:'sát thương Bạo Kích', maxHp:'HP tối đa', maxMp:'MP tối đa', attack: 'ATK', magic: 'MAG', defense: 'DEF', resistance: 'RES', speed: 'SPD', evasion: 'né vật lí', damageBonus: 'sát thương', damageReduction: 'giảm sát thương' };

export function combatModeCountdown(actor, round) {
  const mode = activeCombatMode(actor);
  if (!mode || !isAlive(actor)) return null;
  const lifetime = modeLifetime(mode);
  if (lifetime !== 'rounds' && lifetime !== 'turns') return null;
  const roundBased = lifetime === 'rounds';
  const remaining = roundBased ? actor.modeExpiresAfterRound - round + 1 : actor.modeTurnsRemaining;
  if (!Number.isFinite(remaining) || remaining <= 0) return null;
  const duration = roundBased ? mode.durationRounds + ((actor.modeRenewalTier ?? 1) - 1) : mode.durationTurns;
  const unit = roundBased ? 'vòng' : mode.durationClock === 'main_turn' ? 'lượt chính' : 'lượt';
  return {remaining, fraction: Math.min(1, remaining / duration), unit, name: mode.name, roundBased};
}

export function resolveCombatTargets(battle, actor, skill, selection = {}) {
  const allies = battle.actors.filter(item => item.team === 'party' && isAlive(item));
  const enemies = battle.actors.filter(item => item.team === 'enemy' && isAlive(item) && northKe4Targetable(battle,item));
  const rememberedAlly = allies.find(item => item.id === selection.allyId)?.id ?? allies[0]?.id ?? '';
  let enemyId = enemies.find(item => item.id === selection.enemyId)?.id ?? enemies[0]?.id ?? '';
  const legal = actor && skill && !battle.outcome ? targetsFor(battle, actor, skill) : [];
  // Taunt restricts single-target enemy selection. AoE keeps the chosen anchor.
  if (skill?.target === 'enemy' && legal.length && !legal.some(item => item.id === enemyId)) enemyId = legal[0].id;
  const secondaryAllies=skill?.secondaryAllyTarget?allies.filter(item=>eligibleSecondaryAlly(actor,item,skill)):[];
  const allyId = skill?.secondaryAllyTarget
    ? secondaryAllies.find(item=>item.id===rememberedAlly)?.id??secondaryAllies[0]?.id??''
    : skill?.target === 'self' && actor?.team === 'party' ? actor.id : skill?.target==='adjacent_allies' && !legal.some(item=>item.id===rememberedAlly) ? legal[0]?.id??rememberedAlly : rememberedAlly;
  const targetId = skill?.target === 'self' ? actor?.id ?? '' : ['ally', 'all_allies', 'adjacent_allies'].includes(skill?.target) ? allyId : enemyId;
  return { allyId, rememberedAlly, enemyId, targetId, secondaryAllyIds: secondaryAllies.map(item=>item.id), legalIds: legal.map(item => item.id), affectedIds: actor && skill ? selectedTargets(battle,actor,skill,targetId).map(item=>item.id) : [] };
}
export function liveSkillChoices(skill, actor, target, battle) {
  const cost = resourceCost(skill,actor);
  const effect = skill.effects.find(item => item.consumeStatus);
  const legal = battle ? targetsFor(battle,actor,skill) : [];
  const selected = battle ? selectedTargets(battle,actor,skill,target?.id) : [];
  const theorem=battle && skill.effects.some(effect=>effect.formulaScaling)?formulaSnapshot(battle,actor):null;
  const baseStatBonuses=battle?skillBaseStatBonuses(battle,actor,skill,selected):{};
  if(theorem?.baseMagic) baseStatBonuses.magic=(baseStatBonuses.magic??0)+theorem.baseMagic;
  return { powderSpent:battle?projectedPowderSpend(battle.content??{characters:{},enemies:{}},battle,actor,previewPaidMp(skill,actor,battle)).gunpowder??0:0, teamSpent:battle&&selectedTeamCost(battle,actor,skill)?teamCostAmount(selectedTeamCost(battle,actor,skill),teamResourceValue(battle,actor,selectedTeamCost(battle,actor,skill).id)):skill.cost?.teamResource?.min??skill.cost?.teamResource?.amount??0, live: true, formationPosition:(actor.formationSlot??0)+1, teamResourceStacks:battle?teamResourceValue(battle,actor,skill.effects.find(e=>e.teamResourceScaling)?.teamResourceScaling.id):0, formulaCorrect:theorem?.correct??0,formulaContributors:theorem?.contributors??0,debuffCount: battle ? debuffTypeCount(battle.content,target) : 0,buffCount:battle?buffTypeCount(battle.content,target):0, baseStatBonuses, spent: cost ? cost.all ? actor.resourceValues?.[cost.id] ?? 0 : cost.amount ?? 0 : 0,
    stacks: effect ? target?.statuses?.find(status => status.id === effect.consumeStatus)?.stacks ?? 0 : 0,
    hpPercent: actor.hp / actor.stats.maxHp * 100,
    fieldStacks: actor.statuses?.find(status => status.id === actor.passive?.statusId)?.growth ?? 0 };
}
export function compactSkillScaling(skill, actor, target, content, battle) {
  skill=resolveRankedAbility(content,actor,skill);
  if(skill.effects.some(e=>e.targetMaxHpRatio!==undefined))return 'Hồi '+percent(skill.effects.find(e=>e.targetMaxHpRatio!==undefined).targetMaxHpRatio)+' HP tối đa · hồi MP · kéo dài buff';
  if(actor.passive?.type==='support_charge_followup'&&actor.passive.followUpAbility===skill.id)skill=rankedSupportFollowup(content,actor);
  const choices = liveSkillChoices(skill, actor, target, battle ? {...battle,content} : undefined);
  const parts = [];
  for (const authoredEffect of skill.effects) {
    const effect=spentTeamHits(exclusiveDamageEffect(actor,skill.id,formulaDamage(scaledSpentTeamEffect(scaledTeamEffect(content,authoredEffect,choices.teamResourceStacks),choices.teamSpent),{correct:choices.formulaCorrect})),choices.teamSpent);
    if(effect.type==='performance_stage')parts.push('Toàn đội +'+percent(effect.speed)+' SPD · '+effect.durationRounds+' vòng');
    if(effect.flatSkillScaling)parts.push('Cộng '+percent(effect.flatSkillScaling.multiplier)+' MAG của người cấp cho kỹ năng phép kế tiếp');
    if(effect.type==='steal_base_stat')parts.push('Cướp '+percent(effect.ratio)+' ATK căn bản · tối đa +'+effect.cap);
    if(effect.type==='reduce_cooldowns')parts.push('Giảm '+effect.amount+' vòng hồi chiêu');
    if(effect.type==='team_resource')parts.push('+'+effect.amount+' '+teamResourceDefinition(content,effect.resource).name);
    if (effect.type === 'damage') {
      const label = scalingLabel(effect,statNames);
      const scaled=effect.paidMpScaling?paidMpDamageEffect(skill,actor,effect,mpCost(skill,actor,battle)):effect;
      const multiplier = damageMultiplier(scaled, { spent: choices.spent, stacks: choices.stacks, hpRatio: actor.hp / actor.stats.maxHp,buffs:choices.buffCount });
      let line = `${effect.hits > 1 ? `${effect.hits} × ` : ''}${percent(multiplier)} ${label}`;
      if(effect.to==='primary')line='Chính: '+line;
      if(effect.divideAmongTargets)line+=' chia đều';
      if (effect.primaryMultiplier!==undefined) line=`${percent(damageMultiplier(primaryDamageEffect(effect,true),{spent:choices.spent}))} ${label} chính / ${percent(multiplier)} ${label} ${skill.target==='enemy_splash'?'ô kề':'còn lại'}`;
      const speed = speedDamageRatio(actor, effect.damageType, effect.speedMultiplier ?? 0);
      if (speed) line += ` + ${percent(speed)} SPD`;
      parts.push(line);
      if(effect.damageType==='magical'){const bonus=flatMagicSkillTotal(content,actor,skill);if(bonus)parts.push('+'+compactNumber(bonus/magicalSkillHitCount(skill))+' sát thương/hit phép');}
      if(nativePenetration(actor,effect.damageType))parts.push('Nội tại: xuyên '+percent(nativePenetration(actor,effect.damageType))+' '+(effect.damageType==='physical'?'DEF':'RES'));
      if(effect.penetration)parts.push('Xuyên '+percent(effect.penetration)+' '+(effect.damageType==='physical'?'DEF':'RES'));
      if(effect.spentResourceDamageBonus)parts.push('+'+percent(effect.spentResourceDamageBonus)+' sát thương');
      if(effect.formulaScaling && choices.formulaCorrect===3)parts.push('Xuyên '+percent(effect.penetration)+' RES');
    } else if(effect.spentLifeDebtRatio!==undefined){parts.push('Hồi '+percent(effect.spentLifeDebtRatio)+' nợ đã tiêu → '+Math.round(lifeDebt(actor)*effect.spentLifeDebtRatio)+' HP');
    } else if (effect.type === 'heal' || effect.type === 'shield') {
      const label = scalingLabel(effect,statNames);
      const formula = [effect.multiplier ? `${percent(effect.multiplier)} ${label}` : '', effect.flat ? effect.flat : ''].filter(Boolean).join(' + ');
      const amount = supportAmount(effect, scalingValue(effect,key=>battleStat(content, actor, key)), Boolean(target && target.hp / target.stats.maxHp <= .35));
      if(effect.primaryMultiplier!==undefined){parts.push(percent(effect.primaryMultiplier)+' '+label+' chính / '+percent(effect.multiplier)+' '+label+' còn lại');continue;}
      parts.push(`${formula || '0'} → ${amount} ${effect.type === 'shield' ? 'khiên' : 'HP'}${effect.durationRounds?' · '+effect.durationRounds+' vòng':''}`);
    } else if (effect.type === 'status' || effect.type === 'toggle_status') {
      const status = content.statuses[effect.status];
      const modifiers = Object.entries(effect.appliedModifiers ?? status.modifiers ?? {}).map(([key, value]) => key === 'attackMultiplier' ? `Đòn kế ×${value}` : key === 'damageVsShielded' ? `Địch có khiên: ST ×${compactNumber(1+Number(value))}` : `${Number(value) >= 0 ? '+' : '−'}${percent(Math.abs(Number(value)))} ${statNames[key] ?? ({damageBonusMagical:'khuếch đại phép',damageBonusPhysical:'khuếch đại vật lí',damageBonus:'khuếch đại sát thương',damageReduction:'giảm sát thương nhận',evasion:'né vật lí'}[key]??key)}`);
      parts.push(...modifiers);
      if(effect.baseStatModifiers)parts.push(...Object.entries(effect.baseStatModifiers).map(([k,n])=>'+'+compactNumber(n)+' '+statNames[k]+' căn bản'));
      for (const id of effect.linkedStatuses??[]) parts.push(content.statuses[id].name);
      if (status.taunt) parts.push('Khiêu khích');
      if (status.cover) parts.push('Đỡ đòn thay');
      if(status.counterDamageBonus)parts.push('+'+percent(status.counterDamageBonus)+' khuếch đại Phản Công · '+status.damageUses+' lần');
      else if(status.damageUses)parts.push(status.damageUses+' lần gây sát thương'+(status.consumeDamageType==='magical'?' phép':'')+'/người');
      if (status.effectImmunity) parts.push(`Chặn ${status.effectImmunity.charges} hiệu ứng`);
      if (status.regen) parts.push(`Hồi ${percent(status.regen)} HP/lượt`);
      if (status.turnStartAbility) parts.push(`Tạo ${status.name}`);
      if (status.damageOverTime) parts.push(`${status.name} · ${effect.duration} lượt`);
      if (!modifiers.length && !status.taunt && !status.cover && !status.effectImmunity && !status.regen && !status.turnStartAbility && !status.damageOverTime) parts.push(status.name);
    } else if (effect.type === 'resource') parts.push(effect.maxMpRatio ? `Hồi ${percent(effect.maxMpRatio)} MP` : `+${effect.amount} ${effect.resource === 'mp' ? 'MP' : actor.resources?.[effect.resource]?.name ?? effect.resource}`);
    else if (['enter_mode','prepare_mode'].includes(effect.type)) {parts.push((effect.type==='prepare_mode'?'Đầu vòng sau: ':'Triển khai ')+actor.combatModes[effect.mode].name);if(effect.followUpBonus!==undefined)parts.push('Liên kích '+percent(content.abilities[actor.passive.followUpAbility].effects[0].multiplier+effect.followUpBonus)+' MAG / '+actor.passive.modePerRound+' lần mỗi vòng') ;}
    else if (effect.type==='summon_companion') parts.push('Đầu vòng sau: '+actor.companions[effect.companion].name+' · '+actor.companions[effect.companion].durationRounds+' vòng');
    else if (effect.type === 'turn_order_field') parts.push((effect.kind==='speed_shift'?'Đồng đội +'+percent(effect.allySpeed)+' SPD / Địch '+percent(effect.enemySpeed)+' SPD':'Ưu tiên lượt đồng minh')+' · '+effect.durationRounds+' vòng');
    else if (effect.type === 'grant_extra_turn') parts.push(effect.to==='self'||skill.target==='self'?'Bản thân: +1 Lượt Thêm':skill.target==='ally'?'Người được chọn: +1 Lượt Thêm':skill.target==='adjacent_allies'?'+1 Lượt Thêm / ô kề':'+1 Lượt Thêm');
    else if (effect.type === 'formula_field') parts.push('Đại Đồ Thức · '+effect.durationRounds+' vòng');
    else if (effect.type === 'edit_formula') parts.push('Đổi chỗ / viết lại dấu');
    else if(effect.type==='dispel')parts.push('Xóa '+(effect.all?'toàn bộ':effect.count)+' buff địch');
    else if (effect.type === 'cleanse') parts.push(effect.count!==undefined?'Giải '+effect.count+' hiệu ứng bất lợi/người':'Giải hiệu ứng bất lợi');
  }
  for (const [key,amount] of Object.entries(choices.baseStatBonuses)) parts.push('+'+amount+' '+statNames[key]+' căn bản');
  if(skill.linkedPassiveGrowth&&skill.linkedPassiveGrowth.abilityId===actor.passive?.counterAbility){
    const linked=resolveLinkedPassiveAbility(content,actor,skill);
    const counter=exclusiveDamageEffect(actor,linked.id,linked.effects[0]);
    parts.push('Phản công '+percent(counter.primaryMultiplier)+' ATK chính / '+percent(counter.multiplier)+' ATK hai ô kề');
  }else if(skill.linkedPassiveGrowth){const linked=rankedSupportFollowup(content,actor,skill.skillRank);parts.push('Liên kích '+percent(damageMultiplier(exclusiveDamageEffect(actor,linked.id,linked.effects[0])))+' MAG diện rộng');}
  if(actor.passive?.type==='valmont_counter_support'&&skill.id===actor.passive.rankAbilityId){
    const base=rankedCounterBaseAttack(content,actor,skill.skillRank);
    parts.push('Cả đội +'+compactNumber(base)+' ATK căn bản · tối đa +'+compactNumber(base*(1+actor.passive.maxStacks)));
  }
  if(skill.excludedTargetElements)parts.push('Trừ Quang/Ám');
  if(skill.target==='random_enemies')parts.push('mục tiêu ngẫu nhiên');
  if(actor.passive?.type==='altered_defense_damage'&&target&&alteredDefenseBonus(content,actor,target)>0&&skill.effects.some(e=>e.type==='damage'))parts.push('+'+percent(actor.passive.ratio)+' ST từ DEF thay đổi');
  if(actor.passive?.type==='shielded_damage_bonus' && actor.shield>0 && skill.effects.some(effect=>effect.type==='damage'))parts.push('+'+percent(actor.passive.ratio)+' ST từ khiên');
  if(actor.passive?.type==='target_debuff_damage' && skill.effects.some(effect=>effect.type==='damage'))parts.push('+'+percent(debuffDamageBonus(actor.passive,choices.debuffCount))+' ST theo debuff');
  if(actor.passive?.type==='target_buff_damage'&&skill.effects.some(e=>e.type==='damage'))parts.push('+'+percent(buffDamageBonus(actor.passive,choices.buffCount))+' ST theo buff địch');
  if(actor.passive?.type==='low_hp_damage'&&skill.effects.some(e=>e.type==='damage'))parts.push('+'+percent(lowHpDamageBonus(actor.passive,actor.hp/actor.stats.maxHp))+' ST từ HP đã mất');
  if(choices.powderSpent>0){parts.push('Thuốc Súng −'+choices.powderSpent+' · xuyên thêm '+percent(sharedPenetration(content,{gunpowder:choices.powderSpent}))+' DEF/RES');const bonus=spentSharedDamage(actor,{gunpowder:choices.powderSpent});if(bonus&&skill.effects.some(e=>e.type==='damage'))parts.push('+'+percent(bonus)+' sát thương');}
  const damageCount = skill.effects.filter(effect => effect.type === 'damage').length;
  return parts.join(damageCount > 1 && parts.length === damageCount ? ' + ' : ' · ');
}
export function combatSkillDetails(skill, actor, target, content) {
  return skillScaling(skill, actor, content, liveSkillChoices(skill, actor, target));
}
export function statusDetails(status, actor, battle, content) {
  const definition = content.statuses[status.id];
  const source = battle.actors.find(item => item.id === status.sourceId) ?? battle.sourceActors?.find(item => item.id === status.sourceId) ?? actor;
  const presentation = skillPresentation({ target: 'self', effects: [{ type: 'status', status: status.id, appliedModifiers:status.appliedModifiers, baseStatModifiers:status.baseStatModifiers, ...(status.remaining !== null ? { duration: status.remaining } : {}) }] }, source, content, { live: true, statusCharges: status.charges,statusPermanent:status.modeBound===true });
  const lines = [...presentation.facts, ...presentation.rules];
  if(definition.counterDamageBonus)lines.push('+'+percent(definition.counterDamageBonus)+' khuếch đại Phản Công.');
  if(definition.encounterBound&&definition.description)lines.push(definition.description);
  if(status.blastRound!==undefined) {
    return {source:source.name,duration:'Nổ cuối vòng '+status.blastRound,lines:[
      status.stacks+'/3 tầng · 35% HP tối đa, lan 15% HP tối đa vào ô kề.',
      'Phòng Thủ gỡ một tầng hoặc hoãn nổ. Thanh tẩy giải toàn bộ.',
    ]};
  }
  if(definition.suppressCritical)lines.unshift('Tỷ lệ Bạo Kích về 0%, kể cả đòn được bảo đảm Bạo Kích. Có thể giải.');
  if(definition.healingDebt)lines.unshift(`Còn ${status.debtHp??0} HP Thế Chấp cần thanh toán. Thanh toán không kích hiệu ứng được hồi HP.`);
  if(definition.healingDebt&&actor.passive?.blockExternalHealing)lines.unshift('Khi còn Thế Chấp: chỉ hồi phục từ bản thân mới trả nợ và hồi HP. Nguồn khác bị chặn.');
  if(status.baseStatModifiers&&definition.modifiersPerStack)lines.unshift(Object.entries(status.baseStatModifiers).map(([key,n])=>'+'+n+' '+({attack:'ATK',magic:'MAG',defense:'DEF',resistance:'RES',speed:'SPD'}[key]??key)+' căn bản').join(' · ')+' · '+status.stacks+' tầng');
  if(status.innate)lines.push('Khiêu Khích do nội tại: luôn có ngoài Kế Hoạch B; không thể gỡ bằng xóa buff.');
  if (status.potency !== undefined) {
    const index = lines.findIndex(line => line.startsWith('Độc:'));
    if (index >= 0) lines[index] = `Độc đã ghi nhận: ${status.potency * (status.stacks ?? 1)} HP mỗi đầu lượt · còn ${status.remaining} lần.`;
  }
  if (status.growth !== undefined) lines.push(`Đã tích ${status.growth} tầng nội tại đám mây.`);
  if(definition.flatMagicSkill)lines.push('Kỹ năng phép kế tiếp: +'+compactNumber(status.flatSkillBonus??0)+' sát thương/mục tiêu, chia đều cho số hit phép, trước khuếch đại.');
  if (definition.exposedElement) lines.push(`Còn ${status.stacks} tầng Sơ hở.`);
  return { source: source.name, duration: definition.healingDebt ? 'Đến khi thanh toán hết hoặc bị giải' : definition.buffRejection||definition.consumeOnPaidSkill ? `${status.charges} lần còn lại` : definition.damageUses ? status.charges+(definition.counterDamageBonus?' lần Phản Công còn lại':' lần gây sát thương còn lại') : definition.effectImmunity ? `${status.charges} lần chặn còn lại` : status.remaining === null ? definition.exposedElement ? 'Đến khi hết tầng hoặc bị giải' : definition.consumeOnAttack ? 'Đến đòn tấn công kế tiếp' : definition.expiresOnShieldGain ? 'Đến khi nhận khiên mới' : 'Duy trì' : (status.expiresAfterRound!==undefined||definition.durationClock === "round") ? `${status.remaining} vòng, tính cả vòng hiện tại` : `${status.remaining} lượt${definition.durationClock === "main_turn" ? " chính" : ""} của người mang`, lines };
}

// Scoped adapters can retain native Sets; the global publisher exposes arrays.
/** Read the visible action from resolved events, independent of logs or AI selection. */
export function enemyTurnAction(events,content,actors,sourceId){
 const event=events.find(item=>(item.type==='enemy_windup'||item.type==='ability_cast'&&!item.automaticCast)
  &&(sourceId===undefined||sourceId===item.sourceId)&&actors.some(actor=>actor.id===item.sourceId&&actor.team==='enemy'));
 if(!event)return null;
 const source=actors.find(actor=>actor.id===event.sourceId);
 const label=event.label??content.abilities[event.abilityId]?.name;
 return label?{sourceId:source.id,sourceName:source.name,label,windup:event.type==='enemy_windup'}:null;
}

export function hasExtraTurnGrant(grants,id){return grants instanceof Set?grants.has(id):Array.isArray(grants)&&grants.includes(id);}
