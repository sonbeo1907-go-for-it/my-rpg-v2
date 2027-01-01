import {rankedCounterBaseAttack} from '../core/valmont-staff.js';
import {moonlightPulseRank} from '../core/moonlight-revelation.js';
import {rankedSupportFollowup} from '../core/support-charge.js';
import {damageMultiplier as linkedDamageMultiplier} from '../core/combat-math.js';
import {flatMagicSkillTotal,magicalSkillHitCount} from '../core/performance-stage.js';
import {primaryDamageEffect} from '../core/combat-math.js';
import {selfBuffOffense} from '../core/knight-passives.js';
import {hitGrowthRatio,modePenetration} from '../core/hit-growth.js';
import {statusApplicationChance} from '../core/status-chance.js';
import {elementLabel} from '../core/elements.js';
import {selectedTeamCost,spentTeamHits} from '../core/team-resources.js';
import {nativePenetration,spentSharedDamage,sharedPenetration} from '../core/powder-combat.js';
import {scaledTeamEffect,teamResourceDefinition,scaledSpentTeamEffect,teamSpendStatBonuses} from '../core/team-resources.js';
import {SPECIAL_EXCLUSIVE_TYPES,specialSkillStatBonuses} from '../core/exclusive-specials.js';
import {resolveRankedAbility,modeModifiersForPreview,resolveLinkedPassiveAbility} from '../core/skill-resolver.js';
import {extendedFieldDuration} from '../core/exclusive-field.js';
import {nativeEvasion,evasionBaseSpeed} from '../core/evasion.js';
import {exclusiveDamageEffect,exclusivePassive,exclusivePassives} from '../core/exclusive-hooks.js';
import {exclusiveShieldAmount,previewExclusiveStat} from '../core/exclusive-shield.js';
import {periodicPotency} from '../core/periodic-damage.js';
import { formulaDamage, formulaPower, FORMULA_NAMES } from '../core/formula-field.js';
import { scalingValue, scalingLabel } from '../core/scaling.js';
// Public copy contract: docs/SKILL_COPY_AND_UX_SPEC.md
import { debuffDamageBonus, buffDamageBonus, lowHpDamageBonus, hpCost, resourceCost,mpCost,mpPaymentCap,paidMpDamageEffect } from '../core/conditional-combat.js';
import { ELEMENT_NAMES, DAMAGE_TYPE_NAMES } from '../core/content.js';
import { STAT_LABELS } from '../core/catalog.js';
import {gearSupportMultiplier,previewGearShieldCaster} from '../core/gear-effects.js';
import { effectiveStat, damageMultiplier, speedDamageRatio, supportAmount, mpRestoreAmount, EMERGENCY_HEAL_MULTIPLIER, EMERGENCY_HP_THRESHOLD } from '../core/combat-math.js';
import {teamPhysicalGuard,alteredDefenseBonus} from '../core/tactical-passives.js';
import {baseStatValue} from '../core/combat-math.js';
import { battleStat } from '../core/stat-values.js';

const number=n=>new Intl.NumberFormat('vi-VN',{maximumFractionDigits:2}).format(n);
const pct=n=>number(n*100)+'%';
const unique=lines=>[...new Set(lines.filter(Boolean))];
const signed=n=>(n<0?'−':'+')+pct(Math.abs(n));
const statName=key=>key==='maxHp'?'HP tối đa':key==='maxMp'?'MP tối đa':STAT_LABELS[key]??({criticalChanceBonus:'tỷ lệ Bạo Kích',criticalDamageBonus:'sát thương Bạo Kích',damageBonus:'sát thương',damageReduction:'giảm sát thương nhận',evasion:'né vật lí'}[key]??key);
const resourceName=(actor,id)=>id==='mp'?'MP':actor.resources?.[id]?.name??id;

