import {specialPassives,applyNativeExclusiveUpgrades} from './exclusive-specials.js';
import {allocationBonuses} from './leveling.js';
import {enhancementBonuses} from './character-enhancement.js';
import {equippedGear} from './equipment.js';
import {equippedExclusive} from './blacksmith-state.js';
import {effectiveStat} from './combat-math.js';
import {exclusiveStatModifiers} from './exclusive-hooks.js';
import {guardianRecipes,mpGearStatBonus} from './guardian-gear.js';
import {factionGearModifiers} from './faction-gear.js';

export function preparedPartyMaxMp(content,campaign){return campaign.party.filter(Boolean).reduce((sum,id)=>{
 const actor=structuredClone(content.characters[id]),state=campaign.characters[id];
 const enhancement=state.enhancement?enhancementBonuses(state):null;
 actor.stats.maxMp+=(allocationBonuses(content,state).maxMp??0)+(enhancement?.flat.maxMp??0);
 if(enhancement)actor.enhancementModifiers=enhancement.percent;
 const gear=equippedGear(campaign,id);
 actor.stats.maxMp+=gear.reduce((sum,item)=>sum+(item.stats.maxMp??0),0);
 const factionMp=gear.reduce((sum,{effectId})=>sum+(factionGearModifiers(content.gearEffects[effectId]?.effect,actor.affiliation).maxMp??0),0);
 const exclusive=equippedExclusive(campaign,content,id);if(exclusive){actor.exclusiveGear=exclusive;if(exclusive.statKey==='maxMp')actor.stats.maxMp+=exclusive.statValue;actor.exclusiveModifiers=exclusiveStatModifiers(actor);}
 actor.stats.maxMp*=1+factionMp;
 const maxMp=effectiveStat(actor,'maxMp');
 return sum+(enhancement?.percent.maxMp?Math.floor(maxMp+1e-9):maxMp);
},0);}
export function applySpecialLoadout(content,campaign,actor){
 applyNativeExclusiveUpgrades(actor);
 const gearBonus={},groups=new Set();
 for(const effect of actor.gearEffects??[]){
  if(groups.has(effect.effectGroup))continue;groups.add(effect.effectGroup);
  const e=effect.effect;
  if(e.type==='faction_loadout'){
   actor.factionGearPercentBonuses??={};
   for(const [key,ratio] of Object.entries(factionGearModifiers(e,actor.affiliation))){
    const amount=actor.stats[key]*ratio;
    gearBonus[key]=(gearBonus[key]??0)+amount;
    actor.factionGearPercentBonuses[key]=(actor.factionGearPercentBonuses[key]??0)+amount;
   }
   continue;
  }
  if(['full_hp_offense','low_hp_offense','moonlit_offense','shielded_offense','soul_creation_guard'].includes(e.type)){actor.gearConditionalBonuses??={};actor.gearConditionalBonuses[effect.effectGroup]=Object.fromEntries(Object.entries(e.modifiers).map(([k,n])=>[k,actor.stats[k]*n]));}
  if(e.type==='moonlit_recovery'){actor.gearConditionalBonuses??={};actor.gearConditionalBonuses[effect.effectGroup]={maxHp:actor.stats.maxHp*e.modifiers.maxHp*(e.activeStatMultiplier-1)};}
  if(['round_team_heal','effect_damage_vulnerability','first_turn_team_offense','vital_mp_share','soul_creation_guard','shielded_offense','critical_chance','moonlit_offense','moonlit_vitality','moonlit_recovery','moonlit_protection','moonlit_blessing_damage','soul_creation_mp','soul_spend_damage','paid_mp_damage','skill_shield_boost','skill_heal_boost','paid_heal_offense','defend_mp_share','shield_team_guard','ally_shield_relay','support_cooldown','full_hp_offense','low_hp_offense','single_skill_echo','debuff_skill_echo','healing_team_resonance'].includes(e.type))for(const[key,n]of Object.entries(e.modifiers??{})){const amount=actor.stats[key]*n;gearBonus[key]=(gearBonus[key]??0)+amount;}
 }
 const manaGear=[...guardianRecipes(actor,'mp_stat_conversion')];
 if(manaGear.length){
  const mp=effectiveStat(actor,'maxMp',0,gearBonus.maxMp??0);
  actor.mpGearBaseBonuses={};
  for(const {effect} of manaGear){
   const amount=mpGearStatBonus(effect,mp);
   actor.mpGearBaseBonuses[effect.stat]=(actor.mpGearBaseBonuses[effect.stat]??0)+amount;
   gearBonus[effect.stat]=(gearBonus[effect.stat]??0)+amount;
  }
 }
 if(Object.keys(gearBonus).length){actor.gearEffectBonuses=gearBonus;actor.gearBonuses??={};for(const[k,n]of Object.entries(gearBonus)){actor.stats[k]+=n;actor.gearBonuses[k]=(actor.gearBonuses[k]??0)+n;}}
 if(!campaign.party.includes(actor.id))return;
 const ids=campaign.party.filter(Boolean),others=ids.filter(id=>id!==actor.id);
 for(const p of specialPassives(actor,'team_tag_power')){
  const count=others.filter(id=>content.characters[id].tags?.includes(p.tag)).length;
  actor.exclusiveTeamModifiers=Object.fromEntries(Object.entries(p.modifiers).map(([key,n])=>[key,n*count]));
  actor.exclusiveTeamPenetration=others.length>0&&count===others.length?p.fullTeamPenetration:0;
 }
 let guard=0;for(const id of ids){const source={exclusiveGear:equippedExclusive(campaign,content,id)};for(const p of specialPassives(source,'team_mp_magic_guard'))guard=Math.max(guard,Math.min(p.cap,preparedPartyMaxMp(content,campaign)/p.atMp*p.cap));}
 if(guard)actor.teamMagicDamageReduction=guard;
}
