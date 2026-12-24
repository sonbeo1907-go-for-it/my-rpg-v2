import {counterModeBaseAttack} from './valmont-staff.js';
import {syncCriticalSupportAuras} from './critical-support.js';
import {syncMpDiscountAuras} from './merchant-support.js';
import {syncLampkeeperAuras} from './lampkeeper.js';
import {syncLunarAuras} from './lunar-support.js';
import {syncMoonlightAuras} from './moonlight-revelation.js';
import {syncShieldGuardAuras} from './shield-guard.js';
import {isAlive} from './actor-life.js';
import {buffTypeCount} from './conditional-combat.js';

// Percentage auras are not statuses: dispels cannot remove them and they stop on source KO.
export function preparedTeamAuras(content,campaign){
 const modifiers={};
 for(const id of campaign.party.filter(Boolean)){
  const p=content.characters[id]?.passive;if(p?.type!=='team_stat_aura')continue;
  for(const [stat,ratio]of Object.entries(p.modifiers))modifiers[stat]=Math.max(modifiers[stat]??0,ratio);
 }
 return modifiers;
}
export function syncTeamStatAuras(battle){
 syncMpDiscountAuras(battle);syncMoonlightAuras(battle);syncLunarAuras(battle);syncLampkeeperAuras(battle);
 const teams={},baseAuras={},counterAttackByTeam={},waterMagicByTeam={};
 const livingByTeam={};
 for(const source of battle.actors){
  if(!isAlive(source))continue;
  livingByTeam[source.team]=(livingByTeam[source.team]??0)+1;
  const counterAttack=counterModeBaseAttack(battle.content,source);
  if(counterAttack)counterAttackByTeam[source.team]=Math.max(counterAttackByTeam[source.team]??0,counterAttack);
  const passive=source.passive;
  if(passive?.type==='water_ally_mp'&&passive.waterBaseMagic)waterMagicByTeam[source.team]=Math.max(waterMagicByTeam[source.team]??0,passive.waterBaseMagic);
  if(passive?.type!=='ally_skill_charge_stance'||source.activeMode!==passive.defaultMode)continue;
  const bonuses=baseAuras[source.team]??={};
  for(const [stat,value] of Object.entries(passive.teamBaseBonuses))bonuses[stat]=Math.max(bonuses[stat]??0,value);
 }
 for(const source of battle.actors){const p=source.passive;if(!isAlive(source)||p?.type!=='team_stat_aura')continue;
  const modifiers=teams[source.team]??={};for(const [key,ratio]of Object.entries(p.modifiers))modifiers[key]=Math.max(modifiers[key]??0,ratio);
 }
 for(const actor of battle.actors){
  actor.teamAuraModifiers={...(teams[actor.team]??{})};
  if(baseAuras[actor.team])actor.teamStanceBaseBonuses=baseAuras[actor.team];
  else delete actor.teamStanceBaseBonuses;
  if(counterAttackByTeam[actor.team])actor.teamCounterBaseAttack=counterAttackByTeam[actor.team];
  else delete actor.teamCounterBaseAttack;
  if(actor.element==='water'&&waterMagicByTeam[actor.team])actor.waterSupportBaseMagic=waterMagicByTeam[actor.team];
  else delete actor.waterSupportBaseMagic;
  if(actor.exclusiveGear)actor.livingEnemyCount=livingByTeam[actor.team==='party'?'enemy':'party']??0;
 }
 syncShieldGuardAuras(battle);
 syncCriticalSupportAuras(battle);
}
export function teamDamageGuard(battle,team){
 return Math.max(0,...battle.actors.filter(source=>source.team===team&&isAlive(source)&&source.passive?.type==='team_damage_guard').map(source=>source.passive.ratio));
}

export function growRoundAttack(actor,round){
 const passive=actor.passive;
 if(passive?.type!=='round_attack_growth'||!isAlive(actor))return false;
 const bonus=Math.min(passive.cap,passive.ratio*round);
 if(bonus===(actor.roundAttackBonus??0))return false;
 actor.roundAttackBonus=bonus;
 return true;
}

export function selfBuffOffense(content,actor){
 const p=actor.passive;if(p?.type!=='self_buff_offense')return {damage:0,penetration:0};
 const count=buffTypeCount(content,actor);
 return {damage:Math.min(p.cap,count*p.damagePerBuff),penetration:Math.min(p.cap,count*p.penetrationPerBuff)};
}
