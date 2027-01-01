import {validEvasion} from './evasion.js';
export function validateSummonDefinition(actor,content,fail) {
 const id=actor.id,own=skill=>actor.abilities?.includes(skill),command=skill=>['$attack','$defend'].includes(skill)||own(skill);
 if (actor.normalAbilities!==undefined && (!Array.isArray(actor.normalAbilities)||!actor.normalAbilities.length||new Set(actor.normalAbilities).size!==actor.normalAbilities.length||actor.normalAbilities.some(skill=>!own(skill)))) fail(id+': invalid normal command set');
 if (actor.preModeAbility!==undefined && (!own(actor.preModeAbility)||content.abilities[actor.preModeAbility]?.target!=='self'||!content.abilities[actor.preModeAbility]?.effects.some(effect=>effect.type==='prepare_mode'))) fail(id+': invalid preparation ability');
 const passive=actor.passive;
 if(passive?.type==='ally_skill_charge_stance'){
  const {resource,defaultMode,alternateMode,threshold,teamBaseBonuses}=passive;
  if(!actor.resources?.[resource]||actor.combatModes?.[defaultMode]?.lifetime!=='permanent'||actor.combatModes?.[alternateMode]?.resource!==resource||
    !Number.isSafeInteger(threshold)||threshold<1||threshold>actor.resources[resource].max||!teamBaseBonuses||!Object.keys(teamBaseBonuses).length||
    Object.entries(teamBaseBonuses).some(([stat,amount])=>!['attack','magic'].includes(stat)||!Number.isSafeInteger(amount)||amount<1))fail(id+': invalid ally skill charge stance');
 }
 if(passive?.type==='team_mp_charge_mode'){
  const mode=actor.combatModes?.[passive.modeId];
  if(!actor.resources?.[passive.chargeResource]||mode?.lifetime!=='resource'||mode.resetResourceOnEnter!==passive.chargeResource||mode.resource===passive.chargeResource||mode.initialResource===undefined)fail(id+': invalid MP charge mode');
 }
 for(const [key,mode] of Object.entries(actor.combatModes??{})) {
  const life=mode.lifetime??'resource';
  if(mode.renewal!==undefined && (life!=='rounds'||!Number.isInteger(mode.renewal?.maxStacks)||mode.renewal.maxStacks<2||
    !Number.isFinite(mode.renewal.attackFactor)||mode.renewal.attackFactor<=1||!mode.statModifiers?.attack||
    !mode.allowedAbilities?.some(skill=>content.abilities[skill]?.effects.some(e=>e.type==='enter_mode'&&e.mode===key))))fail(id+': invalid mode renewal');
  if(mode.damageAmplification!==undefined&&(!Number.isFinite(mode.damageAmplification)||mode.damageAmplification<=0))fail(id+': invalid mode amplification');
  if(mode.weaknessMultiplier!==undefined&&(!Number.isFinite(mode.weaknessMultiplier)||mode.weaknessMultiplier<=1.5||mode.weaknessMultiplier>2))fail(id+': invalid mode weakness');
  if(mode.penetration&&(!['physical','magical'].includes(mode.penetration.damageType)||!Number.isFinite(mode.penetration.ratio)||mode.penetration.ratio<=0||mode.penetration.ratio>1))fail(id+': invalid mode penetration');
  if(mode.boundStatuses&&(!Array.isArray(mode.boundStatuses)||!mode.boundStatuses.length||new Set(mode.boundStatuses).size!==mode.boundStatuses.length||mode.boundStatuses.some(key=>content.statuses[key]?.kind!=='buff'||!(content.statuses[key].hitDamageGrowth>0||content.statuses[key].criticalScaling||content.statuses[key].taunt===true))))fail(id+': invalid mode-bound buff');
  if(mode.bypassEvasion!==undefined&&typeof mode.bypassEvasion!=='boolean')fail(id+': invalid mode true strike');
  if(mode.evasion!==undefined&&!validEvasion(mode.evasion))fail(id+': invalid mode evasion');
  if (!mode.name||!['resource','team_resource','rounds','turns','permanent'].includes(life)||!Array.isArray(mode.allowedAbilities)||!mode.allowedAbilities.length||new Set(mode.allowedAbilities).size!==mode.allowedAbilities.length||mode.allowedAbilities.some(skill=>!command(skill))||!Number.isFinite(mode.exitMpRatio)||mode.exitMpRatio<0||mode.exitMpRatio>1||!mode.baseStatBonuses||Object.entries(mode.baseStatBonuses).some(([stat,n])=>!['attack','magic','defense','resistance','speed'].includes(stat)||!Number.isFinite(n)||n<0)||(mode.background!==undefined&&!/^\/art\/[a-z0-9_-]+\.svg$/.test(mode.background))) fail(id+': invalid combat mode');
  if (life==='resource'&&(!actor.resources?.[mode.resource]||!['turn_start_or_round_end','action_end_or_turn_start'].includes(mode.emptyExit))) fail(id+': invalid resource mode');
  if(mode.initialResource!==undefined&&(life!=='resource'||!Number.isInteger(mode.initialResource)||mode.initialResource<=0||mode.initialResource>actor.resources[mode.resource].max))fail(id+': invalid initial mode resource');
  if(mode.basicAttack!==undefined){
   const attack=mode.basicAttack;
   if(life!=='resource'||!mode.allowedAbilities.includes('$attack')||!attack||!Number.isFinite(attack.multiplier)||attack.multiplier<=0||!Number.isInteger(attack.resourceCost)||attack.resourceCost<=0||attack.resourceCost>actor.resources[mode.resource].max)fail(id+': invalid mode basic attack');
  }
  if(mode.resourceEndAbility!==undefined){
   const pulse=content.abilities[mode.resourceEndAbility];
   if(life!=='resource'||mode.emptyExit!=='action_end_or_turn_start'||pulse?.activation!=='passive'||pulse.target!=='all_enemies'||pulse.cost||pulse.cooldown||!pulse.effects?.length||pulse.effects.some(e=>e.type!=='damage')||!own(pulse.rankFromAbility)||!mode.allowedAbilities.includes(pulse.rankFromAbility))fail(id+': invalid mode exit attack');
  }
  if(life==='team_resource'&&(!actor.teamResources?.[mode.resource]||mode.emptyExit!=='action_end_or_turn_start'))fail(id+': invalid shared resource mode');
  if (life==='rounds'&&(!Number.isInteger(mode.durationRounds)||mode.durationRounds<1||mode.durationRounds>20)) fail(id+': invalid timed mode');
  if(mode.durationClock!==undefined&&(life!=='turns'||mode.durationClock!=='main_turn'))fail(id+': invalid mode turn clock');
  if (life==='turns'&&(!Number.isInteger(mode.durationTurns)||mode.durationTurns<1||mode.durationTurns>20)) fail(id+': invalid turn-counted mode');
  if (!['resource','team_resource'].includes(life) && (mode.resource!==undefined||mode.emptyExit!==undefined)) fail(id+': conflicting mode lifetime');
  if(mode.teamAuraElements!==undefined&&(!Array.isArray(mode.teamAuraElements)||!mode.teamAuraElements.length||new Set(mode.teamAuraElements).size!==mode.teamAuraElements.length||mode.teamAuraElements.some(e=>!content.moonlightBlessings?.[mode.enhancedByMoonlight]?.elements.includes(e))||!mode.statModifiers))fail(id+': invalid moonlight mode aura');
  if(mode.teamCriticalSupport!==undefined){
   const aura=mode.teamCriticalSupport;
   if(!aura||life!=='rounds'||aura.atStat!==150||aura.baseBonuses?.attack!==12||aura.baseBonuses?.magic!==12||Object.keys(aura.baseBonuses).length!==2)fail(id+': invalid mode critical aura');
  }
  if(mode.teamShieldDamageReduction!==undefined&&(!Number.isFinite(mode.teamShieldDamageReduction)||mode.teamShieldDamageReduction<=0||mode.teamShieldDamageReduction>=1))fail(id+': invalid shield protection');
  if(mode.roundStartAbility!==undefined){
   const pulse=content.abilities[mode.roundStartAbility];
   const attack=pulse?.target==='all_enemies'&&pulse.effects.every(e=>['damage','command_moonlight'].includes(e.type));
   const support=pulse?.target==='all_allies'&&pulse.effects.every(e=>['heal','shield'].includes(e.type)||e.type==='status'&&content.statuses[e.status]?.kind==='buff');
   const ownSupport=support&&pulse.activation!=='passive'&&own(pulse.id)&&mode.allowedAbilities?.includes(pulse.id);
   if(!['rounds','turns'].includes(life)||!(pulse?.activation==='passive'&&(attack||support)||ownSupport))fail(id+': invalid mode pulse');
  }
  if(mode.statModifiers!==undefined&&(!mode.statModifiers||typeof mode.statModifiers!=='object'||Array.isArray(mode.statModifiers)||Object.entries(mode.statModifiers).some(([key,n])=>!['attack','magic','defense','resistance','speed','criticalChanceBonus','criticalDamageBonus'].includes(key)||!Number.isFinite(n)||Math.abs(n)>1)))fail(id+': invalid mode stat modifiers');
  if(mode.skillDamageAmplification!==undefined&&(!(mode.skillDamageAmplification>0&&mode.skillDamageAmplification<=1)||!Number.isFinite(mode.skillDamageAmplification)))fail(id+': invalid mode skill amplification');
  if(mode.mpCostReduction!==undefined&&(!Number.isFinite(mode.mpCostReduction)||mode.mpCostReduction<=0||mode.mpCostReduction>=1||!Array.isArray(mode.discountAbilityIds)||!mode.discountAbilityIds.length||mode.discountAbilityIds.some(key=>!mode.allowedAbilities.includes(key)||!content.abilities[key]?.effects.some(e=>e.type==='damage'))))fail(id+': invalid mode MP discount');
  if(mode.reentryCooldownRounds!==undefined&&(!Number.isInteger(mode.reentryCooldownRounds)||mode.reentryCooldownRounds<1||mode.reentryCooldownRounds>20))fail(id+': invalid mode reentry cooldown');
  if(mode.exitCooldown!==undefined){const r=mode.exitCooldown;if(!r||!own(r.abilityId)||!Number.isInteger(r.rounds)||r.rounds<1||r.rounds>20||!content.abilities[r.abilityId]?.effects.some(e=>e.type==='enter_mode'&&e.mode===key))fail(id+': invalid mode exit cooldown');}
  for(const field of ['resetResourceOnEnter','clearResourceOnExit'])if(mode[field]!==undefined&&!actor.resources?.[mode[field]])fail(id+': invalid mode resource reset');
  if (mode.music!==undefined&&!content.music[mode.music]) fail(id+': invalid mode music');
  if (mode.commandAbilities!==undefined&&(!Array.isArray(mode.commandAbilities)||!mode.commandAbilities.length||new Set(mode.commandAbilities).size!==mode.commandAbilities.length||mode.commandAbilities.some(skill=>!mode.allowedAbilities.includes(skill)))) fail(id+': invalid transformed commands');
  if (mode.entryEffects!==undefined&&(!Array.isArray(mode.entryEffects)||!mode.entryEffects.length||mode.entryEffects.some(e=>{
   if(e.type==='resource')return e.resource!=='mp'||e.maxMpRatio!==1||Object.keys(e).some(k=>!['type','resource','maxMpRatio'].includes(k));
   if(e.type==='shield')return e.scalingStat!=='maxHp'||!Number.isFinite(e.multiplier)||e.multiplier<=0||e.multiplier>2||Object.keys(e).some(k=>!['type','scalingStat','multiplier'].includes(k));
   if(e.type==='status'){const definition=content.statuses?.[e.status];return !definition||definition.healingDebt||Object.keys(e).some(k=>!['type','status','duration','durationClock'].includes(k))||(e.durationClock!==undefined&&(e.durationClock!=='round'||life!=='rounds'||e.duration!==mode.durationRounds||definition.kind!=='buff'||definition.damageOverTime||definition.consumeOnAttack||definition.turnStartAbility))||(e.duration!==undefined?(!Number.isInteger(e.duration)||e.duration<1):!definition.persistent);}
   return true;
  }))) fail(id+': invalid mode entry effect');
 }
 for(const [key,summon] of Object.entries(actor.companions??{})) {
  if (!key||!summon.name||!summon.summary||!Number.isInteger(summon.durationRounds)||summon.durationRounds<1||summon.durationRounds>10||!actor.combatModes?.[summon.requiresMode]||!/^\/art\/[a-z0-9_-]+\.svg$/.test(summon.background)) fail(id+': invalid companion');
  for(const abilityId of [summon.roundStartAbility,summon.roundEndAbility]) {
   const a=content.abilities[abilityId];
   if (!a||a.activation!=='passive'||a.target!=='all_enemies'||a.cost||a.cooldown||!a.effects?.length||a.effects.some(e=>e.type!=='damage')) fail(id+': invalid companion pulse');
  }
 }
 for(const abilityId of actor.abilities??[]) for(const effect of content.abilities[abilityId]?.effects??[]) {
  if (['prepare_mode','enter_mode','end_mode'].includes(effect.type)&&!actor.combatModes?.[effect.mode]) fail(id+': unknown prepared mode');
  if (effect.type==='summon_companion' && !actor.companions?.[effect.companion]) fail(id+': unknown companion');
 }
}
