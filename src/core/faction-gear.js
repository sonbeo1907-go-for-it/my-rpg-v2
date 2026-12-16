import {guardianRecipes} from './guardian-gear.js';
import {isAlive} from './actor-life.js';

export function factionGearMember(effect,affiliation){
  return effect?.type==='faction_loadout'&&effect.affiliations.includes(affiliation);
}

export function* matchingFactionGear(actor){
  for(const recipe of guardianRecipes(actor,'faction_loadout')){
    if(factionGearMember(recipe.effect,actor.affiliation))yield recipe;
  }
}

export function factionGearModifiers(effect,affiliation){
  if(effect?.type!=='faction_loadout')return {};
  if(!factionGearMember(effect,affiliation))return effect.modifiers??{};
  const modifiers=Object.fromEntries(Object.entries(effect.modifiers??{}).map(([stat,value])=>[stat,value*effect.memberMultiplier]));
  for(const [stat,value] of Object.entries(effect.memberModifiers??{}))modifiers[stat]=(modifiers[stat]??0)+value;
  return modifiers;
}

export function factionGearCriticalChance(actor){
  let bonus=0;
  for(const {effect} of matchingFactionGear(actor)){
    if(effect.criticalChance===-1)return -1;
    bonus=Math.max(bonus,effect.criticalChance??0);
  }
  return bonus;
}

export function factionBlessingStatMultiplier(battle,team,blessingId){
  const bonuses=new Map();
  for(const actor of battle.actors){
    if(actor.team!==team||!isAlive(actor))continue;
    for(const recipe of matchingFactionGear(actor)){
      const bonus=recipe.effect.blessingStatBonus;
      if(bonus?.id===blessingId){
        bonuses.set(recipe.effectGroup,Math.max(bonuses.get(recipe.effectGroup)??0,bonus.ratio));
      }
    }
  }
  return 1+[...bonuses.values()].reduce((sum,ratio)=>sum+ratio,0);
}

export function validFactionGear(recipe,content){
  const e=recipe.effect,affiliations=new Set(Object.values(content.characters).map(actor=>actor.affiliation));
  const stats=(value,keys,check)=>value===undefined||
    (value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([key,n])=>keys.includes(key)&&check(n)));
  const ratio=n=>Number.isFinite(n)&&n>0&&n<=1;
  return recipe.cooldownRounds===0&&['hook','condition','oncePerRound','oncePerEncounter','oncePerTeamRound'].every(key=>recipe[key]===undefined)
    &&Array.isArray(e.affiliations)&&e.affiliations.length>0&&new Set(e.affiliations).size===e.affiliations.length
    &&e.affiliations.every(id=>typeof id==='string'&&affiliations.has(id))
    &&Number.isFinite(e.memberMultiplier)&&e.memberMultiplier>=1
    &&(Object.keys(e.baseBonuses??{}).length>0||Object.keys(e.modifiers??{}).length>0)
    &&stats(e.baseBonuses,['attack','magic'],n=>Number.isSafeInteger(n)&&n>0&&Number.isSafeInteger(n*e.memberMultiplier))
    &&stats(e.modifiers,['attack','magic'],ratio)&&stats(e.memberModifiers,['attack','magic','maxMp'],ratio)
    &&(e.criticalChance===undefined||e.criticalChance===-1||ratio(e.criticalChance))
    &&(e.blessingStatBonus===undefined||(e.blessingStatBonus&&content.moonlightBlessings?.[e.blessingStatBonus.id]?.stat==='magic'&&ratio(e.blessingStatBonus.ratio)))
    &&(e.mpRestore===undefined||(e.mpRestore&&['turn','round'].includes(e.mpRestore.clock)&&ratio(e.mpRestore.ratio)));
}