// Public copy is built from mechanical values. Prose states intent; facts own numbers and timing.
export function skillPresentation(skill,actor,content,choices={}) {
  if(choices.formationPosition!==undefined)actor={...actor,formationSlot:choices.formationPosition-1};
  skill=resolveRankedAbility(content,actor,skill);
  if(actor.passive?.type==='support_charge_followup'&&actor.passive.followUpAbility===skill.id)skill=rankedSupportFollowup(content,actor);
  const facts=[],rules=[...(skill.rules??[])];
  if(actor.passive?.type==='valmont_counter_support'&&skill.id===actor.passive.rankAbilityId){
    const base=rankedCounterBaseAttack(content,actor,skill.skillRank);
    facts.push('Cả đội +'+number(base)+' ATK căn bản · tối đa +'+number(base*(1+actor.passive.maxStacks)));
  }
  if(skill.modeVariant&&!choices.live){
    const {mode}=skill.modeVariant;
    const alternate=resolveRankedAbility(content,{...actor,activeMode:mode},skill.rankSource,skill.skillRank);
    const damage=alternate.effects.find(effect=>effect.type==='damage');
    const coefficients=[damage.primaryMultiplier,damage.multiplier].filter(value=>value!==undefined).map(value=>pct(value*(damage.rankDamageFactor??1)));
    const cost=alternate.cost.resource;
    facts.push(actor.combatModes[mode].name+' · '+coefficients.join(' / ')+' '+scalingLabel(damage,STAT_LABELS)+(cost?' · tiêu '+cost.amount+' '+resourceName(actor,cost.id):''));
  }
  if(skill.id==='$defend'&&actor.passive?.type==='ally_skill_charge_stance')facts.push(actor.activeMode===actor.passive.alternateMode?'Trở về Ca Trực':'Từ '+actor.passive.threshold+' Nhịp: vào Tổng Vệ Sinh');
  if(skill.effects.some(effect=>effect.type==='selected_ally_exposure')){
    const effect=skill.effects.find(item=>item.type==='selected_ally_exposure');
    facts.push('Gắn '+effect.stacks+' Sơ Hở theo hệ cơ bản của đồng đội được chọn');
  }
  if(skill.selectedAllyBuffBonus?.elements)rules.push('Chọn đồng đội '+skill.selectedAllyBuffBonus.elements.map(e=>ELEMENT_NAMES[e]).join('/')+': hiệu quả, số lần và thời hạn buff của cả hai ×'+skill.selectedAllyBuffBonus.multiplier+'.');
  if(skill.requiresMoonlightPhase)rules.push('Chỉ dùng trong Trăng Tròn của Nguyệt Nhật Hỗn Mang.');
  for(const effect of skill.effects){if(effect.type==='bind_turns'){facts.push('Voodoo · '+effect.duration+' lượt chính của người nhận','Chuyển lượt chính của Rotary cho người liên kết');rules.push('Lượt được chuyển cũng tính thời hạn; Vòng Phụ không giảm.','Rotary hoặc người nhận gục: Voodoo kết thúc. Người nhận bị Choáng vẫn mất lượt được chuyển.');}if(effect.type==='bound_exposure')facts.push('Trúng đòn: +'+effect.stacks+' Sơ Hở theo hệ chính của đồng đội mang Voodoo'+(effect.excludedElements?.length?' · Trừ '+effect.excludedElements.map(e=>ELEMENT_NAMES[e]).join(', '):''));}
  if(skill.chanceFollowUp){const r=skill.chanceFollowUp;facts.push(pct(r.chance)+' cơ hội Liên kích: '+content.abilities[r.abilityId].name);rules.push('Liên kích dùng Rank của chiêu được gọi, không tiêu MP hoặc bắt đầu hồi chiêu. Có thể nối tiếp nếu chiêu được gọi có nhánh Liên kích.');}
  if(skill.resourceFollowUp){const f=skill.resourceFollowUp;facts.push('Có '+f.amount+' '+resourceName(actor,f.resource)+': tiêu để Liên kích bằng '+content.abilities[f.abilityId].name+' · 1 lần/chiêu/vòng');rules.push('Liên kích không tiêu MP hoặc bắt đầu hồi chiêu; dùng Rank hiện tại của chiêu Liên kích.',f.chain?'Có thể nối tiếp chiêu kế nếu còn tầng; mỗi chiêu chỉ kích 1 lần/vòng, kể cả bước tự động.':'Không tự kích lặp. Vòng Phụ dùng chung hạn mức từng chiêu.');}
  if(skill.survivingTargetRepeat){facts.push('Mục tiêu còn sống: tái kích cùng chiêu · tối đa 1 lần/chiêu/vòng');rules.push('Không tốn thêm MP hay hồi chiêu. Tái kích không tự kích tiếp.');}
  if(actor.passive?.type==='self_buff_offense'&&skill.effects.some(e=>e.type==='damage')){const bonus=selfBuffOffense(content,actor);facts.push(choices.live?'Nội tại hiện tại: +'+pct(bonus.damage)+' sát thương · xuyên '+pct(bonus.penetration)+' DEF':'Mỗi loại buff: +'+pct(actor.passive.damagePerBuff)+' sát thương và xuyên '+pct(actor.passive.penetrationPerBuff)+' DEF · tối đa '+pct(actor.passive.cap));}
  if(skill.cost?.preferLifeDebtRatio)rules.push('Chỉ thay toàn bộ MP khi đủ Thế Chấp bằng '+pct(skill.cost.preferLifeDebtRatio)+' HP tối đa (làm tròn lên). Thiếu nợ thì trả MP và giữ nguyên nợ; chi phí nợ không tăng theo Rank.');
  if(skill.cost?.consumeAllLifeDebt)rules.push('Cần có Thế Chấp. Chốt và tiêu hết nợ một lần trước khi đánh; hồi HP bản thân sau đòn. Né không hoàn chi phí.');
  if(skill.cost?.preferTeamResource){const r=skill.cost.preferTeamResource;rules.push(r.all?'Có ít nhất '+r.min+' Hồn Kiếm: tiêu toàn bộ thay MP.':'Đủ '+r.amount+' Hồn Kiếm: tiêu thay MP; không đủ thì giữ Hồn Kiếm và trả MP.');}
  if(skill.spentTeamStatBonus){const r=skill.spentTeamStatBonus;facts.push('Mỗi Hồn Kiếm tiêu vượt '+r.above+': +'+pct(r.perStack)+' '+statName(r.stat)+' cho chiêu này');}
  if(skill.targetTag){facts.push('Chỉ đồng đội Hồn Kiếm'+(skill.excludeSelf?' khác':''));rules.push('Xét thành viên mang dấu Hồn Kiếm, không bắt buộc cùng nguyên tố nhân vật.');}
  if(skill.targetElements)facts.push('Chỉ đồng đội hệ '+skill.targetElements.map(e=>ELEMENT_NAMES[e]).join(' / '));
  if(skill.targetElement){facts.push('Chỉ đồng đội hệ '+ELEMENT_NAMES[skill.targetElement]);rules.push('Gồm cả bản thân nếu đúng hệ; nhân vật khác hệ không nhận hiệu ứng.');}
  if(skill.excludedTargetElements)facts.push('Đồng đội ngoài hệ '+skill.excludedTargetElements.map(e=>ELEMENT_NAMES[e]).join('/'));
  if(skill.linkedPassiveGrowth&&skill.linkedPassiveGrowth.abilityId===actor.passive?.counterAbility){
    const linked=resolveLinkedPassiveAbility(content,actor,skill);
    const counter=exclusiveDamageEffect(actor,linked.id,linked.effects[0]);
    facts.push('Phản công '+pct(counter.primaryMultiplier)+' ATK mục tiêu chính / '+pct(counter.multiplier)+' ATK hai ô kề');
  }else if(skill.linkedPassiveGrowth){const linked=rankedSupportFollowup(content,actor,skill.skillRank);facts.push('Liên kích nội tại: '+pct(linkedDamageMultiplier(exclusiveDamageEffect(actor,linked.id,linked.effects[0])))+' MAG diện rộng');}
  const sharedCost=(skill.cost?.teamResource??skill.cost?.preferTeamResource),teamSpent=choices.teamSpent??(sharedCost?.all?sharedCost.min:sharedCost?.amount??0);
  const cost=resourceCost(skill,actor);
  const spent=choices.spent??(cost?.all?cost.min??1:cost?.amount??0);
  let assumed=actor;
  if (!choices.live && actor.passive?.type==='field_growth' && choices.fieldStacks!==undefined) assumed={...assumed,statuses:[{id:actor.passive.statusId,growth:choices.fieldStacks}]};
  if (!choices.live && cost && actor.passive?.type==='resource_stat_boost' && actor.passive.resource===cost.id) assumed={...assumed,resourceValues:{...actor.resourceValues,[cost.id]:spent}};
  const bonuses=specialSkillStatBonuses(actor,skill,{spentResource:cost?.id,spent,fullExtraPayment:actor.passive?.type==='extra_mp_damage'&&skill.cost?.mp>0&&skill.effects.some(e=>e.type==='damage')&&(actor.mp===undefined||actor.mp>=mpCost(skill,actor)+Math.ceil(skill.cost.mp*actor.passive.extraCostRatio))});
  for(const[k,n]of Object.entries(teamSpendStatBonuses(actor,skill,teamSpent)))bonuses[k]=(bonuses[k]??0)+n;
  const value=key=>choices.live?battleStat(content,actor,key,false,bonuses[key]??0,choices.baseStatBonuses?.[key]??0):effectiveStat(assumed,key,bonuses[key]??0);
  function statusFacts(effect,linked=false) {
    const beforeFacts=facts.length;
    const status=content.statuses[effect.status];
    const self=effect.to==='self'||skill.target==='self';
    const prefix=status.id==='obsession'?'':effect.to==='self'&&skill.target!=='self'?'Bản thân: ':skill.target==='ally'&&!self?'Đồng đội được chọn: ':'';
    const durationPassive=exclusivePassive(actor,'skill_status_duration',skill.id),extension=durationPassive?.statusId===effect.status?durationPassive.extraDuration:0;
    const duration=effect.duration??status.defaultDuration;
    const turns=choices.statusPermanent?' · duy trì cùng dạng':duration===undefined?'':status.durationClock==='round'?` · ${duration+extension} vòng`:` · ${duration+extension} lượt${status.durationClock==='main_turn'?' chính':self?' kế tiếp':''}`;
    const mods=[];
    if(status.criticalScaling)facts.push(prefix+'Bạo Kích theo '+(status.criticalScaling===true?'ATK và MAG':statName(status.criticalScaling))+turns);
    if(effect.baseStatModifiers&&!status.baseStatShift)facts.push(prefix+Object.entries(effect.baseStatModifiers).map(([k,n])=>(n>=0?'+':'−')+number(Math.abs(n))+' '+statName(k)+' căn bản').join(' · ')+turns);
    if(status.baseStatShift){const k=status.baseStatShift.stat,n=effect.baseStatModifiers?.[k];facts.push(n!==undefined?(n>=0?'+':'−')+number(Math.abs(n))+' '+statName(k)+' căn bản':(status.kind==='buff'?'Nhận':'Mất')+' tối đa '+status.baseStatShift.cap+' '+statName(k)+' căn bản');rules.push('Cộng hoặc trừ vào chỉ số căn bản trước buff %.','Buff nhận và debuff mất có thể bị xóa độc lập; duy trì đến khi bị xóa hoặc kết thúc trận.');}
    for(const[key,n]of Object.entries(effect.appliedModifiers??status.modifiers??{})) {
      if(key==='damageVsShielded')mods.push(`Địch có khiên: sát thương ×${number(1+n)}`);
      else if(key==='attackMultiplier')mods.push(`Đòn tấn công kế: sát thương ×${number(n)}`);
      else if(key==='damageTakenBonus')mods.push(`${signed(n)} sát thương nhận`);
      else if(key==='directDamageTakenBonus')mods.push(status.name+' · nhận thêm '+pct(n)+' sát thương trực tiếp');
      else if(key==='effectDamageTakenBonus')mods.push(`${signed(n)} sát thương hiệu ứng nhận`);
      else if(key==='damageReduction')mods.push(`Giảm ${pct(n)} sát thương nhận`);
      else if(key==='damageBonusPhysical')mods.push(`${signed(n)} sát thương vật lí`);
      else if(key==='damageBonusMagical')mods.push(`${signed(n)} sát thương ma pháp`);
      else if(status.id==='obsession'&&key==='attack')mods.push(`Mỗi tầng Ám Ảnh: ${signed(n)} ATK`);
      else mods.push(`${signed(n)} ${statName(key)}${status.modifiersPerStack?'/tầng':''}`);
    }
    if(status.elementDamageBonus)facts.push(prefix+'+'+pct(status.elementDamageBonus.ratio)+' khuếch đại sát thương '+ELEMENT_NAMES[status.elementDamageBonus.element]);
    if(status.bypassEvasion)facts.push(prefix+'Hội Tâm · bỏ qua né tránh'+turns);
    if(mods.length)facts.push(prefix+mods.join(' · ')+turns+(status.consumeOnAttack?' · đòn tấn công kế tiếp':''));
    if(status.kind==='buff'&&(status.elementDamageBonus||['damageBonus','damageBonusPhysical','damageBonusMagical','attackMultiplier','damageVsShielded'].some(k=>(status.modifiers?.[k]??0)>(k==='attackMultiplier'?1:0))))rules.push('Các buff khuếch đại sát thương chỉ lấy mức lớn nhất đủ điều kiện; buff yếu hơn vẫn tiêu lượt dùng theo luật của nó.','Phá Thành chỉ được so sánh khi mục tiêu có khiên. Điểm yếu và nội tại không thuộc nhóm này.');
    if(effect.hunterBonus)facts.push('Hội Thợ Săn · Khuếch đại '+pct(status.modifiers.damageBonus*effect.hunterBonus.multiplier)+' trong '+effect.charges*effect.hunterBonus.chargeMultiplier+' đòn');
    if(status.counterDamageBonus){
      facts.push('Khuếch đại Phản Công '+pct(status.counterDamageBonus)+' · '+status.damageUses+' lần');
      rules.push('Mỗi Phản Công gây sát thương vào HP hoặc khiên tiêu một lần, kể cả khi trúng nhiều địch.');
    }else if(status.damageUses){facts.push((choices.statusCharges??effect.charges??status.damageUses)+' lần gây sát thương'+(status.consumeDamageType==='magical'?' phép':'')+' mỗi người');if(status.consumeDamageType)rules.push('Chỉ tiêu khi gây sát thương '+(status.consumeDamageType==='magical'?'phép':'vật lí')+' trực tiếp; đòn khác loại giữ nguyên số lần.');rules.push('Mỗi kỹ năng, đánh thường, nội tại, Liên kích hoặc phản công thực sự gây sát thương trực tiếp'+(status.consumeDamageType?' đúng loại':'')+' tiêu một lần; nhiều hit và diện rộng vẫn chỉ một lần.','Sát thương vào khiên được tính; né hoàn toàn, Độc, hồi phục, hỗ trợ và Phòng thủ không tiêu.','Mỗi người nhận có số lần riêng; dùng lại làm mới, không cộng dồn.');}
    if(status.modifiers?.maxHp)rules.push('Chỉ tăng HP tối đa, không tự hồi HP. Không cộng dồn khi dùng lại.','Hết hoặc bị xóa buff: HP hiện tại bị giới hạn theo HP tối đa mới.');
    if(status.modifiers?.maxMp)rules.push('Chỉ tăng MP tối đa, không tự hồi MP. Hồi theo phần trăm dùng MP tối đa đang hiệu lực.','Khi hết hoặc bị xóa buff, MP hiện tại bị giới hạn theo mức tối đa mới.');
    if(status.mpCostReduction){facts.push('Giảm '+pct(status.mpCostReduction)+' MP tiêu hao');rules.push('Làm tròn chi phí lên; chiêu có tốn MP luôn cần ít nhất 1 MP.','Không cộng dồn; duy trì hết trận hoặc chuyến hầm ngục.');}
    if(status.bypassedByBuffedAttacker){facts.push('Mỗi tầng: giảm '+pct(status.modifiers.damageReduction)+' sát thương nhận · tối đa '+status.maxStacks+' tầng');rules.push('Người tấn công đang có ít nhất một buff sẽ bỏ qua riêng lớp giảm này; không cần kỹ năng kèm cấp buff.','Không tự tiêu tầng khi bị đánh; có thể xóa bằng kỹ năng xóa buff.');}
    if(status.buffRejection){facts.push(`${status.name}: ${choices.statusCharges??effect.charges??status.buffRejection.charges} lần chặn buff mới`);rules.push('Mỗi buff mới tiêu một lần; không xóa buff đang có. Hộ Ấn cũng có thể bị chặn.','Không chặn dạng chiến đấu hoặc tài nguyên. Dùng lại làm mới, không cộng dồn.');}
    if(status.consumeOnPaidSkill){facts.push(status.name+': tăng '+pct(status.mpCostIncrease)+' MP tiêu hao · '+(choices.statusCharges??effect.charges??status.charges)+' lần');rules.push('Tính sau các điều chỉnh MP khác, làm tròn lên. Chỉ tiêu khi thi triển thành công và thực sự trả MP; chiêu 0 MP không tiêu.','Dùng lại làm mới, không cộng dồn.');}
    if(status.untilMoonlightWaningEnd)rules.push('Hiệu lực đến hết Trăng Tàn đang diễn ra hoặc Trăng Tàn kế tiếp nếu dùng ngoài pha đó.');
    if(status.healingDebt){facts.push('Thế Chấp '+pct(effect.debtMaxHpRatio??status.healingDebt.maxHpRatio)+' HP tối đa · tổng nợ tối đa '+pct(status.healingDebt.capMaxHpRatio));rules.push('Mọi hồi HP, kể cả hút máu, trả nợ trước. Phần dư mới hồi HP; đầy HP vẫn trả nợ được.','Vết Thương Sâu giảm hồi trước khi trả nợ. Có thể giải; Hộ Ấn chặn nếu đến từ địch.','Nợ cộng dồn, không tự hết lượt và không đổi khi HP tối đa thay đổi.');}
    if(status.healingReceivedReduction)facts.push(status.name+': giảm '+pct(status.healingReceivedReduction)+' HP hồi nhận, gồm hút máu'+turns);
    if(status.shieldReceivedReduction)facts.push(status.name+': giảm '+pct(status.shieldReceivedReduction)+' Khiên mới nhận'+turns);
    if(status.effectImmunity){
      facts.push(`${status.name}: ${(choices.statusCharges??status.effectImmunity.charges)} lần chặn · đến khi dùng hết`);
      rules.push('Chặn một hiệu ứng, không chặn trọn kỹ năng có nhiều hiệu ứng.');
      if(status.effectImmunity.hostileOnly)rules.push('Không giải hiệu ứng đã có hoặc chặn hình phạt tự gây.');
      rules.push(`Dùng lại làm mới ${status.effectImmunity.charges===1?'một':status.effectImmunity.charges} lần chặn, không cộng dồn.`);
    }
    if(status.preventDeath){facts.push('HP không thể xuống dưới 1'+turns);rules.push('Không cứu đòn chí mạng trước khi hiệu ứng được cấp. Hết sau toàn bộ Vòng Phụ của vòng kích hoạt.','Có thể bị xóa buff; không phải hồi sinh hoặc hồi HP.');}
    if(status.taunt)facts.push(prefix+'Khiêu khích'+turns);
    if(status.cover){facts.push(prefix+'Nhận đòn thay'+turns);rules.push(status.coverArea||status.coverReactions?'Che chắn nhận thay đòn đơn mục tiêu'+(status.coverArea?', đòn diện rộng':'')+(status.coverReactions?', Liên kích và phản công':'')+'.':'Che chắn chỉ nhận thay đòn đơn mục tiêu.');}
    if(status.regen)facts.push(prefix+(status.durationClock==='main_turn'?'Đầu lượt chính':'Đầu lượt')+`: hồi ${pct(status.regen)} HP tối đa`+turns);
    if(status.onDamagedResource)facts.push(`Mỗi hit chịu đựng: +1 ${resourceName(actor,status.onDamagedResource)}`);
    if(status.onAttackResource)facts.push(`Sau tấn công: ${pct(status.onAttackResource.chance)} nhận +${status.onAttackResource.amount??1} ${resourceName(actor,status.onAttackResource.resource)}`);
    if(status.blockResourceGain)facts.push(prefix+'Không tích tài nguyên'+turns);
    if(status.skipTurn)facts.push('Choáng'+turns);
    if(status.modifiers?.directDamageReduction)facts.push(prefix+'Giảm '+pct(status.modifiers.directDamageReduction)+' sát thương trực tiếp'+turns);
    if(status.weaknessMultiplier){facts.push(prefix+`Đánh trúng điểm yếu: +${pct(status.weaknessMultiplier-1)} sát thương`+turns);rules.push('Thay mức +50% mặc định; nhiều nguồn lấy mức mạnh nhất, không cộng dồn.','Liên kích và phản công xét buff của người gây sát thương.');}
    if(status.exposedElement){facts.push(prefix+`Yếu ${ELEMENT_NAMES[status.exposedElement]} · +${effect.stacks??1} tầng · tối đa 3`+turns);rules.push('Cùng hệ cộng tầng; khác hệ thay Sơ hở cũ. Giữ nguyên điểm yếu tự nhiên.','Mỗi chiêu trúng đúng hệ tiêu 1 tầng/mục tiêu, dù nhiều hit. Liên kích và phản công tính riêng.','Né không tiêu tầng; đánh trúng khiên vẫn tiêu. Không tính Độc hoặc mất HP do chi phí.','Sơ hở mới tạo trong chiêu chỉ dùng từ chiêu kế tiếp; có thể bị giải hoặc Hộ ấn chặn.');}
    if(status.maxStacks&&!status.exposedElement)facts.push(`+${effect.stacks??1} ${status.name} · tối đa ${status.maxStacks} tầng`+turns);
    if(effect.extraStacksIfPresent)facts.push(`Địch đã có ${status.name} trước chiêu: thêm ${effect.extraStacksIfPresent} tầng`);
    if(status.durationClock==='round')rules.push('Tính cả vòng thi triển; thời hạn giảm sau toàn bộ Vòng Phụ, không theo lượt riêng của người nhận.');
    if(status.hitDamageGrowth){facts.push(status.name+': mỗi đòn sau ×'+number(1+status.hitDamageGrowth)+' sát thương cơ sở'+turns);rules.push('Tính riêng trên từng mục tiêu trong mỗi hành động; đòn đầu không được tăng.','Tăng sát thương cơ sở trước khuếch đại sát thương; không bị thay thế bởi buff khuếch đại mạnh hơn.');}
    if(status.durationClock==='main_turn'&&!choices.statusPermanent)rules.push('Thời hạn giảm theo lượt Vòng Chính của người nhận; Vòng Phụ không giảm thời hạn.');
    if(status.damageOverTime){
      const dot=status.damageOverTime;
      const bonus=actor.passive?.type==='dot_potency_bonus' && actor.passive.statusIds.includes(status.id) ? 1+actor.passive.ratio : 1;
      const formula=[dot.flat?number(dot.flat):'',dot.multiplier?`${pct(dot.multiplier)} ${statName(dot.scalingStat)}`:''].filter(Boolean).join(' + ');
      facts.push(`Độc: ${formula} → ${periodicPotency(status,actor,value)} HP/đầu lượt${status.maxStacks?' mỗi tầng':''}${bonus>1?' (nội tại ×'+number(bonus)+')':''}`+turns);
      if(!skill.rules?.length)rules.push('Độc bỏ qua giáp và khiên; lượng độc chốt khi dùng chiêu. Dùng lại làm mới.');
    }
    if(status.turnStartAbility){
      const pulse=content.abilities[status.turnStartAbility];
      const damage=pulse.effects.find(e=>e.type==='damage');
      facts.push(`Đầu lượt: ${pct(damage.multiplier)} ${damage.damageType==='physical'?'ATK':'MAG'} · ${ELEMENT_NAMES[damage.element]} · toàn địch`+turns);
    }
    if(status.modifierGroup)rules.push('Các mức giảm SPD cùng nhóm lấy mức mạnh nhất.');
    if(status.magicRefresh)rules.push(`Phép của phe người gắn dấu làm mới ${status.name}, tối đa một lần/vòng/mục tiêu.`);
    if(status.persistent&&!status.buffRejection&&!status.consumeOnPaidSkill&&!status.effectImmunity&&!status.damageUses&&!status.consumeOnAttack&&!status.exposedElement){
      rules.push(status.expiresOnShieldGain?'Hiệu ứng kết thúc khi nhận khiên mới.':linked?'Hiệu ứng đi kèm được gỡ khi tắt trạng thái chính.':'Duy trì đến khi tắt hoặc kết thúc trận.');
    }
    if(status.exposedElement&&effect.duration===undefined)rules.push('Duy trì đến khi hết tầng, bị giải hoặc kết thúc trận; giữ qua phòng theo luật của hầm ngục.');
    if(status.modifiers?.damageVsShielded)rules.push('Xét khiên ở đầu từng hit; tăng cả sát thương tràn vào HP.');
    if(facts.length===beforeFacts)facts.push(prefix+status.name+turns);
    for(const id of effect.linkedStatuses??[])statusFacts({type:'status',status:id,appliedModifiers:effect.linkedAppliedModifiers?.[id]},true);
  }
  for(const effect of skill.effects){if(effect.type==='performance_stage'){facts.push('Toàn đội +'+pct(effect.speed)+' SPD · '+effect.durationRounds+' vòng');rules.push('Sân Khấu là hiệu ứng riêng theo phe, không bị xóa hoặc chặn như buff. Tính cả vòng dựng; dùng lại làm mới thời hạn. Không ghi đè trường khác.');}if(effect.flatSkillScaling){const amount=battleStat(content,actor,effect.flatSkillScaling.stat)*effect.flatSkillScaling.multiplier;facts.push('Kỹ năng phép kế tiếp: +'+number(amount)+' sát thương/mục tiêu ('+pct(effect.flatSkillScaling.multiplier)+' MAG của người cấp)');rules.push('Chốt MAG lúc cấp, cộng trước khuếch đại và phòng thủ. Chia đều theo số hit phép của chiêu, không nhân hệ số kỹ năng.','Không tiêu khi đánh thường, đòn vật lí, phản công hoặc né toàn bộ. Liên kích phép hợp lệ dùng một lần riêng. Không chia theo số địch. Hit không đánh tới mục tiêu hoặc bị né không được phân bổ lại phần cộng.');}}
  for(const authoredEffect of skill.effects) {
    const effect=spentTeamHits(exclusiveDamageEffect(actor,skill.id,formulaDamage(scaledSpentTeamEffect(scaledTeamEffect(content,authoredEffect,choices.teamResourceStacks??0),teamSpent),{correct:choices.formulaCorrect??0})),teamSpent);
    if(effect.type==='steal_base_stat'){facts.push('Cướp '+pct(effect.ratio)+' '+statName(effect.stat)+' căn bản · tối đa +'+effect.cap+' đang giữ');rules.push('Không gây sát thương. Đánh cắp từ chỉ số căn bản hiện tại, trước buff % của mục tiêu.','Lượng nhận cộng trước buff % của bản thân. Không sửa chỉ số gốc hay trang bị.','Hộ ấn chặn cả phần mất và phần nhận; kỹ năng vẫn tạo Bằng Chứng. Đạt trần vẫn tạo Bằng Chứng.','Buff nhận và debuff mất có thể bị xóa độc lập; duy trì đến khi bị xóa hoặc kết thúc trận.');}
    if(effect.moonlightDouble)facts.push('Có Chúc Phúc cùng phe: chỉ số căn bản được cấp gấp đôi');
    if(effect.moonlightAspect)facts.push('Loại đòn và hệ theo Chúc Phúc đang hoạt động · luôn mang Nguyệt');
    if(effect.moonlightProviderBonus)facts.push('Người cấp quyền Chúc Phúc: hiệu quả và thời hạn ×2');
    if(effect.type==='extend_buffs')facts.push('Kéo dài buff còn thời hạn của toàn đội thêm '+effect.turns+' lượt');
    if(effect.targetMaxHpRatio!==undefined){facts.push('Hồi '+pct(effect.targetMaxHpRatio)+' HP tối đa của người nhận');continue;}
    if(effect.type==='extend_debuffs')facts.push('Kéo dài debuff còn thời hạn trên toàn địch: +'+effect.turns+' lượt');
    if(effect.type==='command_moonlight'){
      const d=content.moonlightBlessings[effect.blessingId],f=effect.rankDamageFactor??1;
      facts.push('Ra lệnh '+d.name+' Liên kích'+(effect.spendResource?' tối đa '+effect.spendResource.max+' đợt':' 1 lần'));
      if(effect.multiplier)facts.push((effect.primaryMultiplier?pct(effect.primaryMultiplier*f)+' chính / '+pct(effect.multiplier*f)+' còn lại':pct(effect.multiplier*f))+' '+statName(d.stat)+' của Chúc Phúc'+(effect.spendResource?' mỗi đợt':''));
      if(effect.spendResource){facts.push('Mỗi đợt tiêu 1 '+actor.resources[effect.spendResource.id].name);rules.push(effect.targetMode==='selected'?'Chỉ đánh mục tiêu đã chọn đang mang Hạt Giống Nảy Mầm; thiếu hạt giống hoặc tài nguyên thì không ra lệnh.':'Đánh toàn địch; Chúc Phúc chưa hoạt động thì giữ tài nguyên. Cả chuỗi tiêu 1 Sơ Hở Ám mỗi địch.');}
      else rules.push(effect.optional?'Chúc Phúc chưa hoạt động: vẫn thi triển phần đòn của bản thân.':'Cần Chúc Phúc tương ứng đang hoạt động.');
      rules.push('Đòn ra lệnh không thay thế đợt đầu/cuối vòng hoặc làm mới thời hạn.');
    }
    if(effect.type==='team_resource')facts.push('Tạo '+effect.amount+' '+teamResourceDefinition(content,effect.resource).name+(effect.perHitTarget?'/mục tiêu trúng đòn · tối đa '+effect.maxTargets+' mục tiêu':' cho đội'));
    if(authoredEffect.teamResourceScaling){const r=authoredEffect.teamResourceScaling;facts.push((choices.live?'Hiện có: ':'Giả định: ')+(choices.teamResourceStacks??0)+' '+teamResourceDefinition(content,r.id).name);rules.push('Hiệu quả chốt theo số Bằng Chứng lúc thi triển, trước khi kỹ năng tạo thêm.');}
    if(effect.type==='formula_field'){facts.push(effect.durationRounds+' vòng · '+effect.sequence.map(tag=>FORMULA_NAMES[tag]).join(' → '));rules.push('Ba kỹ năng chủ động gần nhất của đồng đội khác; mỗi kỹ năng ghi một dấu. Kích ưu tiên trước Phá, rồi Dẫn.','Không ghi đánh thường, Phòng thủ, nội tại, phản công, Liên kích hoặc kỹ năng của chính người dựng.','Vòng thi triển được tính; hết sau Vòng Phụ của vòng '+effect.durationRounds+'.');}
    if(effect.type==='edit_formula'){facts.push('Đổi chỗ 2 dấu hoặc viết lại 1 dấu');rules.push('Đổi chỗ giữ người góp dấu. Viết lại mang nguồn người hiệu chỉnh.','Tốn một hành động; không ghi thêm dấu vào công thức của chính mình.');}
    if(effect.type==='end_formula')rules.push('Thi triển xong sẽ kết thúc Đại Đồ Thức, kể cả khi mục tiêu gục trước hit cuối.');
    const prefix=effect.to==='self'&&skill.target!=='self'?'Bản thân: ':'';
    if(effect.type==='damage'){
      if(effect.paidMpScaling){
        const cap=mpPaymentCap(skill,actor);
        facts.push('Tối đa '+pct(effect.multiplier)+' MAG khi tiêu '+cap+' MP');
        if(actor.mp!==undefined){
          const cost=mpCost(skill,actor);
          facts.push('Hiện tại: '+cost+' MP · '+pct(paidMpDamageEffect(skill,actor,effect,cost).multiplier)+' MAG');
        }
        continue;
      }
      const label=scalingLabel(effect,{...STAT_LABELS,maxHp:'HP tối đa'});
      let formula=effect.primaryMultiplier!==undefined?`${pct(effect.primaryMultiplier)} ${label} chính / ${pct(effect.multiplier)} ${label} còn lại`:`${pct(effect.multiplier??1)} ${label}`;
      if(authoredEffect.spentTeamResourceScaling){const r=authoredEffect.spentTeamResourceScaling,base=exclusiveDamageEffect(actor,skill.id,authoredEffect);formula=pct(base.multiplier)+' '+label+' + '+pct(r.perStack*(effect.rankDamageFactor??1))+' '+label+'/Bằng Chứng';facts.push((choices.live?'Hiện tại':'Giả định')+': tiêu '+teamSpent+' Bằng Chứng → '+pct(effect.multiplier)+' '+label);rules.push('Tiêu toàn bộ Bằng Chứng hiện có, tối thiểu '+sharedCost.min+'. Lượng tiêu được chốt một lần trước khi đánh.','Tiêu '+r.fullSpend.at+': +'+pct(r.fullSpend.damageBonus)+' sát thương và xuyên '+pct(r.fullSpend.penetration)+' DEF. Phần tăng này thuộc kỹ năng, tách biệt với buff khuếch đại.');}
      if(effect.divideAmongTargets)formula+=' chia đều cho mọi địch';
      if(effect.primaryPerResource!==undefined)formula+=' + '+pct(effect.primaryPerResource)+'/'+pct(effect.perResource)+' '+label+' chính/kề mỗi '+resourceName(actor,cost?.id);
      else if(effect.perResource)formula+=` + ${pct(effect.perResource)} ${label}/${resourceName(actor,cost?.id)}`;
      if(effect.damageType==='magical'){const bonus=flatMagicSkillTotal(content,actor,skill);if(bonus)facts.push('Tâm Điểm Ánh Đèn: +'+number(bonus/magicalSkillHitCount(skill))+' sát thương/hit phép, trước khuếch đại');}
      if(effect.perStack)formula+=` + ${pct(effect.perStack)} ${label}/${content.statuses[effect.consumeStatus].name}`;
      if(effect.perTargetBuff)formula+=` + ${pct(effect.perTargetBuff)} ${label}/buff địch (tối đa ${effect.maxTargetBuffs})`;
      if(effect.lowHpBonus)formula+=` + tối đa ${pct(effect.lowHpBonus)} ${label} theo HP đã mất`;
      const speed=speedDamageRatio(actor,effect.damageType,effect.speedMultiplier??0);
      if(speed)formula+=` + ${pct(speed)} SPD`;
      facts.push(`${effect.to==='primary'?'Mục tiêu chính: ':''}${DAMAGE_TYPE_NAMES[effect.damageType]} · ${elementLabel(effect,ELEMENT_NAMES)} · ${effect.hits>1?effect.hits+' × (':''}${formula}${effect.hits>1?')':''}`);
      if(effect.randomSecondaryMultiplier)facts.push(`Nếu còn địch khác: +${pct(effect.randomSecondaryMultiplier)} ${label} vào một mục tiêu ngẫu nhiên khác`);
      if(effect.scalingStat && effect.scalingStat!==(effect.damageType==='physical'?'attack':'magic'))rules.push(effect.damageType==='physical'?`Đòn dùng ${statName(effect.scalingStat)} thay ATK; mục tiêu vẫn giảm bằng DEF và có thể né.`:`Đòn dùng ${statName(effect.scalingStat)} thay MAG; mục tiêu vẫn giảm bằng RES.`);
      if(effect.bonusVsExposure)facts.push('Địch có Sơ hở bất kỳ: +'+pct(effect.bonusVsExposure)+' sát thương');
      const innatePen=nativePenetration(actor,effect.damageType);if(innatePen)facts.push('Nội tại: xuyên '+pct(innatePen)+' '+(effect.damageType==='physical'?'DEF':'RES'));
      if(modePenetration(actor,effect.damageType))facts.push('Trong dạng: xuyên '+pct(modePenetration(actor,effect.damageType))+' '+(effect.damageType==='magical'?'RES':'DEF'));
      if(effect.penetration)facts.push(`Xuyên ${pct(effect.penetration)} ${effect.damageType==='physical'?'DEF':'RES'}`);
      if(effect.fullStackCriticalChance){
        const mark=content.statuses[effect.consumeStatus];
        facts.push('Đủ '+mark.maxStacks+' '+mark.name+': +'+pct(effect.fullStackCriticalChance)+' tỷ lệ Bạo Kích');
      }
      if(effect.consumeStatusAfterCast)rules.push('Tiêu toàn bộ '+content.statuses[effect.consumeStatus].name+' sau đòn đánh. Xuyên RES vẫn có hiệu lực trong đòn này.');
      else if(effect.consumeStatus)rules.push(`Tiêu toàn bộ ${content.statuses[effect.consumeStatus].name} trên từng mục tiêu; mỗi địch tính riêng.`);
      if(effect.consumeSelfStatus&&effect.penetrationPerSelfStack){const mark=content.statuses[effect.consumeSelfStatus];facts.push(`Mỗi tầng ${mark.name}: xuyên thêm ${pct(effect.penetrationPerSelfStack)} DEF`);rules.push(`Tối đa ${pct(effect.penetrationPerSelfStack*(mark.maxStacks??5))} xuyên DEF; tiêu toàn bộ ${mark.name} sau đòn.`);}
      if(effect.perResource||effect.perStack||effect.lowHpBonus||effect.perTargetBuff){
        const ratio=damageMultiplier(effect,{spent,stacks:choices.stacks??0,hpRatio:(choices.hpPercent??100)/100,buffs:choices.buffCount??0});
        const primary=effect.primaryPerResource===undefined?'':pct(damageMultiplier(primaryDamageEffect(effect,true),{spent}))+' '+label+' chính / ';
        facts.push(`${choices.live?'Hiện tại':'Giả định'}: ${primary}${effect.hits>1?effect.hits+' × ':''}${pct(ratio)} ${label}${primary?' ô kề':''}${speed?' + '+pct(speed)+' SPD':''}`);
      }
      if(effect.onHitStatus){const start=facts.length;statusFacts({type:'status',status:effect.onHitStatus.status,duration:effect.onHitStatus.duration,stacks:effect.onHitStatus.stacks,charges:effect.onHitStatus.charges});if(effect.onHitStatus.primaryStacks)facts.splice(start,facts.length-start,(content.statuses[effect.onHitStatus.status].damageTakenUses?content.statuses[effect.onHitStatus.status].name:'Sơ Hở '+ELEMENT_NAMES[content.statuses[effect.onHitStatus.status].exposedElement])+': '+effect.onHitStatus.primaryStacks+' tầng chính / '+effect.onHitStatus.stacks+' tầng còn lại');else if(content.statuses[effect.onHitStatus.status].maxStacks)rules.push(`Mỗi hit trúng gắn ${effect.onHitStatus.stacks??1} tầng; né không gắn hiệu ứng.`);}
      if(effect.mpDrainRatio){facts.push('Hút '+pct(effect.mpDrainRatio)+' MP tối đa của mỗi địch trúng đòn về bản thân');rules.push('Chỉ lấy tối đa MP địch đang có; một lần mỗi mục tiêu trong một hành động.');}
      if(effect.onHitStatus?.charges)facts.push(content.statuses[effect.onHitStatus.status].name+': '+effect.onHitStatus.charges+' lần dùng kỹ năng tiêu MP');
      if(effect.onHitStatus?.moonlightMultiplier)facts.push('Khi Chúc Phúc hoạt động: '+Object.entries(content.statuses[effect.onHitStatus.status].modifiers).map(([key,n])=>signed(n*effect.onHitStatus.moonlightMultiplier)+' '+statName(key)).join(' · '));
      if(effect.lifeStealRatio){facts.push('Hút máu: '+pct(effect.lifeStealRatio)+' sát thương HP thực gây ra');rules.push('Cộng sát thương HP thật trên các mục tiêu, hồi một lần sau đòn. Không tính khiên hoặc phần sát thương vượt HP còn lại.');}
      if(effect.unavoidable)facts.push('Hội Tâm · bỏ qua né');
    }
    if(effect.onHitDispelCount)facts.push('Xóa '+effect.onHitDispelCount+' buff nếu gây sát thương HP hoặc khiên');
    if(effect.targetHpAmplification)facts.push('Khuếch đại '+pct(effect.targetHpAmplification.ratio)+' sát thương nếu mục tiêu còn trên '+pct(effect.targetHpAmplification.above)+' HP');
    if(effect.type==='revive'){facts.push('Toàn đội: hồi sinh về '+pct(effect.hpRatio??1)+' HP tối đa và '+pct(effect.mpRatio??1)+' MP tối đa');rules.push('Người đã gục trở lại với đầy HP/MP, xóa hiệu ứng bất lợi; không hành động trong vòng đang diễn ra.','Người còn sống cũng được hồi đầy; không hồi sinh kẻ địch hoặc người ngoài đội.');}
    if(effect.spentLifeDebtRatio!==undefined){facts.push('Bản thân hồi '+pct(effect.spentLifeDebtRatio)+' khoản Thế Chấp vừa tiêu');rules.push('Xóa nợ trước khi hồi HP. Vết Thương Sâu vẫn giảm lượng hồi; nợ mới phát sinh trong đòn vẫn nhận thanh toán theo luật chung.');continue;}
    if(effect.type==='heal'||effect.type==='shield'){
      const label=scalingLabel(effect,STAT_LABELS);
      const formula=effect.primaryMultiplier!==undefined?pct(effect.primaryMultiplier)+' '+label+' chính / '+pct(effect.multiplier)+' '+label+' còn lại':[effect.multiplier?`${pct(effect.multiplier)} ${label}`:'',effect.flat?number(effect.flat):''].filter(Boolean).join(' + ')||'0';
      const boost=gearSupportMultiplier(actor,effect.type,skill);
      const caster=choices.live?actor:assumed;
      const prepared=effect.type==='shield'?previewGearShieldCaster(caster,skill,content):caster;
      const readStat=prepared===caster?value:key=>battleStat(content,prepared,key,false,bonuses[key]??0,choices.baseStatBonuses?.[key]??0);
      const power=scalingValue(effect,readStat);
      const amount=Math.round(supportAmount(effect,power)*boost);
      const mainAmount=effect.primaryMultiplier!==undefined?Math.round(supportAmount({...effect,multiplier:effect.primaryMultiplier},power)*boost):null;
      facts.push(`${prefix}${effect.type==='heal'?'Hồi HP':'Khiên'}: ${formula} → ${mainAmount!==null?number(mainAmount)+' chính / '+number(amount)+' còn lại':number(amount)+(skill.target==='all_allies'?'/người':'')}`);
      if(effect.emergency)facts.push(`Mục tiêu ≤${pct(EMERGENCY_HP_THRESHOLD)} HP: hồi ×${number(EMERGENCY_HEAL_MULTIPLIER)} → ${Math.round(supportAmount(effect,scalingValue(effect,value),true)*boost)} HP`);
      if(effect.durationRounds){facts.push('Khiên: '+effect.durationRounds+' vòng');rules.push('Hết thời hạn không kích hoạt hiệu ứng vỡ khiên.');}
      if(effect.type==='shield')rules.push('Khiên không cộng dồn; chỉ thay khi khiên mới mạnh hơn.');
    }
    if(effect.type==='status'||effect.type==='toggle_status')statusFacts(effect);
    if(effect.type==='resource')facts.push(`${prefix}${effect.resource==='mp'?'Hồi':'Tạo'} ${effect.maxMpRatio?(effect.amount?effect.amount+' + ':'')+pct(effect.maxMpRatio)+' MP tối đa':effect.amount+' '+resourceName(actor,effect.resource)}`);
    if(effect.entryResource)facts.push('Đủ '+effect.entryResource.amount+' '+resourceName(actor,effect.entryResource.id)+': tiêu để vào dạng');
    if(effect.type==='enter_mode'&&actor.combatModes[effect.mode]?.renewal){
      const mode=actor.combatModes[effect.mode], {maxStacks,attackFactor}=mode.renewal;
      const attack=(effect.modeAppliedModifiers??mode.statModifiers).attack;
      const tiers=Array.from({length:maxStacks},(_,i)=>'+'+pct(attack*attackFactor**i)+' ATK · '+(mode.durationRounds+i)+' vòng');
      facts.push(tiers.join(' → '));
      rules.push('Dùng lại trong dạng để lên một tầng và làm mới thời hạn. Hết dạng sẽ mất các tầng.');
      continue;
    }
    if(effect.type==='enter_mode'&&actor.combatModes[effect.mode]?.skillDamageAmplification)facts.push('Trong dạng: khuếch đại '+pct(actor.combatModes[effect.mode].skillDamageAmplification)+' sát thương kỹ năng');
    if(effect.entryTargetStatus){
      const mark=content.statuses[effect.entryTargetStatus.id];
      facts.push('Mục tiêu có ít nhất '+effect.entryTargetStatus.min+' '+mark.name+' trước khi dùng chiêu');
      if(effect.refreshActiveMode)rules.push('Đủ điều kiện khi đang trong dạng sẽ làm mới thời hạn.');
    }
    if(['enter_mode','prepare_mode'].includes(effect.type)) {const mode=actor.combatModes[effect.mode];facts.push((effect.type==='prepare_mode'?'Đầu vòng sau: ':'Triển khai ')+mode.name);for(const [key,n]of Object.entries(mode.baseStatBonuses)) facts.push('+'+n+' '+statName(key)+' căn bản');for(const [key,n]of Object.entries(effect.modeAppliedModifiers??mode.statModifiers??{}))facts.push(signed(n)+' '+statName(key)+(mode.teamAuraElements?' cho đồng đội Thủy/Lôi':''));if(mode.teamAuraElements)facts.push('ATK tăng gấp đôi khi Lôi Sấm Thịnh Nộ tồn tại');if(mode.roundStartAbility&&!mode.debuffAttack){const pulse=content.abilities[mode.roundStartAbility]?.effects.find(e=>e.type==='damage');if(pulse)facts.push('Đầu vòng: đánh toàn địch '+pct(pulse.multiplier*(effect.rankDamageFactor??1))+' '+statName(pulse.scalingStat??'magic')+' · '+ELEMENT_NAMES[pulse.element]);}if(mode.teamShieldDamageReduction)facts.push('Khiên cả đội chịu ít hơn '+pct(mode.teamShieldDamageReduction)+' sát thương');if(mode.roundStartAbility&&content.abilities[mode.roundStartAbility].activation!=='passive')facts.push('Từ đầu vòng kế: Liên kích '+content.abilities[mode.roundStartAbility].name+' theo Rank của kỹ năng');if(mode.mainTurnTeamMpRatio)facts.push('Đầu lượt chính của bản thân: hồi '+pct(mode.mainTurnTeamMpRatio)+' MP tối đa toàn đội');if(mode.roundEndAbility&&!mode.moonlightField){const pulse=content.abilities[mode.roundEndAbility]?.effects.find(e=>e.type==='damage');if(pulse)facts.push('Cuối vòng: '+pct(pulse.multiplier*(effect.rankDamageFactor??1))+' '+statName(pulse.scalingStat??'magic')+' lên toàn địch');}if(mode.moonlightField){const f=mode.moonlightField,pulse=content.abilities[f.roundEndAbility].effects[0];facts.push('Toàn địch: −'+pct(-f.enemyModifiers.attack)+' ATK/MAG · nhận thêm '+pct(f.moonDamageTaken)+' sát thương Nguyệt','Đầu vòng: giải 1 hiệu ứng bất lợi và cấp 1 Hộ Ấn toàn đội','Có Chúc Phúc: cuối vòng đánh toàn địch '+pct(pulse.multiplier*(effect.rankDamageFactor??1))+' HP tối đa của Luna · loại đòn theo Chúc Phúc');}if(actor.passive?.type==='moonlight_potency')facts.push('Hạt Giống Bội Thu: +'+pct(actor.passive.modeRatio)+' sát thương trước khuếch đại');for(const id of mode.boundStatuses??[])facts.push(content.statuses[id].name+' · luôn hiệu lực cùng dạng');if(mode.penetration)facts.push('Trong dạng: xuyên '+pct(mode.penetration.ratio)+' '+(mode.penetration.damageType==='magical'?'RES':'DEF'));if(mode.lifetime==='permanent')facts.push('Duy trì đến hết trận');if(mode.bypassEvasion)facts.push('Hội Tâm · bỏ qua né tránh khi dạng còn hiệu lực');if(mode.mpCostReduction)facts.push('Chiêu công kích: −'+pct(mode.mpCostReduction)+' MP');if(mode.entryEffects?.[0]?.type==='resource')facts.push('Hồi đầy MP khi biến hình');if(mode.entryEffects?.[0]?.type==='shield') facts.push('Khi lên giáp: khiên '+pct(mode.entryEffects[0].multiplier)+' HP tối đa → '+Math.round(actor.stats.maxHp*mode.entryEffects[0].multiplier));if(mode.exitCooldown)facts.push('Sau khi rời dạng: hồi chiêu '+mode.exitCooldown.rounds+' vòng');if(mode.debuffAttack){const f=effect.rankDamageFactor??1,begin=content.abilities[mode.roundStartAbility],end=content.abilities[mode.roundEndAbility];facts.push('Mỗi debuff trên địch: +8% ATK · tối đa 24%','Đầu vòng sau: '+pct(begin.effects[0].multiplier*f)+' ATK toàn địch + Bài Ca Liên kích '+pct(begin.effects[1].multiplier*f)+' ATK Chúc Phúc','Cuối vòng: '+pct(end.effects[0].multiplier*f)+' ATK toàn địch + khiên '+pct(end.effects[1].multiplier*f)+' ATK toàn đội');}if(mode.durationRounds) facts.push(mode.durationRounds+' vòng, tính cả vòng gọi');if(mode.durationTurns) facts.push(mode.durationTurns+(mode.durationClock==='main_turn'?' lượt chính của bản thân':' lượt, tính cả lượt thi triển'));if(mode.evasion&&mode.evasion.damageTypes.includes('physical')&&mode.evasion.damageTypes.includes('magical'))facts.push('Né '+pct(mode.evasion.cap)+' đòn vật lí và phép khi dạng còn hiệu lực');else if(mode.evasion)facts.push('Né '+pct(mode.evasion.cap)+' đòn '+(mode.evasion.damageTypes.includes('physical')?'vật lí':'phép'));if(effect.followUpBonus!==undefined)facts.push('Liên kích: '+pct(content.abilities[actor.passive.followUpAbility].effects[0].multiplier+effect.followUpBonus)+' MAG · tối đa '+actor.passive.modePerRound+' lần/vòng');rules.push(mode.description);}
    if(effect.type==='summon_enemy')facts.push('Triệu hồi '+effect.count+' '+content.enemies[effect.enemyId].name+' · tối đa '+effect.maxAdds+' trên sân');
    if(effect.type==='summon_companion'){const c=actor.companions[effect.companion];facts.push('Đầu vòng sau: '+c.name+' · '+c.durationRounds+' vòng');facts.push('Đầu/cuối vòng: '+pct(content.abilities[c.roundStartAbility].effects[0].multiplier)+' DEF · Thổ · toàn địch');rules.push('Tính một lần mỗi đầu và cuối vòng, sau Vòng Phụ; không chiếm lượt hay ô đội hình.','Là Liên kích theo thời điểm, không được kích hoạt thêm bởi đòn của Drake, đồng đội hoặc Liên kích khác.');}
    if(effect.type==='end_mode'){const modeName=actor.combatModes?.[effect.mode]?.name??effect.mode;facts.push(skill.effects.some(inner=>inner.type==='damage')?'Sau khi đánh xong: thu hồi '+modeName:'Thu hồi '+modeName+' ngay khi dùng');}
    if(effect.type==='turn_order_field') {if(effect.kind==='speed_shift'){facts.push('Toàn đội '+signed(effect.allySpeed)+' SPD · toàn địch '+signed(effect.enemySpeed)+' SPD · '+extendedFieldDuration(actor,skill.id,effect)+' vòng');rules.push('Hiệu ứng bàn đấu, không phải buff/debuff; không thể xóa bằng giải hiệu ứng. Xếp lượt theo SPD toàn bàn.');}else{facts.push('Đồng minh trước · đối thủ sau · '+extendedFieldDuration(actor,skill.id,effect)+' vòng');if(effect.arena)rules.push('Trong Đấu Trường: toàn đội '+signed(effect.arena.allySpeed)+' SPD, toàn địch '+signed(effect.arena.enemySpeed)+' SPD; không ưu tiên phe.');}rules.push('Vòng thi triển được tính là vòng đầu; kết thúc sau Vòng Phụ.');}
    if(effect.type==='restore_team'){facts.push('Có '+effect.minimum+' '+resourceName(actor,effect.resource)+' khi bắt đầu chiêu: tiêu hết, hồi đầy HP/MP toàn đội, giải bất lợi và làm mới kỹ năng');rules.push('Chỉ hồi phục đồng đội còn sống. Không làm mới nội tại, trang bị hoặc thời hạn dạng chiến đấu.');}
    if(effect.type==='cleanse')facts.push(effect.count!==undefined?'Giải '+effect.count+' hiệu ứng bất lợi mỗi người':'Giải toàn bộ hiệu ứng bất lợi');
    if(effect.type==='dispel'){facts.push('Xóa '+(effect.all?'toàn bộ':effect.count)+' buff địch');rules.push('Không xóa khiên, dạng chiến đấu hoặc hiệu ứng bàn đấu. Buff cùng loại nhiều tầng vẫn tính một loại.');}
    if(effect.type==='reduce_cooldowns'){facts.push('Giảm '+effect.amount+' vòng hồi chiêu đang có của người nhận');rules.push('Không giảm thấp hơn 0; không giảm hồi chiêu của người thi triển khi bị loại khỏi mục tiêu.');}
    if(effect.type==='increase_cooldowns'){facts.push('Kỹ năng địch có hồi chiêu tối thiểu '+(effect.minCooldown??1)+' vòng: tăng thêm '+effect.amount+' vòng hồi chiêu');rules.push('Áp cho mọi kỹ năng chủ động của mục tiêu có hồi chiêu từ '+(effect.minCooldown??1)+' vòng; kỹ năng không hồi chiêu không bị ảnh hưởng.');}
    if(effect.onHitStatus?.chanceScaling){const q=effect.onHitStatus.chanceScaling;facts.push('Tỉ lệ Choáng: '+Number((statusApplicationChance(content,{...actor,statuses:actor.statuses??[]},q)*100).toFixed(1))+'% theo '+STAT_LABELS[q.stat]+' '+(q.basis==='base'?'căn bản':'hiện tại')+' · tối đa '+Number(q.cap*100)+'% tại '+q.at+' '+STAT_LABELS[q.stat]+' · boss miễn nhiễm');}
    if(effect.requiresDamageHit)rules.push('Chỉ áp dụng sau khi mục tiêu thực sự nhận sát thương HP hoặc khiên của chiêu; nhiều hit vẫn chỉ cấp một lần sau đòn.');
    if(effect.type==='grant_extra_turn'){
      if(skill.selectedAllyBuffBonus?.requireForExtraTurn){
        if(effect.to==='self')facts.push('Chọn thợ săn trong hội để tăng hiệu quả buff thêm 50% và cho cả hai 1 Lượt Thêm.');
        continue;
      }
      if(effect.selectAlly)facts.push('Một đồng đội Hồn Kiếm khác còn sống ở ô nhỏ nhất; không có thì chỉ bản thân nhận lượt');
      facts.push((effect.to==='self'||skill.target==='self'?'Bản thân':skill.target==='ally'?'Người được chọn':'Người nhận')+': 1 Lượt Thêm trong Vòng Phụ');
      rules.push('Mỗi người nhận tối đa một Lượt Thêm mỗi vòng.','Trong Vòng Phụ, chỉ bỏ qua hiệu ứng cấp lượt; vẫn tiêu MP và hồi chiêu.');
    }
  }
  if(skill.effects.some(effect=>effect.formulaScaling)){
    const power=formulaPower(actor,{correct:choices.formulaCorrect??0,contributors:choices.formulaContributors??0});
    facts.push((choices.live?'Hiện tại':'Giả định')+': '+power.correct+'/3 dấu đúng · +'+power.baseMagic+' MAG căn bản');
    const authored=skill.effects.find(effect=>effect.formulaScaling),perfect=formulaDamage(authored,{correct:3});rules.push('Mỗi dấu đúng vị trí tăng '+pct(authored.formulaScaling.perCorrect)+' MAG cho từng hit. Đúng cả ba: mỗi hit '+pct(perfect.multiplier)+' MAG và xuyên '+pct(perfect.penetration)+' RES.','Công thức và MAG nội tại được chốt một lần khi thi triển; buff MAG hiện có áp dụng sau phần cộng căn bản.');
  }
  if(skill.cost?.hpMaxRatio){facts.push('Tiêu '+pct(skill.cost.hpMaxRatio)+' HP tối đa → '+hpCost(skill,actor)+' HP');rules.push('Chi phí không thể tự hạ gục; cần còn nhiều HP hơn số phải trả. Không bị khiên chặn, không kích hoạt phản đòn.');}
  if(actor.passive?.type==='spent_team_resource_stat'&&teamSpent>0)facts.push('Nội tại: +'+pct(actor.passive.ratio)+' ATK cho kỹ năng này');
  if(actor.passive?.type==='unbuffed_target_damage'&&skill.effects.some(e=>e.type==='damage'))facts.push('Mục tiêu không có buff: +'+pct(actor.passive.ratio)+' sát thương');
  if(actor.passive?.type==='target_buff_damage'&&skill.effects.some(effect=>effect.type==='damage')){const count=choices.buffCount??0;facts.push((choices.live?'Hiện tại':'Giả định')+': '+count+' loại buff địch · +'+pct(buffDamageBonus(actor.passive,count))+' sát thương');}
  if(actor.passive?.type==='low_hp_damage'&&skill.effects.some(effect=>effect.type==='damage'))facts.push((choices.live?'Hiện tại':'Giả định')+': nội tại +'+pct(lowHpDamageBonus(actor.passive,(choices.hpPercent??100)/100))+' sát thương');
  if(skill.target==='adjacent_allies'){facts.push('Hai ô kề · nối vòng ô 1 ↔ 4');rules.push('Không tự chọn người nhận và không tác động lên bản thân.','Ô trống hoặc đồng đội đã gục không được thay bằng ô khác.',...(skill.effects.some(e=>e.type==='grant_extra_turn')?['Lượt đã có không cộng dồn; người nhận vẫn cần đủ MP và kỹ năng hết hồi chiêu để dùng chiêu mong muốn.']:[]));}
  if(skill.target==='enemy_splash'){facts.push('Mục tiêu chính và hai ô kề');rules.push('Không nối vòng hai đầu đội hình; ô trống hoặc địch đã gục không kéo mục tiêu khác vào.','Là đòn diện rộng: không bị Khiêu khích/Che chắn chuyển hướng, không kích hoạt Liên kích phép đơn mục tiêu.');}
  if(skill.target==='random_enemies'){facts.push('Mỗi đòn chọn ngẫu nhiên một địch còn sống');rules.push('Có thể trúng lặp; một địch còn sống sẽ nhận toàn bộ các đòn.','Không ưu tiên mục tiêu đang chọn. Như đòn đa mục tiêu: bỏ qua Khiêu khích và Che chắn, không kích hoạt Liên kích phép đơn mục tiêu.');}
  if(actor.passive?.type==='target_debuff_damage' && skill.effects.some(effect=>effect.type==='damage')){const count=choices.debuffCount??0;facts.push((choices.live?'Hiện tại':'Giả định')+': '+count+' loại debuff · +'+pct(debuffDamageBonus(actor.passive,count))+' sát thương');}
  if(skill.cost?.preferResource){const preferred=skill.cost.preferResource;rules.push('Đủ '+preferred.amount+' '+resourceName(actor,preferred.id)+': tự dùng tầng, không tốn MP. Thiếu tầng: trả '+skill.cost.mp+' MP và giữ nguyên tầng.','Cách trả được chốt khi thi triển; không đổi sang cách còn lại giữa chừng.');}
  if(cost?.consumeAt==='after')rules.push('Tài nguyên được tiêu sau khi gây sát thương.');
  if(actor.passive?.type==='extra_mp_damage'&&(skill.cost?.mp??0)>0&&skill.effects.some(e=>e.type==='damage')){
    const cap=Math.ceil(skill.cost.mp*actor.passive.extraCostRatio),extra=choices.live?Math.min(cap,Math.max(0,actor.mp-skill.cost.mp)):cap;
    facts.push(`MP nội tại: tối đa +${cap} · sát thương ${choices.live?'hiện tại ':'tối đa '}×${number(1+actor.passive.maxDamageBonus*extra/cap)}`);
    rules.push('MP bổ sung chỉ tính một lần cho cả chiêu; thiếu MP thì hiệu quả giảm theo phần thực tiêu.');
  }
  for(const exclusive of exclusivePassives(actor)){
  if(exclusive.pveOnly&&actor.pvpCombat)continue;
  const relatedExclusive=exclusive && (exclusive.abilityIds ? exclusive.abilityIds.includes(skill.id) : skill.effects.some(effect=>{
    const status=content.statuses[effect.status];
    return SPECIAL_EXCLUSIVE_TYPES.includes(exclusive.type)&&(exclusive.type==='skill_hp_difference_stat'&&effect.type==='damage'&&typeof skill.id==='string'&&!skill.id.startsWith('$')&&skill.activation!=='passive'||exclusive.type==='mode_bound_status'&&effect.type==='enter_mode'&&effect.mode===exclusive.modeId||exclusive.type==='mode_mp_discount'&&(effect.mode===exclusive.modeId||actor.activeMode===exclusive.modeId&&effect.type==='damage')||exclusive.type==='resource_skill_stat'&&cost?.id===exclusive.resourceId||exclusive.type==='heal_threshold'&&effect.type==='heal'||exclusive.type==='resource_stat_status'&&(cost?.id===exclusive.resourceId||effect.resource===exclusive.resourceId)||['defend_recovery','defend_adjacent_support'].includes(exclusive.type)&&skill.id==='$defend'||exclusive.type==='extra_payment_stat'&&effect.type==='damage'&&skill.cost?.mp>0||exclusive.type==='brace_chance'&&(effect.type==='damage'||effect.status===exclusive.statusId)||['team_tag_power','shield_break_mp'].includes(exclusive.type)&&effect.type==='damage'||exclusive.type==='ward_shield'&&status?.effectImmunity) || exclusive.type==='dodge_heal'&&status?.modifiers?.evasion || exclusive.type==='shield_break_heal_bonus'&&effect.type==='shield' || exclusive.type==='cover_damage_reduction'&&status?.cover;
  }));
  if(relatedExclusive){
    const p=exclusive,tag='Trấn Phái: ';
    if(p.type==='field_duration')facts.push(tag+'Trường thời gian kéo dài thêm '+p.extraRounds+' vòng');
    if(p.type==='field_stat_boost')facts.push(tag+'Trong trường do bản thân tạo: '+Object.entries(p.modifiers).map(([k,n])=>signed(n)+' '+statName(k)).join(' · '));
    if(p.type==='skill_damage')facts.push(tag+`+${pct(p.ratio)} sát thương`);
    if(p.type==='skill_penetration')facts.push(tag+(p.minSpent?`Tiêu từ ${p.minSpent} ${resourceName(actor,cost?.id)} → `:'')+`xuyên thêm ${pct(p.ratio)} DEF`);
    if(p.type==='skill_resource_bonus')facts.push(tag+`+${p.amount} ${resourceName(actor,p.resource)}${p.oncePerRound?' · 1 lần/vòng':''}`);
    if(p.type==='after_skill_status'&&p.baseStatModifiers)facts.push(tag+p.description);
    if(p.type==='after_skill_status'){
      const start=facts.length;statusFacts({type:'status',status:p.statusId,duration:content.statuses[p.statusId]?.persistent?undefined:p.duration,to:p.to==='targets'?'targets':'self'});
      for(let i=start;i<facts.length;i++)facts[i]=tag+facts[i];
    }
    if(p.type==='next_turn_heal')facts.push(tag+`Đầu lượt kế tiếp, hồi ${pct(p.ratio)} HP tối đa một lần`);
    if(p.type==='consumed_targets_mp')facts.push(tag+`Tiêu dấu trên ít nhất ${p.minTargets} địch → hồi ${p.amount} MP sau chiêu`);
    if(p.type==='fresh_mark_bonus')facts.push(tag+`Địch chưa có dấu: gắn thêm ${p.amount} ${content.statuses[p.statusId].name}${p.oncePerRound?' · 1 lần/vòng':''}`);
    if(p.type==='dodge_heal')facts.push(tag+`Né vật lí: hồi ${pct(p.ratio)} HP tối đa · 1 lần/vòng`);
    if(p.type==='shield_break_heal_bonus')facts.push(tag+`+${pct(p.ratio)} lượng hồi từ vỡ khiên`);
    if(p.type==='cover_damage_reduction')facts.push(tag+`Nhận đòn thay: giảm thêm ${pct(p.ratio)} sát thương`);
    if(p.type==='after_skill_shield'){
      const amount=exclusiveShieldAmount(content,p,skill,key=>previewExclusiveStat(content,actor,key));
      const where=p.target==='all_allies'?'toàn đội':p.target==='self'?'bản thân':'đồng đội HP thấp nhất';
      facts.push(tag+`Khiên ${where}: ${number(amount)} (${pct(p.ratio)} ${statName(p.stat)} · Rank ${skill.skillRank??1})`);
    }
    if(SPECIAL_EXCLUSIVE_TYPES.includes(p.type)&&p.type!=='after_skill_shield')facts.push(tag+p.description);
    rules.push(...(p.rules??[]));
  }
  }
  if((choices.powderSpent??0)>0){facts.push('Thuốc Súng: tiêu '+choices.powderSpent+' → xuyên thêm '+pct(sharedPenetration(content,{gunpowder:choices.powderSpent}))+' DEF/RES cho chiêu');const bonus=spentSharedDamage(actor,{gunpowder:choices.powderSpent});if(bonus&&skill.effects.some(e=>e.type==='damage'))facts.push('Nội tại: +'+pct(bonus)+' sát thương cho chiêu này');rules.push('Lấy MP thực trả sau giảm chi phí; tính cả MP phụ trội, trước hoàn MP. Không đủ đạn vẫn dùng được.');}
  if(skill.cost?.teamResource){const c=skill.cost.teamResource;facts.push('Tiêu '+(c.all?'toàn bộ (ít nhất '+c.min+')':c.amount)+' '+teamResourceDefinition(content,c.id).name+' của đội');rules.push('Thiếu Bằng Chứng không thể thi triển; tiêu trước sát thương, mỗi kỹ năng chỉ trả một lần.');}
  if(skill.formationVariants)facts.push('Ô '+((actor.formationSlot??0)+1)+': '+(skill.target==='all_enemies'?'toàn địch':'một kẻ địch')+' · ô 1/3 đơn mục tiêu, ô 2/4 diện rộng');
  const initialCooldownZero=exclusivePassives(actor).some(p=>p.type==='initial_cooldown_zero'&&p.abilityIds?.includes(skill.id));
  if(skill.initialCooldown)facts.push(initialCooldownZero?'Khởi đầu trận: sẵn sàng ngay nhờ Trấn Phái':'Khởi đầu trận: hồi chiêu '+skill.initialCooldown+' vòng');
  if(skill.maxSelfStatus)rules.push('Đạt đủ '+content.statuses[skill.maxSelfStatus].maxStacks+' tầng thì không thể dùng thêm; không tự hồi MP.');
  if(skill.requiresTargetStatus)rules.push(`Cần mục tiêu có ${content.statuses[skill.requiresTargetStatus].name}.`);
  if(skill.requiresResource)facts.push('Cần '+skill.requiresResource.min+' '+resourceName(actor,skill.requiresResource.id)+' · không tiêu tầng');
  if(skill.requiresMode)rules.push('Chỉ dùng khi '+actor.combatModes[skill.requiresMode].name+' hiện diện.');
  for(const gear of actor.gearEffects??[]){const t=gear.effect.type;
    if(t==='paid_mp_damage'&&!skill.id.startsWith('$')&&skill.effects.some(e=>e.type==='damage'))facts.push(gear.name+': +'+pct(gear.effect.ratio)+' sát thương mỗi '+gear.effect.perMp+' MP thực tiêu · tối đa '+pct(gear.effect.cap)+'/chiêu');
    if(t==='defend_mp_share'&&skill.id==='$defend')facts.push(gear.name+': chia lượng MP thực hồi cho đồng đội khác · 1 lần/vòng/đội');
  }
  const orderPassive=actor.passive;
  if (orderPassive?.type==='detonation_base_growth' && skill.effects.some(effect=>effect.type==='damage'&&effect.consumeStatus===orderPassive.statusId)) {
    facts.push('Tia sáng: +'+orderPassive.increment+' MAG căn bản khi kích nổ · tối đa +'+orderPassive.cap);
    rules.push('Tăng một lần mỗi chiêu nếu có Prisma thực sự bị tiêu; dùng chung tiến độ giữa các chiêu kích nổ.');
  }
  if (orderPassive?.type==='later_target_base_stat' && !skill.id?.startsWith('$') && skill.activation!=='passive' && skill.effects.some(effect=>effect.type==='damage')) {
    const bonus='+'+number(orderPassive.amount)+' '+statName(orderPassive.stat)+' căn bản';
    facts.push(orderPassive.name+': '+(choices.live ? (choices.baseStatBonuses?.[orderPassive.stat] ? bonus+' · đang kích hoạt' : 'chưa đủ điều kiện') : bonus+' khi có mục tiêu đứng sau'));
  }
  const growth=hitGrowthRatio(content,actor);if(growth>0&&skill.effects.some(e=>e.type==='damage'))facts.push('Thăng Tiến: mỗi đòn sau ×'+number(1+growth)+' sát thương cơ sở trên cùng mục tiêu');
  const summary=skill.effects.some(e=>e.type==='turn_order_field'&&e.kind==='speed_shift')?'Điều chỉnh SPD hai phe bằng trường thời gian.':skill.description??(skill.id==='$defend'?'Phòng thủ và hồi MP để chuẩn bị cho lượt sau.':'Tấn công một kẻ địch.');
  return {summary,facts:unique(facts),rules:unique(rules)};
}

