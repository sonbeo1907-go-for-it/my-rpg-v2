import {godAbility} from './imprisoned-god.js';
import {cycleAbility} from './witch-cycle.js';
import {resourceVariantKey,resourceVariantAbility} from './resource-variants.js';
import {actorSkillRankLimit} from './story-skill-mastery.js';
import {formationAbility} from './advanced-combat.js';
import {applySpecialSkillModifiers} from './exclusive-specials.js';
import {skillRules,skillLineId,getActorSkillRank,coefficientFactor,statBuffFactor,outputMpFactor,GROWING_STATS,skillGrowthGroups,rankedModePulse} from './skill-rules.js';

export function rankedModifiers(modifiers,factor){return Object.fromEntries(Object.entries(modifiers??{}).map(([key,n])=>[key,GROWING_STATS.includes(key)&&n>0?n*factor:n]));}
export function resolveRankedAbility(content,actor,ability,rankOverride){
 let source=typeof ability==='string'?content.abilities[ability]:ability;
 if(!source)return source;
 if(source.rankResolved&&(!(source.modeVariant||actor?.passive?.alternatingModes)||source.rankModeVariant===actor?.activeMode)&&source.skillRank<=actorSkillRankLimit(actor,source)&&(!source.resourceVariants||source.rankResourceVariant===resourceVariantKey(actor,source))&&rankOverride===undefined&&source.rankOwnerId===actor?.id&&source.rankTeam===actor?.team&&Boolean(source.rankPvp)===Boolean(actor?.pvpCombat)&&(!source.formationVariants||source.rankFormationSlot===(actor.formationSlot??0)%2))return source;
 const rankSource=source.rankSource??source;source=resourceVariantAbility(actor,formationAbility(rankSource,actor));
 const variant=source.modeVariant;
 if(variant&&actor?.activeMode===variant.mode){
  const alternate=content.abilities[variant.abilityId];
  source={...source,cost:alternate.cost,effects:alternate.effects,description:alternate.description};
 }
 const profile=source.id==='$attack'?'basic':source.growthProfile??'fixed';
 const requestedRank=(actor?.team==='enemy'&&actor?.actorKind!=='character')||profile==='fixed'||source.activation==='passive'?1:rankOverride??getActorSkillRank(actor,source);
 const rank=Math.min(actorSkillRankLimit(actor,source),requestedRank);
 if(!Number.isInteger(rank)||rank<1||rank>((actor?.skillProgression??skillRules(content)).mastery?.maxRank??5))throw Error('Cấp kỹ năng không hợp lệ.');
 const groups=profile==='fixed'?[]:skillGrowthGroups(content,source);
 const rules=actor?.skillProgression??skillRules(content),f10=coefficientFactor(rank,rules),f05=statBuffFactor(rank,rules);
 const resolved={...source,rankSource,rankModeVariant:(source.modeVariant||actor?.passive?.alternatingModes)?actor?.activeMode:undefined,rankResourceVariant:resourceVariantKey(actor,source),rankFormationSlot:(actor?.formationSlot??0)%2,rankOwnerId:actor?.id,rankTeam:actor?.team,rankPvp:Boolean(actor?.pvpCombat),skillRank:rank,skillLineId:skillLineId(source),growthProfile:profile,growthGroups:groups,rankResolved:true,rankMpMultiplier:groups.includes('output_buff_mp')?outputMpFactor(rank,rules):1};
 resolved.effects=source.effects.map(effect=>{
  let next={...effect};
  if(effect.type==='enter_mode'&&rankedModePulse(content,source))next.rankDamageFactor=f10;
  if(groups.includes('stat_buff')&&effect.baseStatModifiers)next.baseStatModifiers=rankedModifiers(effect.baseStatModifiers,f05);
  if(groups.includes('damage')&&effect.flatSkillScaling)next.flatSkillScaling={...effect.flatSkillScaling,multiplier:effect.flatSkillScaling.multiplier*f10};
  if((groups.includes('basic')||groups.includes('damage'))&&(effect.type==='damage'||effect.type==='command_moonlight'&&effect.rankScaling===true))next.rankDamageFactor=f10;
  if(groups.includes('heal')&&effect.type==='resource'&&effect.resource==='mp'&&effect.maxMpRatio!==undefined)next.maxMpRatio*=f10;
  if(groups.includes(effect.type)&&['heal','shield'].includes(effect.type))for(const key of ['multiplier','primaryMultiplier','flat','spentLifeDebtRatio','targetMaxHpRatio'])if(next[key]!==undefined)next[key]*=f10;
  if(groups.includes('stat_buff')&&['status','toggle_status'].includes(effect.type)){
   const status=content.statuses[effect.status];
   if(status?.kind==='buff'&&!status.fixedModifiers)next.appliedModifiers=rankedModifiers(status.modifiers,f05);
   next.linkedAppliedModifiers=Object.fromEntries((effect.linkedStatuses??[]).filter(id=>content.statuses[id]?.kind==='buff').map(id=>[id,rankedModifiers(content.statuses[id].modifiers,f05)]));
  }
  if(groups.includes('stat_buff')&&source.growthAdapter==='mode_stat_buff'&&effect.type==='enter_mode')next.modeAppliedModifiers=rankedModifiers(actor.combatModes[effect.mode].statModifiers,f05);
  if(effect.teamResourceScaling)next.teamResourceScaling={...effect.teamResourceScaling,perStack:effect.teamResourceScaling.perStack*(groups.includes(effect.type)?f10:effect.type==='status'&&groups.includes('stat_buff')?f05:1)};
  if(effect.type==='enter_mode'&&effect.followUpBonus!==undefined)next.followUpBonus=effect.followUpBonus*f10;
  return next;
 });
 return applySpecialSkillModifiers(content,actor,resolved,f05);
}

export function resolveLinkedPassiveAbility(content,actor,ability,rankOverride){
 const parent=resolveRankedAbility(content,actor,ability,rankOverride);
 const passive=content.abilities[parent.linkedPassiveGrowth.abilityId];
 const factor=coefficientFactor(parent.skillRank,actor.skillProgression??skillRules(content));
 return {...passive,linkedSkillRank:parent.skillRank,effects:passive.effects.map(effect=>
  effect.type==='damage'?{...effect,rankDamageFactor:factor}:effect)};
}

export function modeModifiersForPreview(content,actor,mode){
 if(actor.combatModes?.[actor.activeMode]===mode&&actor.modeAppliedModifiers)return actor.modeAppliedModifiers;
 const cast=(actor.abilities??[]).map(id=>content.abilities[id]).find(skill=>skill?.effects.some(effect=>effect.type==='enter_mode'&&actor.combatModes?.[effect.mode]===mode));
 return cast?resolveRankedAbility(content,actor,cast).effects.find(effect=>effect.type==='enter_mode')?.modeAppliedModifiers??mode.statModifiers??{}:mode.statModifiers??{};
}

export function resolveBattleAbility(battle,actor,ability){return godAbility(battle,actor,resolveRankedAbility(battle.content,actor,cycleAbility(battle,actor,ability)));}