function modeDuration(mode){
  if(mode.lifetime==='rounds')return mode.durationRounds+' vòng';
  return mode.durationTurns+(mode.durationClock==='main_turn'?' lượt chính':' lượt');
}

export function passivePresentation(actor,content) {
  const p=actor.passive;
  if(!p)return null;
  const facts=[],rules=[];
  let summary='',name=p.name??({damage_reduction:'Bền bỉ',shield_break_heal:'Dư âm thủy hộ'}[p.type]??'Năng lực đặc trưng');
  switch(p.type){
    case 'team_mp_charge_mode':{
      const mode=actor.combatModes[p.modeId];
      const finish=moonlightPulseRank(content,actor,content.abilities[mode.resourceEndAbility]);
      summary=p.description;
      facts.push(mode.summary,'Đánh thường trong dạng: '+pct(mode.basicAttack.multiplier)+' ATK, tiêu '+mode.basicAttack.resourceCost+' Ngân Kiếm',
        'Dùng hết Ngân Kiếm: Liên kích '+pct(linkedDamageMultiplier(finish.effects[0]))+' ATK lên toàn địch rồi thoát dạng.');
      rules.push('Tính MP thực trả của cả Yinguang và đồng đội. Đủ MP thì vào dạng sau khi kỹ năng xử lý xong.','Liên kích cuối tăng theo Rank của '+content.abilities[finish.rankFromAbility].name+'.');
      break;
    }
    case 'starting_resource_skill_chance':summary='Mang ánh sáng vào trận, tiếp sức qua từng nhát kiếm.';facts.push('Bắt đầu trận: '+p.initial+' '+actor.resources[p.resource].name,content.abilities[p.abilityId].name+': có cơ hội thêm '+p.amount+' '+actor.resources[p.resource].name,'Tối đa '+pct(p.cap)+' tại '+p.atStat+' ATK căn bản');rules.push('ATK căn bản gồm phân bổ, trang bị và cộng chỉ số nền; buff ATK% trong trận không tăng tỷ lệ. Không vượt trần tài nguyên. Phòng kế tiếp hoặc chuyển phase không nạp lại Cộng Hưởng.');break;
    case 'defense_average_conversion':summary='Phòng ngự càng vững, đòn đánh càng mạnh.';facts.push('ATK căn bản: '+pct(p.ratio)+' trung bình DEF và RES hiện tại','Tối đa +'+p.cap+' ATK');rules.push('Tính lại theo DEF và RES đang hiệu lực, rồi mới áp buff ATK.');break;
    case 'ally_creation_followup':{const hit=content.abilities[p.followUpAbility].effects[0];summary='Tiếp ứng kỹ năng tạo Hồn Kiếm trực tiếp của đồng đội khác.';facts.push('Liên kích: '+pct(hit.multiplier)+' '+statName(hit.scalingStat??'magic')+' · '+DAMAGE_TYPE_NAMES[hit.damageType]+' '+elementLabel(hit,ELEMENT_NAMES),'Tạo '+p.amount+' Hồn Kiếm · '+(p.perRound??1)+' lần/vòng');rules.push('Nhắm địch còn nhiều HP nhất. Không kích từ bản thân, tăng trưởng tự nhiên hoặc nội tại.');break;}
    case 'true_strike':summary=p.description;facts.push('Hội Tâm · mọi đòn tấn công');rules.push('Bỏ qua né tránh; vẫn tính phòng thủ, khiên và giảm sát thương.');break;
    case 'damage_penetration':summary='Phi lao xuyên giáp mà không cần điều kiện.';facts.push('Mọi đòn vật lí: xuyên '+pct(p.ratio)+' DEF');rules.push('Đánh thường và kỹ năng đều tính. Không thay đổi DEF thật của mục tiêu.','Cộng với xuyên giáp kỹ năng, trang bị và Thuốc Súng; tổng tối đa 100%.');break;
    case 'element_received_charge':summary='Mỗi hit Lôi từ kỹ năng hoặc Liên kích của phe mình tiếp sức cho Judy.';facts.push('+1 '+actor.resources[p.resource].name+'/hit/mục tiêu · tối đa '+actor.resources[p.resource].max);rules.push('Tính cả Judy; nhiều hit và diện rộng tạo theo từng lần gây sát thương HP/khiên.','Không tính đánh thường, phản công, Độc hoặc đòn của địch. Né hoàn toàn không tạo tầng.','Chiêu tiêu tầng chốt lượng tiêu trước; hit Lôi của chính chiêu đó có thể tạo tầng mới.');break;
    case 'powder_ally_followup':{const follow=content.abilities[p.followUpAbility],hit=exclusiveDamageEffect(actor,follow.id,follow.effects.find(e=>e.type==='damage'));summary='Tiếp ứng kỹ năng công kích của đồng đội khác bằng một loạt đạn bất ngờ.';facts.push('Liên kích: '+pct(hit.primaryMultiplier??hit.multiplier)+' ATK chính / '+pct(hit.multiplier)+' ATK hai ô kề · Thường','Tối đa '+p.perRound+' lần/vòng · chọn mục tiêu chính ngẫu nhiên','Chiêu kích hoạt có dùng Thuốc Súng: xuyên thêm 10% DEF/viên ở mục tiêu chính · tạo 1 viên');rules.push('Hai ô kề không nối vòng. Không tự kích từ Isabelle, đánh thường, phản công hoặc Liên kích khác.','Vòng Chính và Vòng Phụ dùng chung giới hạn. Mỗi kỹ năng chỉ kích một lần dù có nhiều hit.','Toàn đội dùng Thuốc Súng: mỗi 5 MP thực trả tiêu 1 viên hiện có, tối đa 6; mỗi viên xuyên thêm 10% DEF/RES cho toàn chiêu.','Kỹ năng hỗ trợ cũng tiêu đạn. Trừ trước khi chiêu tạo thêm đạn; không đủ đạn vẫn thi triển.');break;}
    case 'spent_shared_damage':summary='Dồn Thuốc Súng vào sức công phá của chính kỹ năng.';facts.push('+'+pct(p.perCharge)+' sát thương/Thuốc Súng thực tiêu · tối đa +'+pct(p.cap));rules.push('Tính lượng tiêu cho kỹ năng hiện tại, không dùng tổng cả vòng. Không để lại buff.','Tài nguyên chung: mỗi 5 MP thực trả tiêu 1 viên có sẵn, xuyên thêm 10% DEF/RES/viên. Kỹ năng hỗ trợ cũng tiêu.','Trừ đạn trước khi chiêu tạo thêm; hết đạn vẫn dùng được kỹ năng.');break;
    case 'received_damage_counter':summary='Đón đòn địch rồi phản công bằng HP tối đa hiện tại.';facts.push('Phản đòn vật lí Quang · 50%–200% HP tối đa · 1 lần/vòng');rules.push('Hệ số = 50% + 150% × min(1, sát thương trước phòng thủ / HP tối đa).','Gộp các hit trúng vào bản thân trong cùng hành động; chờ hết đòn và cần còn sống.','Không tính DEF/RES, kháng hệ, giảm sát thương, trang bị giảm đòn hoặc khiên. Giữ điểm yếu và bonus của người tấn công.','Đánh vào khiên vẫn tính. Né, Độc và phản ứng khác không kích phản đòn.','Vòng Chính và Vòng Phụ dùng chung giới hạn.');break;
    case 'life_mortgage_pact':summary='Đặt khả năng hồi phục của mình vào lời hứa với ngày mai.';facts.push('Khi có Thế Chấp: +'+pct(p.damageBonus)+' sát thương','Chỉ nhận hồi HP từ bản thân khi còn nợ');rules.push('Hồi phục từ nguồn khác không hồi HP, không trả nợ; hồi theo thời gian xét người đã tạo hiệu ứng. Khiên, hồi MP và giải hiệu ứng vẫn hoạt động.','Tự hồi, hút máu và trang bị tự hồi vẫn trả nợ trước, phần dư mới hồi HP.','Bonus sát thương chốt đầu hành động, trước khi chiêu tiêu nợ; áp dụng toàn chiêu, không tăng theo Rank.','Nợ không giảm theo lượt hoặc khi choáng; Lượt Thêm trả chi phí riêng.');break;
    case 'element_ally_charge':summary=p.elementMatch==='any'?'Nhận Hàn Tinh khi đồng đội khác gây sát thương trực tiếp.':'Nhận Hàn Tinh khi đồng đội khác gây sát thương khác hệ Thủy.';facts.push('+1 '+actor.resources[p.resource].name+'/hành động · tối đa '+actor.resources[p.resource].max);rules.push('Xét hệ của từng hit gây sát thương, không xét hệ nhân vật. Không tự tích từ Finmel.','Một hành động chỉ tạo một tầng khi có đòn trúng hợp lệ.','Liên kích và phản công của đồng đội là hành động riêng. Sát thương HP hoặc khiên đều tính, kể cả đòn kết liễu.',p.elementMatch==='any'?'Né hoàn toàn và Độc không tính.':'Đòn chỉ gây sát thương Thủy, né hoàn toàn và Độc không tính.');break;
    case 'base_speed_physical_guard':summary='SPD căn bản của Albedo che chở toàn đội.';facts.push('Giảm tối đa '+pct(p.cap)+(p.protectsMagic?' sát thương vật lí và phép tại ':' sát thương vật lí tại ')+p.atSpeed+' SPD căn bản','Hiện tại: '+number(baseStatValue(actor,'speed'))+' SPD căn bản → '+pct(Math.min(p.cap,Math.max(0,baseStatValue(actor,'speed'))/p.atSpeed*p.cap))+' giảm sát thương');rules.push('Tính cả bản thân; Albedo phải còn sống. Buff/debuff SPD % không thay đổi hiệu quả.',p.protectsMagic?'Giảm sát thương trực tiếp. Nhiều nguồn cùng loại lấy mức mạnh nhất.':'Không giảm sát thương phép hoặc Độc. Nhiều nguồn cùng loại lấy mức mạnh nhất.');break;
    case 'altered_defense_damage':summary='Trừng phạt mọi thay đổi trên lớp giáp của mục tiêu.';facts.push('DEF hiện tại khác DEF căn bản: +'+pct(p.ratio)+' sát thương trực tiếp');rules.push('Cả tăng và giảm DEF đều tính. Xét lại trước mỗi hit.','Xuyên DEF chỉ thay phép tính đòn, không thay DEF của địch nên không tự kích hoạt.');break;
    case 'vampire_contingency':{const mode=actor.combatModes[p.modeId];summary='Luôn Khiêu Khích ngoài dạng; nhận sát thương xuống dưới 50% HP và còn sống sẽ đổi kế hoạch.';facts.push(mode.name+': +'+pct(mode.statModifiers.attack)+' ATK · '+mode.durationRounds+' vòng','Kích hoạt: Lượt Thêm · Bất Tử đến hết vòng','Liên kích: 320% ATK chính / 200% ATK hai ô kề · hút máu 25% HP thực gây ra');rules.push('Tính cả vòng kích hoạt. Kết thúc dạng nghỉ '+mode.reentryCooldownRounds+' vòng; ngoài dạng Khiêu Khích tự trở lại.','Đòn chí mạng ban đầu không được cứu. Bất Tử giữ ít nhất 1 HP, hết sau Vòng Phụ.','Mỗi kỹ năng chủ động công kích trong dạng gọi một Liên kích riêng; đây là ngoại lệ tự kích hoạt dành riêng Joshua.','Không kích từ đánh thường, Phòng thủ, Độc, phản công hoặc Liên kích khác.','Hai ô kề không nối vòng; mục tiêu chính gục vẫn đánh hai ô kề còn sống.','Lượt Thêm tuân thủ giới hạn một lần/người/vòng và không cấp tiếp trong Vòng Phụ.');break;}
    case 'spent_team_resource_buff':summary='Sau khi tiêu Hồn Kiếm, bản thân bước vào nhịp săn.';facts.push('Tiêu Hồn Kiếm: +30% ATK trong 3 lượt chính');rules.push('Kích hoạt sau khi chi phí Hồn Kiếm được trả; dùng lại làm mới thời hạn.','Chỉ tính khi bản thân thực sự tiêu Hồn Kiếm, không tính đồng đội tiêu hộ.');break;
    case 'spent_team_resource_stat':summary='Dồn sức vào kỹ năng của bản thân có tiêu Bằng Chứng.';facts.push('+'+pct(p.ratio)+' '+statName(p.stat)+' cho kỹ năng tiêu Bằng Chứng');rules.push('Chỉ tăng chỉ số khi tính kỹ năng đó, không tạo buff hay thay ATK lâu dài.','Áp dụng một lần cho toàn bộ kỹ năng, không nhân theo số Bằng Chứng.','Không tăng đánh thường, kỹ năng không tiêu Bằng Chứng hoặc Liên kích của đồng đội.');break;
    case 'mp_stat_conversion':summary='MP tối đa hiện tại chuyển thành MAG căn bản.';facts.push('+'+pct(p.ratio)+' MP tối đa thành MAG · tối đa +'+p.cap+' MAG','Đạt trần tại '+number(p.cap/p.ratio)+' MP tối đa');rules.push('MP hiện tại không ảnh hưởng. Tăng hoặc giảm MP tối đa cập nhật bonus ngay.','Cộng MAG căn bản trước buff % MAG; không cộng dồn từ mỗi lần cập nhật.');break;
    case 'formation_stance':summary='Vị trí đội hình quyết định thế đánh và đòn bùng nổ.';facts.push('Ô 1/3: '+p.odd.name+' · '+Object.entries(p.odd.modifiers).map(([k,n])=>signed(n)+' '+statName(k)).join(' · '),'Ô 2/4: '+p.even.name+' · '+Object.entries(p.even.modifiers).map(([k,n])=>signed(n)+' '+statName(k)).join(' · '));rules.push('Tính vị trí cố định, không dồn ô khi đồng đội gục.','Nhân vật chưa ở đội hình được preview theo ô 1; đổi giả định ở kỹ năng bùng nổ.');break;
    case 'support_charge_followup':{const follow=rankedSupportFollowup(content,actor);summary='Tích Tham Vọng để nối tiếp phép thuật của đồng đội.';facts.push('Đồng đội khác ngoài Quang/Ám dùng kỹ năng không gây sát thương: +1 Tham Vọng','Liên kích: '+pct(linkedDamageMultiplier(exclusiveDamageEffect(actor,follow.id,follow.effects[0])))+' MAG Lôi diện rộng · tiêu 1 tầng · tối đa '+p.perRound+' lần/vòng');rules.push('Không tính Phòng thủ, đánh thường hoặc kỹ năng của chính Charlotte khi tạo tầng.','Liên kích cần đồng đội khác gây sát thương phép: cả hệ nhân vật và đòn đánh đều ngoài Quang/Ám. Không kích từ Liên kích, phản công hay sát thương tự động.','Rank của Tài Năng Không Thể Lu Mờ tăng hệ số Liên kích. Vòng Phụ dùng chung giới hạn mỗi vòng.');break;}
    case 'mode_support_charge':summary='Tích Điểm Ngắm Gió trong mode từ nhịp phòng thủ của cả hai phe.';facts.push('Phòng thủ hoặc tạo khiên thành công: +'+p.amount+' tầng/hành động · tối đa '+actor.resources[p.resource].max);rules.push('Tính cả bản thân, đồng đội và địch. Khiên AoE hoặc Phòng thủ kèm khiên vẫn chỉ tính một hành động.','Khiên yếu hơn không thay được khiên cũ sẽ không tích tầng.','Ngoài mode không tích. Rời hoặc vào lại mode xóa tầng cũ.');break;
    case 'team_spend_penetration':summary='Dồn Hồn Kiếm vào sấm sét, rồi lặp lại bão giông khi kết liễu.';facts.push('Chiêu dùng Hồn Kiếm: xuyên '+pct(p.penetration)+' RES','Burst kết liễu: Liên kích lặp lại một lần/vòng, không trả MP hoặc Hồn Kiếm');rules.push('Tính toàn bộ hit và mục tiêu; nhánh trả MP không có xuyên RES từ nội tại.','Liên kích riêng của bản thân được coi là dùng Hồn Kiếm để xét xuyên RES, nhưng không phát sự kiện tiêu tài nguyên thật.','Không tự nối tiếp từ Liên kích; không tăng tự nhiên, không kích Shion. Vòng Phụ dùng chung hạn mức.','Cần còn sống và còn địch; đòn kết liễu Oán Hận chỉ tính khi thực sự gục.');break;
    case 'ally_team_creation':summary='Đáp lại kỹ năng tạo linh hỏa của đồng đội khác.';facts.push('Tạo thêm '+p.amount+' Hồn Kiếm · +40% ATK trong '+p.duration+' vòng · 1 lần/vòng');rules.push('Chỉ kỹ năng tạo trực tiếp; không tính tăng tự nhiên, nội tại, Phòng thủ, đánh thường hoặc bản thân.','Tạo khi đầy vẫn kích. Reserve trước khi tạo thêm, không lặp vô hạn.','Ba vòng tính cả vòng kích hoạt, không giảm riêng theo lượt hoặc Lượt Thêm.');break;
    case 'team_resource_mode':summary='Lắng nghe đủ sáu Hồn Kiếm để thức tỉnh.';facts.push('Đủ '+p.threshold+' Hồn Kiếm: tự vào dạng trong '+modeDuration(actor.combatModes[p.modeId]),'Trong dạng: +25% ATK · Khai Phá Điểm Yếu');rules.push('Không tiêu 6 Hồn Kiếm khi vào dạng.',actor.combatModes[p.modeId].lifetime==='rounds'?'Tính cả vòng kích hoạt. Hết dạng mà vẫn đủ tầng, có thể vào lại từ vòng kế.':'Hết dạng mà vẫn đủ tầng, có thể vào lại từ lượt kế.');break;
    case 'extra_phase_resource_buff':{const buffs=content.statuses[p.statusId].modifiers;summary='Có Lượt Thêm sẽ tiếp sức cho Akane ngay đầu Vòng Phụ.';facts.push('Tạo '+p.amount+' '+teamResourceDefinition(content,p.resource).name,...Object.entries(buffs).map(([key,n])=>signed(n)+' '+statName(key)+' · đến hết vòng'));rules.push('Mỗi vòng một lần, cần còn sống và có quyền Lượt Thêm khi Vòng Phụ bắt đầu.','Không cần tự tạo Lượt Thêm; đang Choáng vẫn kích nội tại. Lượng Hồn Kiếm này không kích Shion hoặc Yukino.');break;}
    case 'previous_round_team_spend_buff':summary='Hồn Kiếm đội đã tiêu ở vòng trước tiếp sức cho nét vẽ vòng này.';facts.push('Đầu vòng: +'+pct(p.perStack)+' '+statName(p.stat)+'/Hồn Kiếm đã tiêu','Tối đa +'+pct(p.cap)+' · đến hết vòng');rules.push('Chỉ tính Hồn Kiếm thực sự tiêu của phe mình trong vòng liền trước; cần còn sống khi đầu vòng.','Không tiêu thêm Hồn Kiếm; không có lượng tiêu ở vòng trước thì không nhận phần tăng.');break;
    case 'round_team_resource':summary='Duy trì linh hỏa ngay từ đầu trận.';facts.push('Đầu vòng: +1 Hồn Kiếm','Có ít nhất '+p.memberThreshold+' thành viên Hồn Kiếm: +2 và hồi '+pct(p.enhancedTeamMpRatio)+' MP tối đa toàn đội');rules.push('Tính cả thành viên đã gục; Amiya phải còn sống để kích.','Vòng đầu trận cũng tính. Không dùng hai hạn mức tăng trưởng tự nhiên.');break;
    case 'blessed_team_resource':summary='Mở rộng linh hỏa và nuôi dưỡng chúng qua lời chúc phúc.';facts.push('Trần Hồn Kiếm của đội: '+p.maximum,'Người mang Chúc Phúc nhận sát thương: +1 Hồn Kiếm · tối đa 2 lần/vòng');rules.push('Trần chốt theo đội lúc vào trận, không mất lượng đang có khi Kaguya gục.','Tính cả bản thân; sát thương HP hoặc khiên từ đòn trực tiếp, Liên kích và phản công.','Mỗi hành động tính một lần, dù trúng nhiều người hoặc nhiều đòn. Không tính Độc, chi phí HP hoặc né.','Người nhận đòn cần có Chúc Phúc; Kaguya cần còn sống.');break;
    case 'team_resource_growth':if(p.baseStatPerStack){summary='Mỗi Hồn Kiếm tạo hoặc tiêu tiếp sức cho thanh kiếm.';facts.push('+4 ATK căn bản/tầng · tối đa 3 tầng · '+p.duration+' lượt chính');rules.push('Mỗi Hồn Kiếm tạo hoặc tiêu tăng một tầng, kể cả tạo khi đã đầy.','Nhận tầng mới làm mới thời hạn toàn bộ tầng.','ATK căn bản được cộng trước buff phần trăm.');break;}summary='Mỗi Bằng Chứng được tạo hoặc tiêu tiếp sức cho Selene.';facts.push('+15% ATK/tầng · tối đa 3 tầng · 2 lượt chính');rules.push('Mỗi Bằng Chứng tính một lần; tạo khi đầy vẫn kích hoạt.','Làm mới thời hạn tất cả tầng; Vòng Phụ không giảm thời hạn.','Khi biến hình: +'+(actor.combatModes?.lunarmare?.baseStatBonuses?.attack??10)+' ATK căn bản, kỹ năng tấn công đổi; không đổi nền bàn đấu.');break;
    case 'spent_resource_followup':{const follow=resolveRankedAbility(content,actor,p.followUpAbility),damage=exclusiveDamageEffect(actor,follow.id,follow.effects.find(e=>e.type==='damage')),exposure=damage?.onHitStatus?.stacks??2;summary='Đồng đội khác tiêu Bằng Chứng sẽ được Simon tiếp ứng.';facts.push('Liên kích: '+pct(damage?.multiplier??1.6)+' ATK · vật lí Thủy · '+exposure+' Sơ Hở Thủy');}rules.push('Mỗi kỹ năng tiêu tài nguyên kích một lần, không tính theo số Bằng Chứng.','Chọn địch còn nhiều HP tuyệt đối nhất, hòa chọn theo thứ tự đội hình. Không chọn lại theo mục tiêu người chơi.','Không tự kích từ kỹ năng Simon hoặc Liên kích. Né không gắn Sơ Hở.');break;
    case 'spent_resource_team_mp':summary='Hoàn lại MP theo lượng Bằng Chứng cả đội thực sự đã tiêu.';facts.push('Cuối vòng: 4% MP tối đa/Bằng Chứng · tối đa 12% toàn đội');rules.push('Gộp Vòng Chính và Vòng Phụ, chỉ hồi một lần cuối vòng.','Genevieve phải còn sống; không hồi người đã gục. Tạo Bằng Chứng không được tính là tiêu.');break;
    case 'turn_delegate':summary='Đồng đội mang Voodoo mạnh hơn và nhận lượt chính của Rotary.';facts.push('+25% ATK và MAG cho người mang Voodoo','Đầu vòng có Voodoo: Rotary nhận 1 Lượt Thêm');rules.push('Chỉ một đồng đội khác được liên kết. Không chuyển lượt phụ.','Thời hạn trôi theo lượt chính của người nhận, gồm lượt được chuyển.','Choáng trên Rotary không ngăn chuyển lượt; Rotary gục thì liên kết kết thúc.');break;
    case 'ally_skill_charge_stance': {
      summary='Tích Nhịp từ kỹ năng và Liên kích của đồng đội khác. Dùng Phòng Thủ để đổi dạng.';
      const service=actor.combatModes[p.defaultMode],cleanup=actor.combatModes[p.alternateMode];
      facts.push(service.name+' · '+service.summary,cleanup.name+' · '+cleanup.summary,
        'Mỗi vòng: 1 Nhịp từ kỹ năng và 1 Nhịp từ Liên kích của đồng đội khác');
      rules.push('Cần ít nhất '+p.threshold+' Nhịp để vào Tổng Vệ Sinh. Hết Nhịp hoặc dùng Phòng Thủ lần nữa thì về Ca Trực.');
      break;
    }
    case 'defend_element_mp':summary='Phòng thủ tiếp ma lực cho đồng đội cùng hệ.';facts.push('Đồng đội '+ELEMENT_NAMES[p.element]+': hồi '+pct(p.ratio)+' MP tối đa');rules.push('Xét cả bản thân nếu cùng hệ. Người đã gục không nhận; Phòng thủ trong Vòng Phụ vẫn kích hoạt.');break;
    case 'basic_resource':{summary='Đánh thường tích sức mạnh cho những đợt Liên kích.';facts.push('Sau Đánh thường: +'+p.amount+' '+resourceName(actor,p.resource)+' · tối đa '+actor.resources[p.resource].max);const tr=exclusivePassive(actor,'starting_basic_resource_chance');facts.push('Bắt đầu trận: '+(tr?.initial??0)+' '+resourceName(actor,p.resource));if(tr)facts.push('Trấn Phái: thêm 1 tầng với tỉ lệ '+pct(Math.min(tr.cap,Math.max(0,baseStatValue(actor,tr.stat))/tr.atStat*tr.cap))+' · 100% tại '+tr.atStat+' ATK căn bản');rules.push('Không tạo từ kỹ năng, Phòng thủ, Liên kích hoặc phản công.');break;}
    case 'defend_adjacent_mp':summary='Phòng thủ tiếp MP cho hai đồng đội ở hai ô kề.';facts.push('Hồi '+pct(exclusivePassives(actor).find(e=>e.type==='defend_adjacent_support')?.ratio??p.ratio)+' MP tối đa hiện tại/người');const neighborGuard=exclusivePassives(actor).find(e=>e.type==='defend_adjacent_support');if(neighborGuard)facts.push(neighborGuard.description);rules.push('Nối vòng ô 1 và 4, không hồi cho bản thân.','Bỏ qua ô trống và người đã gục, không tìm người thay thế.','Phòng thủ trong Vòng Phụ vẫn kích hoạt; không kích hoạt khi bị choáng hoặc chỉ nhận buff Phòng thủ.');break;
    case 'agony_revenant':summary=p.description;facts.push('0 HP vẫn hành động · giảm 30% sát thương trong Oán Hận','Sát thương Nguyệt luôn trừ thẳng HP tối đa');rules.push('Kích hoạt ở vòng N, kết thúc cuối vòng N+1 sau Vòng Phụ.','HP tối đa đã mất giữ nguyên suốt trận; về 0 thì chết hẳn. Không nhận hồi HP hoặc khiên trong Oán Hận.','Đòn không mang Nguyệt đưa HP về 0 mới kích Oán Hận; các hit tiếp theo bào mòn HP tối đa.','Trở lại không phải hồi máu kỹ năng; không tự giải debuff, hồi MP hoặc cấp thêm lượt.');break;
    case 'ally_support_followup': {
      const follow=content.abilities[p.followUpAbility],cast=actor.abilities.map(id=>content.abilities[id]).find(a=>a.effects.some(e=>e.type==='enter_mode'&&e.mode===p.modeId));
      const modeEffect=resolveRankedAbility(content,actor,cast).effects.find(e=>e.type==='enter_mode');
      summary='Đáp lại kỹ năng không gây sát thương của đồng đội khác bằng dây gai.';
      facts.push('Toàn địch: '+pct(follow.effects[0].multiplier)+' MAG · Thổ · '+p.perRound+' lần/vòng','Trong vườn: '+pct(follow.effects[0].multiplier+modeEffect.followUpBonus)+' MAG · '+p.modePerRound+' lần/vòng');
      rules.push('Kích hoạt sau khi đồng đội khác hoàn tất kỹ năng không có phần gây sát thương, trừ Phòng thủ.','Không tự kích hoạt; Liên kích, phản công, độc và hiệu ứng tự động không kích hoạt.','Vòng Chính/Vòng Phụ dùng chung giới hạn. Vào hoặc rời vườn không đặt lại số lần đã dùng.');break;
    }
    case 'living_team_flat_guard':summary='Còn sống là còn giữ tuyến, cộng DEF/RES nền cho cả đội.';facts.push('+'+Object.entries(p.modifiers).map(([key,n])=>n+' '+statName(key)).join(' · ')+' cho toàn đội khi Ardelia còn sống');rules.push('Cộng vào chỉ số căn bản trước phần trăm buff; Ardelia gục thì mất ngay.','Không cần đứng gần hay cùng hàng; áp cho mọi đồng đội còn sống.');break;
    case 'vengeful_revive':summary='Chết đi để trỗi dậy, mang theo mối thù chồng chất.';facts.push('Hồi sinh ngay khi gục · mỗi '+p.cooldownRounds+' vòng một lần','Hồi sinh đầy HP/MP, nhận Lượt Thêm và '+p.stacks+' tầng Ám Ảnh');rules.push('Chỉ kích hoạt khi Vilgard thực sự gục; đang trong cooldown '+p.cooldownRounds+' vòng thì không cứu.','Hồi sinh xóa toàn bộ trạng thái cũ, sau đó mới nhận Ám Ảnh.','Ám Ảnh cộng dồn tối đa 5 tầng; đòn trả thù diện rộng tiêu hết.');break;
    case 'shielded_ally_magic':summary='Khiên của đồng đội cộng hưởng thành MAG.';facts.push('+'+pct(p.ratio)+' MAG cho mỗi thành viên trong đội đang có Khiên · tối đa 4 người');rules.push('Khiên từ bất kỳ nguồn nào đều tính, gồm Khiên của chính Patricia.','Tính MAG động tại thời điểm dùng chiêu; không cần đứng trong đội hình đặc biệt.','Khiên hấp thụ hết hoặc hết hạn thì không còn tính.');break;
    case 'low_hp_immortality':summary='Thương tích càng nhiều đao càng mạnh; một lần mỗi trận có thể Bất Tử.';facts.push('Mất 1% HP tối đa: +'+number(p.ratio)+'% sát thương · tối đa +'+pct(p.ratio),'1 lần mỗi trận · HP 0–25%: Bất Tử đến hết vòng');rules.push('Sát thương xét tỷ lệ HP trước mỗi hit; cộng với buff khuếch đại hợp lệ.','Bất Tử giữ Karin ở ít nhất 1 HP trong phần còn lại của vòng; hết vòng hiệu lực biến mất.','Chỉ kích hoạt một lần mỗi trận; không kích hoạt nếu Karin đã có Bất Tử khác.');break;
    case 'low_hp_damage':summary='Thương tích biến thành sức công phá.';facts.push('Mất 1% HP tối đa: +'+number(p.ratio)+'% sát thương · tối đa +'+pct(p.ratio));rules.push('Xét tỷ lệ HP hiện tại trước mỗi hit; cộng với mức buff khuếch đại lớn nhất đang hợp lệ.','Chỉ áp dụng sát thương trực tiếp, không tăng chi phí HP.');break;
    case 'unbuffed_target_damage':summary='Trừng phạt mục tiêu không còn đặc ân.';facts.push('+'+pct(p.ratio)+' sát thương lên mục tiêu không có buff');rules.push('Xét từng mục tiêu và từng hit; debuff, khiên, dạng chiến đấu và tài nguyên không tính là buff.','Xóa buff trước khi tấn công để kích hoạt; không cộng thêm vì có nhiều debuff.');break;
    case 'target_buff_damage':summary='Trừng phạt những đặc ân mà đối thủ đang mang.';facts.push('+'+pct(p.ratio)+' sát thương/loại buff địch · tối đa +'+pct(p.cap));rules.push('Đếm từng loại buff đang hoạt động, không đếm số tầng hoặc số chỉ số trong một buff.','Khiên, dạng chiến đấu và hiệu ứng bàn đấu không tính là buff trạng thái. Xét lại mỗi hit; xóa buff sẽ giảm bonus ở đòn sau.');break;
    case 'ally_skill_counter':summary='Phản đòn khi kỹ năng địch làm hại đồng đội khác.';facts.push('Phản đòn: '+pct(exclusiveDamageEffect(actor,p.counterAbility,content.abilities[p.counterAbility].effects[0]).multiplier)+' ATK · Ám · 1 lần/vòng');rules.push('Chờ toàn bộ chiêu; cần đánh trúng HP hoặc khiên của ít nhất một đồng đội khác. Người đó gục vẫn kích hoạt.','Đánh thường, chỉ đánh bản thân, né, độc và phản ứng khác không kích hoạt.','Bản thân và kẻ tấn công phải còn sống. Vòng Chính/Vòng Phụ dùng chung giới hạn; không tạo chuỗi phản đòn.');break;
    case 'dot_potency_bonus':summary='Nọc độc tự gây bào mòn con mồi mạnh hơn.';facts.push('+'+pct(p.ratio)+' sát thương '+p.statusIds.map(id=>content.statuses[id].name).join(', '));rules.push('Chốt khi gắn độc; không tăng độc do đồng đội tạo.','Mỗi tầng cùng loại dùng lượng độc mỗi tầng mới nhất; dùng lại làm mới thời hạn.');break;
    case 'attack_status':{
      if(p.chanceScaling){
        const q=p.chanceScaling;
        const chance=statusApplicationChance(content,{...actor,statuses:actor.statuses??[]},q);
        summary=p.description;
        facts.push('Tỷ lệ Choáng hiện tại '+Number((chance*100).toFixed(1))+'%', 'Tối đa '+pct(q.cap)+' ở '+q.at+' '+statName(q.stat));
        rules.push('Choáng và debuff khác trên cùng đòn đánh được tính riêng. Hiệu ứng bị chặn không tạo tầng.');
        break;
      }
      const ratio=exclusivePassive(actor,'attack_status_upgrade')?.ratio??1;summary='Mỗi đòn trực tiếp trúng địch làm suy yếu sức tấn công của họ.';facts.push(...Object.entries(content.statuses[p.statusId].modifiers).map(([key,n])=>signed(n*ratio)+' '+statName(key)),p.duration*ratio+' lượt chính của mục tiêu');rules.push('Tính đánh thường và kỹ năng; trúng khiên vẫn kích hoạt. Né, hồi máu và sát thương định kỳ không kích hoạt.','Mỗi mục tiêu tính riêng; làm mới, không cộng tầng.');break;}
    case 'shield_survival_followup': {
      summary='Đồng đội khác bị đánh mà còn khiên sau toàn bộ chiêu sẽ gọi Liên kích diện rộng.';
      const follow=content.abilities[p.followUpAbility];
      facts.push(...follow.effects.map(effect=>'Liên kích: '+pct(effect.multiplier)+' '+scalingLabel(effect,STAT_LABELS)+' · '+ELEMENT_NAMES[effect.element]+' · toàn địch · 1 lần/vòng'));
      for(const effect of follow.effects) if(effect.onHitStatus){const mark=content.statuses[effect.onHitStatus.status];facts.push(...Object.entries(mark.modifiers??{}).map(([key,n])=>signed(n)+' '+statName(key)),effect.onHitStatus.duration+' lượt'+(mark.durationClock==='main_turn'?' chính':'')+' của mục tiêu');}
      rules.push('Khiên từ bất kỳ nguồn nào; chỉ xét người thực sự bị đánh trúng và vẫn còn khiên cuối chiêu.','Nếu chỉ bản thân bị đánh, không kích hoạt. Né, sát thương định kỳ và phản ứng khác không kích hoạt.','Đòn nhiều hit/diện rộng chỉ xét một lần; Vòng Chính và Vòng Phụ dùng chung hạn mức.');break;
    }
    case 'formula_scholar':summary='Kế thừa tri thức từ những đồng đội đã góp vào công thức.';facts.push('+'+p.amount+' MAG căn bản/đồng đội khác nhau · tối đa +'+(p.amount*p.maxSources));rules.push('Chỉ áp dụng cho Đại định lý; cộng một lần cho toàn bộ các hit, trước buff MAG%.','Dấu viết lại bởi bản thân không tính. Nhiều dấu của một người chỉ tính một nguồn.','Luận cứ đã ghi vẫn được tính khi người góp dấu đã gục.');break;
    case 'kill_mp_discount':summary='Hạ một đối thủ để tiết kiệm quân lực cho phần còn lại của trận.';facts.push('Giảm '+pct(p.ratio)+' MP tiêu hao sau lần tự hạ địch đầu tiên');rules.push('Không cộng dồn. Không hoàn MP cho chiêu vừa gây hạ gục.','Hiệu lực giữ qua các phòng trong một chuyến; trận mới độc lập sẽ đặt lại.','Chi phí làm tròn lên, tối thiểu 1 MP với chiêu có tốn MP.');break;
    case 'target_debuff_damage':summary='Biến hiệu ứng bất lợi trên mục tiêu thành sức mạnh của bản nhạc.';facts.push('+'+pct(p.ratio)+' sát thương mỗi loại debuff · tối đa +'+pct(p.cap));rules.push('Đếm số loại hiệu ứng khác nhau; nhiều tầng hoặc nhiều chỉ số trong cùng một hiệu ứng vẫn chỉ tính một loại.','Đếm lại ở từng hit, bất kể người gây debuff. Áp dụng cho đánh thường và đòn đánh trực tiếp.','Cộng với các buff tăng sát thương cùng nhóm; giới hạn chỉ áp dụng cho nội tại này.');break;
    case 'detonation_base_growth':summary='Kích nổ Prisma để nuôi dưỡng tia sáng.';facts.push('+'+p.increment+' MAG căn bản mỗi chiêu kích nổ · tối đa +'+p.cap);rules.push('Dùng chung tiến độ cho các chiêu kích nổ; cộng trước buff MAG% và áp dụng ngay cho chiêu đang dùng.','Cần tiêu ít nhất một Prisma; diện rộng hoặc nhiều tầng vẫn chỉ tăng một lần mỗi chiêu.','Chỉ tăng sức mạnh chiêu kích nổ. Giữ qua các đợt trong một chương và các giai đoạn của trùm; đặt lại khi bắt đầu trận/chương mới.');break;
    case 'later_target_base_stat':summary='Khai thác đối thủ đứng sau mình trong thứ tự lượt.';facts.push('+'+number(p.amount)+' '+statName(p.stat)+' căn bản cho kỹ năng đủ điều kiện');rules.push('Cần ít nhất một mục tiêu đứng sau trong thứ tự Vòng Chính; Vòng Phụ dùng lại bảng này.','Chốt lúc thi triển; cộng trước buff %. Chỉ cộng một lần cho cả chiêu, không nhân theo số địch hoặc số hit.','Không áp dụng cho đánh thường, phản công và liên kích.');break;
    case 'speed_lock_ally':summary='Bám theo người dẫn đường nhanh nhất của đội.';facts.push('Đầu trận: khóa đồng đội có SPD cao nhất còn sống','Khi người đó còn sống: SPD của Angelica = SPD người đó − 1','Nếu người đó gục: SPD của Angelica trở về 1');rules.push('Chỉ chọn một lần ở đầu trận; không đổi sang người khác khi người được khóa gục.','Tính theo SPD căn bản của người được khóa; không theo buff/debuff SPD tạm thời.');break;
    case 'water_ally_mp':
      summary='Tiếp nước cho cả đội theo số thành viên hệ Thủy.';
      facts.push('Cuối vòng: hồi '+pct(p.ratio)+' MP tối đa toàn đội mỗi thành viên hệ Thủy còn sống',
        p.countsSelf?'Tính cả Melpiphia.':'Tính các đồng đội hệ Thủy khác Melpiphia.');
      if(p.waterBaseMagic)facts.push('Thành viên hệ Thủy +'+p.waterBaseMagic+' MAG căn bản khi Melpiphia còn sống.');
      rules.push('Hồi theo MP tối đa hiện tại, làm tròn lên đến giới hạn MP của mỗi người.');
      break;
    case 'round_category_mp':summary='Đủ '+p.requiredCategories+'/3 nhóm kỹ năng trong vòng để cuối vòng hồi MP cho cả đội.';facts.push('Cuối vòng: nếu đội đã dùng đủ '+p.requiredCategories+'/3 nhóm → hồi '+pct(p.ratio)+' MP tối đa toàn đội','Nhóm 1 — Tạo Khiên hoặc hồi HP','Nhóm 2 — Tấn công một mục tiêu','Nhóm 3 — Tấn công nhiều mục tiêu');rules.push('Mỗi nhóm chỉ cần xuất hiện một lần trong vòng; kỹ năng thất bại không tính.','Belochkin phải còn sống khi kết toán cuối vòng.');break;
    case 'boss_hunter_mode': {summary='Chỉ lao vào thế quyết đấu khi có trùm hoặc siêu trùm.';for(const mode of Object.values(actor.combatModes??{})){for(const [key,n]of Object.entries(mode.baseStatBonuses??{}))facts.push('+'+number(n)+' '+statName(key)+' căn bản khi '+mode.name);for(const [key,n]of Object.entries(modeModifiersForPreview(content,actor,mode)))facts.push(signed(n)+' '+statName(key)+' khi '+mode.name);for(const id of mode.boundStatuses??[])facts.push(content.statuses[id].name+' · luôn hiệu lực cùng dạng');}rules.push('Tự vào dạng khi có ít nhất một trùm hoặc siêu trùm còn sống.','Rời dạng ngay khi toàn bộ trùm hoặc siêu trùm gục; hiệu ứng gắn dạng không thể bị xóa bằng hiệu ứng xóa buff.');break;}
    case 'valmont_hit_counter': {
      const status=content.statuses[p.statusId];
      const linked=resolveLinkedPassiveAbility(content,actor,p.rankAbilityId);
      const counter=exclusiveDamageEffect(actor,linked.id,linked.effects[0]);
      summary='Tích sức khi chịu đòn và trả đòn trong Trấn Giữ Biệt Thự.';
      facts.push('Mỗi tầng: +'+pct(status.modifiers.attack)+' ATK, +'+pct(status.modifiers.criticalChanceBonus)+' tỷ lệ Bạo Kích',
        'Tối đa '+status.maxStacks+' tầng · '+status.defaultDuration+' vòng',
        'Trong dạng: Phản Công '+pct(counter.primaryMultiplier)+' ATK vào kẻ tấn công và '+pct(counter.multiplier)+' ATK vào hai ô kề · '+p.perRound+' lần/vòng');
      rules.push('Mỗi hành động địch gây sát thương vào HP hoặc khiên cho một tầng và làm mới thời hạn.');
      break;
    }
    case 'valmont_defensive_support': {
      const status=content.statuses[p.statusId];
      const [counter,shield]=content.abilities[p.counterAbility].effects;
      summary='Củng cố phòng thủ cả đội khi địch hành động.';
      facts.push('Mỗi tầng: +'+p.flatGuard+' DEF và RES căn bản cho cả đội trong '+status.defaultDuration+' lượt chính',
        'Đủ '+status.maxStacks+' tầng: đầu vòng hồi HP cả đội bằng '+pct(p.healRatio)+' ATK',
        'Trong dạng: Phản Công '+pct(counter.multiplier)+' ATK và tạo Khiên cả đội bằng '+pct(shield.multiplier)+' ATK · '+p.perRound+' lần/vòng');
      rules.push('Tầng mới làm mới thời hạn. Phản công khi Bryan hoặc đồng đội Valmont trúng đòn.');
      break;
    }
    case 'valmont_counter_support': {
      const status=content.statuses[p.statusId];
      const base=rankedCounterBaseAttack(content,actor);
      summary='Tiếp sức cả đội khi địch dùng kỹ năng và khi đồng đội phản công.';
      facts.push('Địch thi triển kỹ năng: cả đội +'+pct(status.modifiers.attack)+' ATK trong '+status.defaultDuration+' vòng',
        'Trong dạng: cả đội +'+number(base)+' ATK căn bản, tối đa +'+number(base*(1+p.maxStacks)));
      rules.push('Mỗi Phản Công của đồng đội khác tăng một tầng và làm mới thời hạn dạng.');
      break;
    }
    case 'combat_mode': {summary=p.description;for(const mode of Object.values(actor.combatModes??{})){for(const [key,n]of Object.entries(mode.baseStatBonuses)) facts.push('+'+number(n)+' '+statName(key)+' căn bản khi '+mode.name+' hiện diện');for(const [key,n]of Object.entries(modeModifiersForPreview(content,actor,mode)))facts.push(signed(n)+' '+statName(key)+' khi chuyển dạng');for(const id of mode.boundStatuses??[])facts.push(content.statuses[id].name+' · luôn hiệu lực cùng dạng');if(mode.penetration)facts.push('Trong dạng: xuyên '+pct(mode.penetration.ratio)+' '+(mode.penetration.damageType==='magical'?'RES':'DEF'));if(mode.lifetime==='permanent')facts.push('Duy trì đến hết trận');if(mode.bypassEvasion)facts.push('Hội Tâm · bỏ qua né tránh khi dạng còn hiệu lực');if(mode.mpCostReduction)facts.push('Giảm '+pct(mode.mpCostReduction)+' MP chiêu công kích');if(mode.exitMpRatio>0) facts.push(mode.name+' rời sân: hồi '+pct(mode.exitMpRatio)+' MP tối đa');if(mode.durationRounds) facts.push(mode.name+': '+mode.durationRounds+' vòng, tính cả vòng gọi');if(mode.entryEffects) facts.push('Lên giáp: khiên '+pct(mode.entryEffects[0].multiplier)+' HP tối đa');if((mode.lifetime??'resource')==='resource') rules.push('Hết tầng: kiểm tra đầu mọi lượt của người triệu hồi và cuối vòng sau Vòng Phụ.','Khi rời sân, hồi MP đúng một lần; không mất lượt hiện tại.');else rules.push(mode.description);}break;}
    case 'damage_reduction':summary=p.requiresStatus?`Bền bỉ khi đang có ${content.statuses[p.requiresStatus].name}.`:'Bền bỉ trước mọi đòn đánh.';facts.push(`Giảm ${pct(p.amount)} sát thương nhận${p.requiresStatus?` · cần ${content.statuses[p.requiresStatus].name}`:''}`);if(p.suppressArenaCounters)facts.push('Đấu Trường: chặn Phản Công từ đối thủ vào hành động của bản thân.');break;
    case 'shield_break_heal':summary='Khi khiên do mình tạo bị phá, hồi HP cho người mang khiên.';facts.push(`Hồi ${pct(p.multiplier*(1+(exclusivePassive(actor,'shield_break_heal_bonus')?.ratio??0)))} MAG`);rules.push('Cả người tạo và người mang khiên phải còn sống.');break;
    case 'dodge_counter':{
      if(p.evasion){const counter=exclusiveDamageEffect(actor,p.counterAbility,content.abilities[p.counterAbility].effects.find(e=>e.type==='damage'));summary='Né vật lý lẫn phép; phản công tạo Sơ hở Quang.';facts.push('Né hiện tại: '+pct(nativeEvasion(actor,'physical'))+' · '+number(evasionBaseSpeed(actor))+' SPD căn bản',pct(p.evasion.baseChance)+' + '+pct(p.evasion.perBaseSpeed)+'/SPD căn bản · tối đa '+pct(p.evasion.cap),'Phản công: '+pct(counter.multiplier)+' ATK · Quang · +2 Sơ hở Quang · 1 lần/vòng');rules.push('SPD căn bản tính trang bị, Trấn Phái và phần cộng căn bản; không tính buff/debuff SPD theo %.','Né được đòn thường, kỹ năng đơn mục tiêu và từng hit diện rộng, kể cả phép; không né Độc hoặc đòn không thể né.','Không phản công từ một phản ứng khác.','Sơ hở được gắn sau sát thương phản công, có thể bị Hộ ấn chặn.');break;}

      rules.push('Phản công có Hội Tâm: bỏ qua né tránh.');
      name=p.name??'Phản kiếm';summary='Né thành công đòn vật lí sẽ phản công và tích Sơ hở.';facts.push(`Phản công: 85% ATK · +1 ${resourceName(actor,p.resource)} · 1 lần/vòng`);
      const slow=content.abilities[p.counterAbility]?.effects.find(effect=>effect.type==='status');
      if(slow){facts.push(`${signed(content.statuses[slow.status].modifiers.speed)} SPD mục tiêu trúng phản công`);rules.push('Đến hết lượt Vòng Chính kế tiếp của mục tiêu; cộng với hiệu ứng làm chậm khác.');}
      break;
    }
    case 'buffed_ally_mp':summary='Đồng đội khác mang buff của Iris gây sát thương sẽ tiếp MP cho cô.';facts.push(`Hồi ${p.amount} MP · khai thác điểm yếu: +${p.weaknessBonus} MP · 1 lần/vòng`);rules.push('Chỉ tính buff do chính Iris cấp. Tính sát thương vào khiên, phản công và liên kích; không tính sát thương 0.','Một đòn diện rộng xét toàn bộ mục tiêu; Vòng Phụ dùng chung hạn mức.');break;
    case 'magic_followup_mp':{
      summary='Liên kích theo phép đơn mục tiêu của đồng đội khác để tích Lôi ấn và tiếp MP cho đội.';
      const effect=content.abilities[p.followUpAbility].effects[0];
      facts.push(`Liên kích: ${pct(effect.multiplier)} MAG · ${elementLabel(effect,ELEMENT_NAMES)} · 1 lần/vòng`,`Đầu lượt đủ ${p.threshold} ${resourceName(actor,p.resource)}: tiêu hết → hồi ${pct(p.mpRestoreRatio)} MP toàn đội`);
      rules.push('Đòn diện rộng, đòn của bản thân và liên kích khác không kích hoạt.','Mục tiêu phải còn sống sau đòn mở đầu; sát thương vào khiên vẫn được tính.');break;
    }
    case 'shielded_damage_bonus':summary='Đang có khiên sẽ tăng sức mạnh kiếm thuật.';facts.push('+'+pct(p.ratio)+' sát thương khi còn khiên');rules.push('Nhận khiên từ bất kỳ nguồn nào đều được tính. Xét lại trước từng hit; khiên mất thì hiệu quả mất.','Cộng với các buff tăng sát thương cùng nhóm.');break;
    case 'debuff_received_heal':summary='Xoa dịu đồng đội thực sự chịu hiệu ứng bất lợi từ kẻ địch.';facts.push('Hồi '+pct(p.multiplier)+' MAG HP/người · 1 lần/người/vòng');rules.push('Gồm bản thân; người cấp nội tại và người nhận phải còn sống.','Hộ Ấn đã chặn, debuff tự gây hoặc chỉ bị sát thương đều không kích hoạt.','Làm mới debuff từ địch vẫn được tính; Vòng Chính và Vòng Phụ dùng chung hạn mức. Đầy HP không tiêu hạn mức.');break;
    case 'target_study': {
      const marks=content.statuses[p.markStatus],buff=content.statuses[p.buffStatus];
      summary='Tạo Luận Chứng để tăng MAG và xuyên RES của mục tiêu.';
      facts.push('Mỗi tầng tạo được: +'+pct(buff.modifiers.magic)+' MAG trong '+buff.defaultDuration+' lượt chính · tối đa '+pct(buff.modifiers.magic*buff.maxStacks),
        'Kỹ năng phép: xuyên '+pct(p.penetrationPerStack)+' RES mỗi tầng trên mục tiêu · tối đa '+pct(p.penetrationPerStack*marks.maxStacks));
      rules.push('Tạo thêm tầng làm mới thời hạn tăng MAG.');
      break;
    }
    case 'stat_boost': {
      summary='Nhận sức mạnh thường trực từ nội tại.';
      facts.push(...Object.entries(p.modifiers).map(([key,n])=>signed(n)+' '+statName(key)));
      if(p.alternatingModes){
        summary='Đổi dạng đầu mỗi vòng, bắt đầu ở Hội Tụ.';
        facts.push('Hội Tụ · +'+pct(p.primaryBonus)+' sát thương kỹ năng lên mục tiêu chính',
          'Tán Xạ · đánh thêm mọi địch khác với '+pct(p.scatterRatio)+' hệ số gốc');
      }
      if(p.allySkillFollowUp){
        const rule=p.allySkillFollowUp,follow=content.abilities[rule.abilityId],damage=follow.effects.find(effect=>effect.type==='damage');
        summary='Ngoài Combat Mode, hưởng ứng kỹ năng hoặc Liên kích của đồng đội khác.';
        facts.push(follow.name+' · '+pct(damage.multiplier)+' '+scalingLabel(damage,STAT_LABELS)+' lên toàn địch',
          '+'+follow.effects.find(effect=>effect.resource===rule.resource).amount+' '+resourceName(actor,rule.resource)+' · tối đa '+rule.perRound+' Liên kích/vòng');
      }
      break;
    }
    case 'speed_damage':summary='Tốc độ tăng sức mạnh cho từng nhát đánh vật lí.';facts.push(`Mỗi hit: +${pct(p.ratio)} SPD vào sát thương gốc`);rules.push('Cộng trước DEF và điểm yếu; tính SPD gồm trang bị và buff.');break;
    case 'resource_stat_boost':summary=`Mỗi ${resourceName(actor,p.resource)} tăng sức tấn công.`;facts.push(`Mỗi điểm: +${pct(p.ratio)} ${statName(p.stat)} · tối đa ${pct(p.ratio*actor.resources[p.resource].max)}`);break;
    case 'shield_break_attack_buff':summary='Tự đánh vỡ khiên địch sẽ cường hóa đòn tấn công kế tiếp.';facts.push(`Đòn kế: sát thương ×${number(content.statuses[p.statusId].modifiers.attackMultiplier)}`);rules.push('Hiệu lực bắt đầu sau toàn bộ đòn phá khiên. Phòng thủ hoặc hỗ trợ giữ lại buff.');break;
    case 'shield_break_status':summary='Khi khiên vỡ, bản thân chịu hiệu ứng bất lợi.';facts.push(...p.statuses.map(s=>`${content.statuses[s.id].name}${s.duration?' · '+s.duration+' lượt':''}`));break;
    case 'field_growth':summary='Mây càng tồn tại, ATK càng tăng; mây tan sẽ mất toàn bộ hiệu quả.';facts.push(`Mỗi đầu lượt có mây: +${pct(p.ratio)} ${statName(p.stat)} · tối đa ${pct(p.ratio*p.maxStacks)}`);rules.push('Tăng ATK trước khi mây gây sát thương. Đòn mây không hưởng hoặc tiêu buff đòn kế tiếp.');break;
    case 'team_flat_self':summary=`Nhận thêm chỉ số từ mỗi đồng đội ${p.tag==='valmont'?'Valmont':p.tag}${p.excludeSelf?' khác':''}.`;facts.push(...Object.entries(p.modifiers).map(([key,n])=>`+${n} ${statName(key)} nền/người`));rules.push('Chốt theo đội hình lúc xuất chiến; đồng đội gục không làm mất hiệu quả.');break;
    case 'team_flat_aura':summary=`Mỗi thành viên ${p.tag==='valmont'?'Valmont':p.tag} trong đội giúp tăng chỉ số cho mọi người cùng gia tộc.`;facts.push(...Object.entries(p.modifiers).map(([key,n])=>`+${n} ${statName(key)} nền/người${p.countSelf?' · tính cả bản thân':''}`));rules.push('Chốt theo đội hình lúc xuất chiến; đồng đội gục không làm mất hiệu quả.');break;
    case 'end_turn_mp_regen':summary='Cuối lượt của bản thân, tiếp MP cho toàn đội.';facts.push(`Hồi ${pct(p.ratio)} MP tối đa · ${p.tag==='valmont'?'Valmont':p.tag}: ${pct(p.ratio*p.tagMultiplier)}`);rules.push('Tính cả bản thân; bị choáng vẫn kích hoạt nếu còn sống.');break;
    case 'extra_mp_damage':summary='Kỹ năng công kích dùng thêm MP để tăng sát thương.';facts.push(`Tiêu thêm tối đa ${pct(p.extraCostRatio)} MP gốc → tối đa +${pct(p.maxDamageBonus)} sát thương`);rules.push('Tính một lần cho cả chiêu, sau chi phí gốc. Thiếu MP thì giảm bonus theo phần thực tiêu.','Không áp dụng đánh thường hoặc kỹ năng không gây sát thương.');break;
    case 'marked_ally_magic':summary=`Đồng đội khác đánh địch có ${content.statuses[p.statusId].name} được tăng MAG cho hit đó.`;facts.push(`+${pct(p.ratio)} MAG`);rules.push('Tính riêng từng mục tiêu; phần vật lí không hưởng MAG.');break;
    case 'hp_difference_damage':summary='Chênh lệch tỷ lệ HP giữa bản thân và mục tiêu làm tăng sát thương.';facts.push(`Tăng sát thương bằng chênh lệch HP% tuyệt đối · tối đa +${pct(p.cap)}`);rules.push('Tính lại trước mỗi hit.');break;
    case 'ally_heal_mp':summary='Thực nhận HP từ đồng đội khác sẽ hồi thêm MP.';facts.push(`Hồi ${pct(p.ratio)} MP tối đa · 1 lần/vòng`);rules.push('Hồi phục theo lượt của đồng đội được tính; tự hồi và hồi 0 HP không tính.');break;
    case 'stat_conversion':summary=p.description;facts.push(`+${pct(p.ratio)} ${statName(p.fromStat)} căn bản vào ${statName(p.toStat)} nền`);if(p.cap!==undefined){facts.push('Tối đa +'+p.cap+' '+statName(p.toStat)+' tại '+number(p.cap/p.ratio)+' '+statName(p.fromStat));rules.push(p.fromStat==='maxHp'?'Tính HP tối đa khi xuất chiến, gồm trang bị. Cộng trước buff ATK%.':'Tính trang bị, điểm phân bổ và thay đổi chỉ số căn bản; buff % không tăng hiệu quả.');}else rules.push('Tính cả trang bị, trước buff ATK%; không phụ thuộc HP hiện tại.');break;
    case 'end_round_team_mp':
      if(p.healGuard){
        summary=p.description;
        facts.push('Cả hồi trực tiếp và hồi theo lượt đều cấp bảo hộ khi mục tiêu đã đầy HP.');
        break;
      }
      summary='Cuối vòng, tiếp MP cho toàn đội mà không cần tích tầng.';facts.push('Hồi '+pct(p.ratio)+' MP tối đa/người');rules.push('Sau toàn bộ Vòng Phụ, đúng một lần mỗi vòng; gồm bản thân và chỉ nhận khi còn sống.','Người cấp nội tại phải còn sống. Làm tròn lên, không vượt MP tối đa.');break;
    case 'shield_break_mp':summary='Khiên hoa hồng vỡ sẽ tiếp MP cho người mang khiên.';facts.push('Hồi '+pct(p.multiplier)+' '+scalingLabel(p,STAT_LABELS)+' → '+Math.ceil(scalingValue(p,key=>battleStat(content,{...actor,statuses:actor.statuses??[]},key))*p.multiplier)+' MP/người · 1 lần/người/vòng');rules.push('Lấy DEF và RES hiện tại của người tạo khiên. Làm tròn lên, không vượt MP tối đa.','Cả người tạo và người nhận phải còn sống. Chỉ khi bị đánh vỡ; thay khiên không kích hoạt.',exclusivePassive(actor,'shield_break_restore_hp')?'Vòng Chính và Vòng Phụ dùng chung hạn mức. Chỉ người đầy cả HP và MP không tiêu hạn mức.':'Vòng Chính và Vòng Phụ dùng chung hạn mức. Người đang đầy MP không tiêu hạn mức.');break;
    case 'end_round_lowest_mp':summary='Cuối vòng, tiếp MP cho đồng minh có tỷ lệ MP thấp nhất.';facts.push(`Hồi ${pct(p.ratio)} MP tối đa · tính cả bản thân`);rules.push('Chỉ kích hoạt sau toàn bộ Vòng Phụ. Hòa tỷ lệ MP thì chọn theo thứ tự đội hình.');break;
    case 'enemy_support_counter':{const counter=content.abilities[p.counterAbility],hit=exclusiveDamageEffect(actor,counter.id,counter.effects.find(e=>e.type==='damage'));summary='Địch dùng kỹ năng không gây sát thương sẽ bị đáp trả ngay.';facts.push('Giải toàn bộ hiệu ứng bất lợi của bản thân, rồi phản đòn '+pct(hit.multiplier)+' ATK · '+(ELEMENT_NAMES[hit.element]??hit.element));facts.push(p.cooldownRounds===1?'1 lần mỗi vòng':'1 lần mỗi '+p.cooldownRounds+' vòng');rules.push('Bỏ qua Phòng thủ và kỹ năng tự động của địch; chỉ tính kỹ năng chủ động không có hiệu ứng sát thương.','Giải debuff trước, phản đòn sau. Đánh thường, Độc và phản ứng khác không kích hoạt.','Vòng Chính và Vòng Phụ dùng chung hạn mức.');break;}
    case 'enemy_shield_mode':{const mode=actor.combatModes[p.modeId];summary='Kẻ địch dùng kỹ năng tạo khiên sẽ đánh thức kiếm cổ trong '+modeDuration(mode)+'.';facts.push(mode.name+': +'+pct(mode.statModifiers?.attack??0)+' ATK · Phá Thành','Mỗi vòng 1 lần · '+modeDuration(mode));rules.push('Chỉ cần kỹ năng chủ động của địch có hiệu ứng tạo khiên, kể cả khi khiên bị từ chối hoặc không mạnh hơn khiên cũ. Phòng thủ, kỹ năng tự động và khiên phe mình không tính.','Đang ở dạng khác thì không kích; Vòng Chính và Vòng Phụ dùng chung hạn mức.','Rời dạng thì mất ATK và Phá Thành; Phá Thành chỉ tăng sát thương lên mục tiêu còn khiên.');break;}
    case 'cover_guard':summary='Chắn đòn thay đồng đội vững hơn.';facts.push('Giảm thêm '+pct(p.ratio)+' sát thương khi thực sự nhận đòn thay người khác');rules.push('Chỉ áp dụng khi Che chắn đổi mục tiêu sang bản thân; đòn đánh trực tiếp vào mình không hưởng.','Cộng với giảm đòn che chắn từ Trấn Phái nhưng tổng giảm không vượt 70%.','Không giảm sát thương định kỳ và không đổi lượng khiên hấp thụ.');break;
    case 'element_weakness_skill':summary='Kỹ năng khai thác mạnh điểm yếu '+ELEMENT_NAMES[p.element]+'.';facts.push('Điểm yếu '+ELEMENT_NAMES[p.element]+': sát thương ×'+number(p.weaknessMultiplier),'Thêm '+pct(p.damageBonus)+' sát thương lên mục tiêu phù hợp');if(p.penetration)facts.push('Xuyên '+pct(p.penetration)+(p.penetrationDamageType==='magical'?' RES':' DEF')+' lên mục tiêu phù hợp');rules.push('Tính riêng từng mục tiêu; Sơ Hở cùng hệ cũng được tính.','Chỉ kỹ năng chủ động; không áp dụng đánh thường, phản công hoặc Liên kích.','Không cộng dồn nhiều nguồn Khai Phá Điểm Yếu; không tạo buff duy trì.');break;
    case 'team_critical_support':summary='Tiếp sức cho cả đội bằng Bạo Kích.';facts.push('Cả đội +'+pct(p.damageBonus)+' sát thương Bạo Kích','Khi đồng đội khác gây sát thương Bạo Kích, họ và Robina hồi '+pct(p.mpRatio)+' MP tối đa · '+p.perRound+' lần mỗi vòng');rules.push('Mỗi hành động kích hoạt tối đa một lần.');break;
    case 'element_skill_observation':summary='Đồng đội khác gây sát thương Quang/Ám bằng kỹ năng: Liên kích vào một địch ngẫu nhiên và hai ô kề.';facts.push('Hồi '+pct(p.teamMpRatio)+' MP toàn đội · tối đa '+p.perRound+' lần/vòng','Liên kích: '+p.primaryExposureStacks+'/'+p.exposureStacks+' Sơ Hở theo hệ kích hoạt');rules.push('Không kích từ đánh thường, Phòng thủ hoặc Liên kích.');break;
    case 'element_skill_echo':summary='Đồng đội '+ELEMENT_NAMES[p.element]+' khác hành động sẽ kéo theo Liên kích diện rộng.';facts.push(content.abilities[p.followUpAbility].name+' · tối đa '+p.perRound+' lần/vòng','Kỹ năng không gây sát thương hoặc gây sát thương '+(p.damageType==='magical'?'phép':'vật lí')+' '+ELEMENT_NAMES[p.element]);rules.push('Liên kích dùng Rank kỹ năng hiện tại; không tiêu MP và không thay đổi hồi chiêu.','Không tự kích; không kích từ đánh thường, Phòng thủ, phản công hoặc Liên kích. Vòng Phụ dùng chung hạn mức.');break;
    case 'element_ally_followup':summary='Đồng đội cùng hệ tấn công sẽ kéo theo một Liên kích.';facts.push('Đồng đội '+ELEMENT_NAMES[p.element]+' khác dùng kỹ năng gây sát thương '+ELEMENT_NAMES[p.element]+' · 1 lần/vòng');rules.push('Ưu tiên mục tiêu chính còn sống đã nhận sát thương; nếu không còn, chọn một mục tiêu khác vừa nhận đòn.','Không kích từ đánh thường, Độc, phản công, Liên kích hoặc đòn tự động. Vòng Phụ dùng chung hạn mức.','Liên kích tiêu Sơ Hở theo luật chung.');break;
    case 'element_ally_weakness_mp':{const upgrade=exclusivePassive(actor,'weakness_team_mp');summary='Hoàn phí cho đồng đội đánh đúng điểm yếu.';facts.push('Đồng đội '+ELEMENT_NAMES[p.element]+' khác dùng kỹ năng '+ELEMENT_NAMES[p.element]+' trúng điểm yếu: '+(upgrade?'hồi '+pct(upgrade.ratio)+' MP tối đa cho cả đội':'hồi '+p.amount+' MP cho người đó')+' · 1 lần/vòng');rules.push('Tính cả sát thương vào khiên và đòn kết liễu. Nhiều hit/diện rộng chỉ kích một lần.','Không kích từ đánh thường, Độc, phản công, Liên kích hoặc đòn tự động; MP đầy không tiêu hạn mức. Vòng Phụ dùng chung hạn mức.');break;}
    case 'exposure_attunement':summary='Đổi hệ theo Sơ Hở trên từng địch, tích Khúc Ca để tiếp sức cả đội.';facts.push('Nhận 2 Khúc Ca sau kỹ năng tấn công vào địch có Sơ Hở · tối đa 10 tầng');rules.push('Mỗi mục tiêu đổi hệ riêng theo Sơ Hở có lúc bắt đầu chiêu. Nhận 2 tầng một lần sau chiêu, không tính đánh thường hay Liên kích.');break;
    case 'team_mp_discount':summary='Tiết kiệm ma lực cho những chuyến đi dài.';facts.push('Giảm '+pct(p.ratio)+' MP tiêu hao toàn đội · gồm bản thân','Trong Thương Lộ Rộng Mở: giảm '+pct(p.ratio*2)+' MP tiêu hao');rules.push('Hào quang không thể xóa; ngừng khi Enciodes gục. Giảm chi phí trước khi làm tròn và trước Nhiễu Ma Lực.');break;
    case 'team_damage_guard':
      facts.push('Toàn đội giảm '+pct(p.ratio)+' sát thương nhận vào khi '+actor.name+' còn sống.','Mở trận: Liên kích '+content.abilities[p.entryAbility].name+'.');
      break;
    case 'ally_damage_clock':
      facts.push('Đồng đội khác gây sát thương: +3 giờ, tối đa một lần mỗi vòng.','Đủ 12 giờ, dùng kỹ năng đầu để biến hình. Đồng hồ dừng khi là Cinderella.');
      break;
    case 'guild_leadership':
      summary=p.description;
      facts.push('Tính cả Gilbert và thợ săn kiêm nhiệm khi xuất chiến.');
      rules.push('Hồi MP theo giới hạn hiện tại của từng thành viên khi Gilbert còn sống.');
      break;
    case 'critical_breaker':
      if(p.bonusMode){
        summary=p.description;
        facts.push('Xuyên DEF cả khi chưa vào '+actor.combatModes[p.bonusMode].name+'.');
        break;
      }
      facts.push(p.criticalScaling==='attack'?'Bạo Kích theo ATK.':'+'+pct(p.damageBonus)+' sát thương Bạo Kích.','Đòn vật lí Bạo Kích xuyên '+pct(p.penetration)+' DEF.');
      break;
    case 'round_attack_growth':
      facts.push('Đầu vòng: +'+pct(p.ratio)+' ATK đến hết trận.','Tối đa +'+pct(p.cap)+' ATK.');
      break;
    case 'element_weakness_critical':
      facts.push('Luôn Bạo Kích khi đánh trúng điểm yếu '+ELEMENT_NAMES[p.element]+'.');
      break;
    case 'team_stat_aura':summary='Giữ vững phòng tuyến khi người bảo hộ còn trụ vững.';facts.push('Toàn đội +'+pct(p.modifiers.defense)+' DEF và +'+pct(p.modifiers.resistance)+' RES');rules.push('Gồm bản thân; mất ngay khi người phát hào quang gục. Không phải buff có thể xóa.');break;
    case 'self_buff_offense':summary='Càng được tiếp sức, đòn kiếm càng sắc bén.';facts.push('+'+p.baseStatBonuses.attack+' ATK căn bản','Mỗi loại buff: +'+pct(p.damagePerBuff)+' sát thương, xuyên '+pct(p.penetrationPerBuff)+' DEF · tối đa '+pct(p.cap));rules.push('Đếm loại buff còn hiệu lực, không đếm số tầng. Khiên và combatMode không tự tính là buff.');break;
    case 'moonlight_activation_resource':summary='Thu lộc khi Hạt Giống Bội Thu thức giấc.';facts.push('Hạt Giống Bội Thu kích hoạt: nhận đủ '+p.amount+' '+actor.resources[p.resource].name,'Chúc Phúc hoạt động: sát thương bản thân mang thêm Nguyệt');rules.push('Tầng chưa dùng giữ đến khi tiêu hoặc kết thúc trận; mỗi lần kích hoạt mới đưa về mức tối đa.');break;
    case 'debuff_witness_resource':summary='Ghi dấu từng lần đẩy lùi đêm tối.';facts.push('Gắn hoặc kéo dài debuff trên địch: +1 '+actor.resources[p.resource].name+' · tối đa 3','Bài Ca Vô Danh hoạt động: sát thương bản thân mang thêm Nguyệt');rules.push('Mỗi hành động tính một lần, kể cả Liên kích; hiệu ứng bị Hộ Ấn chặn không tính.');break;
    case 'debuff_witness_support':summary='Một ngọn đèn tiếp sức cho cả đội.';facts.push('Gắn hoặc kéo dài debuff trên địch: hồi 3% MP toàn đội · tối đa 3 lần/vòng','Đồng đội Quang/Ám: +4 ATK căn bản/tầng · tối đa 3 tầng · 3 lượt chính','Bài Ca Vô Danh hoạt động: sát thương bản thân mang thêm Nguyệt');rules.push('Mỗi hành động tính một lần. Nhận tầng mới làm mới thời hạn; đủ tầng vẫn hồi MP. Hộ Ấn chặn không tính.');break;
    case 'moonlight_full_sinner':summary=p.description;facts.push('Cấp quyền Nguyệt Nhật Hỗn Mang','Chúc Phúc hoạt động: sát thương bản thân mang thêm Nguyệt','Trăng Tròn: +'+p.fullMoonBaseMagic+' MAG căn bản · MP kỹ năng ×'+p.fullMoonMpMultiplier);break;
    case 'moonlight_cycle_sage':summary=p.description;facts.push('Cấp quyền Nguyệt Nhật Hỗn Mang','Chúc Phúc: +'+pct(p.blessingMagicBonus)+' MAG; hưởng khuếch đại pha trăng','Chúc Phúc hoạt động: sát thương Nicole mang thêm Nguyệt');rules.push('Nicole phải còn sống để tăng MAG và mở tự khuếch đại.');break;
    case 'moonlight_hymn':summary='Một lời hát tìm về tự do.';facts.push('Cấp quyền gọi mọi Nguyệt Quang Chúc Phúc đã ra mắt','Sát thương Nguyệt của phe mình: +'+pct(p.moonDamageBonus)+' trước khuếch đại');rules.push('Gồm bản thân và Chúc Phúc. Luna phải còn sống; không tự tạo nguyên tố.');break;
    case 'moonlight_potency':summary='Dâng lời nguyện lên Thần Mặt Trăng.';facts.push('Hạt Giống Bội Thu: +'+pct(p.ratio)+' sát thương trước khuếch đại','Trong Đại Lễ Đón Trăng: tăng thành '+pct(p.modeRatio),'Chúc Phúc hoạt động: sát thương bản thân mang thêm Nguyệt');break;
    case 'moonlight_activation_mode':summary='Chúc Phúc đánh thức sức mạnh Lôi Nguyệt.';facts.push('Lôi Sấm Thịnh Nộ kích hoạt: vào hoặc làm mới dạng trong '+modeDuration(actor.combatModes[p.modeId]),'Trong dạng: +12 ATK căn bản · sát thương thêm Nguyệt','ATK Chúc Phúc +'+pct(p.blessingAttackBonus));if(actor.combatModes[p.modeId].lifetime==='rounds')rules.push('Tính cả vòng kích hoạt.');break;
    case 'moonlight_team_mp':summary='Làm đầy năng lượng dưới ánh trăng.';facts.push('Lôi Sấm Thịnh Nộ tồn tại: cuối vòng hồi '+pct(p.ratio)+' MP tối đa cho đồng đội Thủy/Lôi');rules.push('Gồm bản thân. Aisha phải còn sống; tính cả vòng cuối của Chúc Phúc.');break;
    case 'moonlight_guardian':summary='Ghép Thủy và Lôi để gọi Chúc Phúc, tiếp nối bằng Liên kích.';facts.push('Lôi Sấm Thịnh Nộ: 3 vòng · đầu và cuối vòng đánh toàn bộ địch','Chúc Phúc hoạt động: sát thương Noelle mang thêm Nguyệt','Liên kích bằng Mạch Sét Dẫn Lối · không tốn MP · tối đa '+p.perRound+' lần/vòng');rules.push('ATK Chúc Phúc bằng trung bình ATK động của các thành viên Thủy/Lôi còn sống.','Đủ hai nguyên tố sẽ kích hoạt sau khi toàn bộ chuỗi hành động kết thúc. Khi hoạt động không nạp hoặc gọi Chúc Phúc khác.','Mỗi đợt tấn công Chúc Phúc chỉ gọi một Liên kích, không tính riêng từng địch. Tính cả đợt theo hiệu lệnh; dùng chung tối đa 3 lần/vòng.');break;
    case 'turn_start_highest_hp_debuff':
      summary='Tìm điểm vỡ ở kẻ địch còn khỏe nhất.';
      facts.push('Đầu lượt, kể cả Lượt Thêm: chọn địch có tỷ lệ HP cao nhất');
      for(const [key,value] of Object.entries(content.statuses[p.statusId].modifiers??{}))
        facts.push(signed(value)+' '+statName(key)+' đến hết vòng');
      break;
    case 'shielded_round_mp':
      summary='Đầu vòng, tiếp MP cho những người đang có khiên.';
      facts.push('Hồi '+pct(p.ratio)+' MP tối đa · dưới '+pct(p.lowMpThreshold)+' MP, hồi '+pct(p.ratio*p.lowMpMultiplier));
      rules.push('Tính cả Ruby và khiên từ mọi nguồn. Xét sau Liên kích đầu vòng của Ruby.');
      break;
    case 'shielded_ally_guard':summary='Hàng khiên giúp đồng đội đứng vững trước phép thuật.';facts.push('Đồng đội có khiên: +'+p.baseStatBonuses.resistance+' RES căn bản · giảm '+pct(p.magicReduction)+' sát thương phép');rules.push('Gồm bản thân; khiên từ bất kỳ nguồn nào đều tính.','Mariel phải còn sống; hết khiên thì mất hiệu quả. Không cộng theo số người có khiên.','RES căn bản cộng trước buff phần trăm. Hiệu quả không phải buff có thể xóa.');break;
    case 'full_hp_heal_cleanse':summary='Hồi phục trọn vẹn để gỡ bỏ trở ngại.';facts.push('Hồi trực tiếp cho đồng đội đầy HP: giải '+p.count+' hiệu ứng bất lợi');rules.push('Tính cả người đã đầy HP trước khi được hồi và cả bản thân.','Không tính Regen; hồi bị chặn, người đã gục hoặc chưa đầy HP không kích hoạt.','Mỗi lần hồi hợp lệ giải một hiệu ứng theo thứ tự đang có; không giải thêm nếu không còn debuff.');break;
    case 'heal_mp_regen':summary='Hồi máu cũng tiếp MP cho người được hồi.';facts.push('+'+pct(p.ratio)+' lượng hồi Amaryllis tạo ra thành MP cho người nhận · tối đa '+p.cap+' MP mỗi người');rules.push('Tính trên lượng hồi cô tạo ra, trước giảm hồi và trước trần HP của người nhận; hồi vào người đầy HP vẫn tính.','Heal toàn đội tính theo đầu người: mỗi người được hồi cộng riêng, trần '+p.cap+' MP cho từng người.','MP đầy vẫn kích hoạt nhưng phần vượt bị bỏ; chỉ tính kỹ năng của chính cô, không tính hồi từ đồng đội, Độc hay regen.');break;
    case 'performance_stage_amp':summary=p.description;facts.push('Khuếch đại '+pct(p.ratio)+' sát thương kỹ năng phép ngoài '+p.excludedElements.map(e=>ELEMENT_NAMES[e]).join(' / '));rules.push('Gồm bản thân và Liên kích phép. Không tính Đánh thường, Phòng thủ, Độc, phản công hoặc sát thương vật lí.','Ariel gục: nội tại ngừng; SPD của Sân Khấu vẫn giữ đến hết thời hạn. Sân Khấu mỗi phe độc lập.');break;
    case 'skill_magic_charge':summary=p.description;facts.push('Tối đa '+actor.resources[p.resource].max+' '+actor.resources[p.resource].name);rules.push('Nhận tầng nội tại sau kỹ năng, cộng riêng với tầng ghi trên chiêu. Chiêu tiêu tầng dùng số đang có trước khi đánh.','Đồng đội khác gây sát thương phép ngoài Quang/Ám: mỗi kỹ năng hoặc Liên kích tạo một tầng, kể cả đánh vào khiên. Không tính Đánh thường, Phòng thủ, Độc, phản công hoặc từng hit.');break;
    default:summary=p.description??'Xem quy tắc nội tại.';
  }
  if(p.followUpGuarantee){summary=p.description;facts.push(actor.skillFollowUpState?.guaranteed?'Liên kích kế tiếp: chắc chắn thành công':'Liên kích kế tiếp: theo tỷ lệ kỹ năng');rules.push('Hai nhánh dùng chung lần bảo đảm. Sau lần thành công, trở về tỷ lệ gốc; nhánh tiếp theo trong cùng chuỗi vẫn thử riêng.');}
  const rose=exclusivePassive(actor,'shield_break_restore_hp');if(rose&&p.type==='shield_break_mp'){facts.push('Trấn Phái: hồi thêm '+pct(rose.multiplier)+' (DEF + RES)/2 HP cho người mang khiên');rules.push('Hồi HP và MP dùng chung giới hạn một lần/người/vòng; MP đầy vẫn có thể hồi HP.');}
  if(exclusivePassive(actor,'share_shielded_passive')&&p.type==='shielded_damage_bonus'){summary='Mọi đồng minh đang có khiên gây thêm sát thương.';rules.push('Trấn Phái mở rộng cho cả đội; Sieg phải còn sống. Mỗi người cần có khiên riêng; không cộng hai lần lên Sieg.');}
  const field=exclusivePassive(actor,'field_stat_boost',actor.abilities.find(id=>content.abilities[id]?.effects.some(e=>e.type==='turn_order_field')));if(field)facts.push('Trấn Phái: '+Object.entries(field.modifiers).map(([k,n])=>signed(n)+' '+statName(k)).join(' · ')+' khi trường thời gian của bản thân còn hiệu lực');
  return {name,summary,facts:unique(facts),rules:unique(rules)};
}
