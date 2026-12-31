import {validGuardianRecipe} from './guardian-gear.js';
import {CRITICAL_GEAR_ELEMENTS} from './elements.js';
import {validFactionGear} from './faction-gear.js';
const HOOKS={direct_reduction:'before_direct_hit',impact_shield:'after_direct_hit',critical_heal:'hp_loss',defend_mp:'after_action',low_mp:'main_turn_start',ally_buff_mp:'buff_applied',guard_reduction:'damage_reduction',emergency_heal:'skill_heal',healed_mp:'skill_healed',healthy_target_bonus:'skill_damage',shield_only_bonus:'shield_damage',execute_bonus:'skill_damage',damage_status:'after_skill_attack',weakness_mp:'after_skill_attack',exposure_on_hit:'after_skill_attack',ally_weakness_shield:'ally_weakness_hit'};
export function validGearEffect(recipe,content){
 const e=recipe.effect,ratio=n=>Number.isFinite(n)&&n>0&&n<=1,whole=n=>Number.isSafeInteger(n)&&n>0;
 if(!e)return false;
 if(e.type==='defend_critical'){
  const status=content.statuses[e.status];
  return recipe.hook==='after_action'&&recipe.cooldownRounds===3&&e.duration===3&&status?.kind==='buff'&&status.durationClock==='main_turn'&&status.criticalChanceSource==='gear';
 }
 if(e.type==='faction_loadout')return validFactionGear(recipe,content);
 const exact=(object,expected)=>object&&Object.keys(object).length===Object.keys(expected).length&&Object.entries(expected).every(([key,value])=>object[key]===value);
 const flatOffense=amount=>['attack','magic'].some(stat=>exact(e.baseBonuses,{[stat]:amount}));
 const durationBuff=(stats)=>content.statuses[e.status]?.kind==='buff'&&content.statuses[e.status]?.durationClock==='main_turn'&&exact(content.statuses[e.status]?.modifiers,stats)&&e.duration===3;
 if(e.type==='paid_heal_offense'){
  const amp=content.statuses[e.ampStatus];
  return recipe.cooldownRounds===0&&e.minMp===40&&exact(e.modifiers,{maxHp:.25})&&
    durationBuff({attack:.48,magic:.48})&&amp?.kind==='buff'&&amp.persistent&&amp.damageUses===2&&exact(amp.modifiers,{damageBonus:.30});
 }
 if(e.type==='mode_element_offense')return recipe.cooldownRounds===0&&recipe.hook===undefined&&
  exact(e.baseBonuses,{attack:8})&&e.element==='fire'&&e.criticalDamageBonus===.4&&e.weaknessAmp===.4;
 if(e.type==='counter_team_mp')
  return recipe.oncePerTeamRound===true&&recipe.cooldownRounds===0&&exact(e.modifiers,{maxMp:.15})&&e.ratio===.10;
 if(e.type==='counter_critical_damage')
  return recipe.cooldownRounds===0&&exact(e.modifiers,{attack:.20})&&e.ratio===.30;
 if(['effect_damage_vulnerability','first_turn_team_offense'].includes(e.type)){
  const status=content.statuses[e.status];
  if(recipe.cooldownRounds!==0||['hook','condition','oncePerRound','oncePerEncounter','oncePerTeamRound'].some(key=>recipe[key]!==undefined))return false;
  if(e.type==='effect_damage_vulnerability')return exact(e.modifiers,{maxHp:.25})&&e.duration===2&&status?.kind==='debuff'&&
   status.durationClock==='main_turn'&&status.maxStacks===1&&exact(status.modifiers,{effectDamageTakenBonus:.20});
  return exact(e.modifiers,{speed:.15})&&exact(e.baseStatModifiers,{attack:8,magic:8})&&status?.kind==='buff'&&status.durationClock==='round';
 }
 if(['vital_mp_share','shield_team_resilience','moonlight_follow_up'].includes(e.type)){
  const teamLimit=e.type!=='shield_team_resilience';
  if(recipe.cooldownRounds!==0||recipe.hook!==(e.type==='vital_mp_share'?'round_end':undefined)||recipe.condition!==undefined||recipe.oncePerRound!==undefined||recipe.oncePerEncounter!==undefined||recipe.oncePerTeamRound!==(teamLimit?true:undefined))return false;
  if(e.type==='vital_mp_share')return exact(e.modifiers,{maxHp:.20})&&e.ratio===.06;
  if(e.type==='shield_team_resilience')return e.ratio===.15;
  return e.ratio===.20&&e.followUpMultiplier===2&&durationBuff({attack:.20,magic:.20});
 }
 if(['round_team_heal','shielded_offense','crit_tradeoff','shield_precast','soul_creation_guard','element_critical_damage','attack_team_ruse'].includes(e.type)){
  const hook=e.type==='round_team_heal'?'round_start':undefined;
  if(recipe.hook!==hook||recipe.cooldownRounds!==(hook?1:0)||recipe.condition!==undefined||recipe.oncePerRound!==undefined||recipe.oncePerEncounter!==undefined||
    recipe.oncePerTeamRound!==(e.type==='attack_team_ruse'?true:undefined))return false;
  switch(e.type){
    case 'round_team_heal':return exact(e.modifiers,{maxHp:.25})&&e.ratio===.05;
    case 'shielded_offense':return exact(e.modifiers,{attack:.15,magic:.15});
    case 'crit_tradeoff':return flatOffense(16)&&e.critPenalty===.5;
    case 'shield_precast':return ['defense','resistance','attack','magic'].includes(e.stat)&&durationBuff({[e.stat]:.3})&&e.ratio===.3;
    case 'soul_creation_guard':return exact(e.modifiers,{defense:.25,resistance:.25})&&durationBuff({})&&content.statuses[e.status]?.taunt===true;
    case 'element_critical_damage':return CRITICAL_GEAR_ELEMENTS.includes(e.element)&&flatOffense(5)&&e.ratio===.2;
    case 'attack_team_ruse':return exact(e.baseBonuses,{attack:5,magic:5})&&e.dispelChance===.45&&e.dampenChance===.45&&e.duration===2&&
      content.statuses[e.status]?.kind==='debuff'&&content.statuses[e.status]?.durationClock==='main_turn'&&exact(content.statuses[e.status]?.modifiers,{attack:-.2,magic:-.2});
  }
 }
 if(['moonlit_recovery','moonlit_protection','moonlit_blessing_damage'].includes(e.type)){
  if(recipe.cooldownRounds!==0||recipe.hook!==undefined||recipe.condition!==undefined||recipe.oncePerRound!==undefined||recipe.oncePerEncounter!==undefined||recipe.oncePerTeamRound!==undefined)return false;
  const keys={moonlit_recovery:['type','modifiers','activeStatMultiplier','mpRatio'],moonlit_protection:['type','modifiers','reduction'],moonlit_blessing_damage:['type','modifiers','ratio']}[e.type];
  if(Object.keys(e).some(k=>!keys.includes(k)))return false;
  if(e.type==='moonlit_recovery')return JSON.stringify(e.modifiers)===JSON.stringify({maxHp:.12})&&e.activeStatMultiplier===1.5&&e.mpRatio===.08;
  if(e.type==='moonlit_protection')return JSON.stringify(e.modifiers)===JSON.stringify({attack:.15,magic:.15})&&e.reduction===.15;
  return JSON.stringify(e.modifiers)===JSON.stringify({attack:.2,magic:.2})&&e.ratio===.2;
 }
 if(e.type==='critical_chance')return recipe.cooldownRounds===0&&recipe.hook===undefined&&recipe.condition===undefined&&recipe.oncePerRound===undefined&&recipe.oncePerEncounter===undefined&&recipe.oncePerTeamRound===undefined&&['attack','magic'].includes(e.stat)&&e.atStat===150&&e.ratio===.5&&e.modifiers&&Object.keys(e.modifiers).length===1&&e.modifiers[e.stat]===.2&&e.excludedCharacterIds===undefined;
 if(['moonlit_offense','moonlit_vitality'].includes(e.type)){
  if(recipe.cooldownRounds!==0||recipe.hook!==undefined||recipe.condition!==undefined||recipe.oncePerRound!==undefined||recipe.oncePerEncounter!==undefined||recipe.oncePerTeamRound!==undefined)return false;
  if(e.type==='moonlit_offense')return JSON.stringify(e.modifiers)===JSON.stringify({attack:.15,magic:.15})&&e.moonDamageBonus===.25;
  return JSON.stringify(e.modifiers)===JSON.stringify({maxHp:.25})&&JSON.stringify(e.teamBaseBonuses)===JSON.stringify({attack:8,magic:8});
 }
 const guardian=validGuardianRecipe(recipe,content);if(guardian!==null)return guardian;
 if(['paid_mp_damage','skill_shield_boost','skill_heal_boost','defend_mp_share'].includes(e.type)){
  const expected={paid_mp_damage:['maxMp',.1],skill_shield_boost:['speed',.15],skill_heal_boost:['maxHp',.15],defend_mp_share:['maxMp',.1]}[e.type];
  if(recipe.hook!==undefined||recipe.condition!==undefined||recipe.cooldownRounds!==0||recipe.oncePerRound!==undefined||recipe.oncePerEncounter!==undefined||!e.modifiers||Object.keys(e.modifiers).length!==1||e.modifiers[expected[0]]!==expected[1])return false;
  if(e.type==='defend_mp_share')return recipe.oncePerTeamRound===true;
  return recipe.oncePerTeamRound===undefined&&ratio(e.ratio)&&(e.type!=='paid_mp_damage'||e.perMp===5&&ratio(e.cap));
 }
 if(e.type==='mp_stat_conversion')return recipe.hook==='base_stats'&&recipe.cooldownRounds===0&&recipe.oncePerRound===undefined&&recipe.oncePerEncounter===undefined&&recipe.condition===undefined&&['attack','magic'].includes(e.stat)&&e.ratio===.05&&e.cap===25;
 if(e.type==='soul_creation_mp'){
  return recipe.cooldownRounds===0&&recipe.condition===undefined&&recipe.oncePerRound===undefined&&recipe.oncePerEncounter===undefined
   &&e.modifiers&&typeof e.modifiers==='object'&&!Array.isArray(e.modifiers)&&Object.keys(e.modifiers).length===1&&e.modifiers.maxMp===.2
   &&e.ratio===.06;
 }
 if(e.type==='soul_spend_damage'){
  return recipe.cooldownRounds===0&&recipe.condition===undefined&&recipe.oncePerRound===undefined&&recipe.oncePerEncounter===undefined
   &&e.modifiers&&typeof e.modifiers==='object'&&!Array.isArray(e.modifiers)&&Object.keys(e.modifiers).length===2&&e.modifiers.attack===.15&&e.modifiers.magic===.15
   &&e.perSpent===.08;
 }
 if(['status','heal','mp'].includes(e.type)){
  if(recipe.hook&&recipe.hook!=='round_start')return false;
  if(!['no_ward','missing_hp','missing_mp','missing_status'].includes(recipe.condition)||!whole(recipe.cooldownRounds))return false;
  return e.type==='status'?content.statuses[e.status]?.kind==='buff'&&(content.statuses[e.status].persistent||whole(e.duration)):ratio(e.ratio)&&e.ratio<=.25;
 }
 if(HOOKS[e.type]!==recipe.hook||!Object.hasOwn(HOOKS,e.type)||recipe.condition!==undefined)return false;
 if(['direct_reduction','damage_status'].includes(e.type)&&!['physical','magical'].includes(e.damageType))return false;
 if(['impact_shield','critical_heal','low_mp','emergency_heal','healthy_target_bonus','execute_bonus'].includes(e.type)&&!ratio(e.threshold))return false;
 if(['direct_reduction','impact_shield','critical_heal','low_mp','guard_reduction','emergency_heal','healthy_target_bonus','shield_only_bonus','execute_bonus','ally_weakness_shield'].includes(e.type)&&!ratio(e.ratio))return false;
 if(['defend_mp','ally_buff_mp','healed_mp','weakness_mp'].includes(e.type)&&!whole(e.amount))return false;
 if(e.type==='low_mp'&&!whole(e.minimum))return false;
 if(e.type==='damage_status'&&(content.statuses[e.status]?.kind!=='debuff'||!whole(e.duration)))return false;
 if(e.type==='exposure_on_hit'&&!ratio(e.chance))return false;
 if(['critical_heal'].includes(e.type)&&recipe.oncePerEncounter!==true)return false;
 if(['ally_buff_mp','emergency_heal','healed_mp','ally_weakness_shield'].includes(e.type)&&recipe.oncePerRound!==true)return false;
 return true;
}
export function gearEffectTiming(recipe){if(recipe.effect?.type==='mode_element_offense')return 'Trong dạng chiến đấu';if(recipe.effect?.type==='first_turn_team_offense')return 'Lượt chính đầu vòng';if(recipe.effect?.type==='faction_loadout')return ({turn:'Cuối lượt',round:'Cuối vòng'})[recipe.effect.mpRestore?.clock]??'Luôn hoạt động';if(recipe.effect?.type==='moonlight_follow_up')return 'Xóa buff: 1 lần / vòng / đội';if(recipe.effect?.type==='shield_team_resilience')return 'Luôn hoạt động';if(recipe.oncePerTeamRound)return '1 lần / vòng / đội';if(['counter_critical_damage','critical_chance','shielded_offense','crit_tradeoff','element_critical_damage','moonlit_offense','moonlit_vitality','moonlit_recovery','moonlit_protection','moonlit_blessing_damage','paid_mp_damage','skill_shield_boost','skill_heal_boost','full_hp_offense','low_hp_offense'].includes(recipe.effect?.type))return 'Luôn hoạt động';return ['soul_creation_mp','soul_spend_damage'].includes(recipe.effect?.type)||recipe.hook==='base_stats'?'Luôn hoạt động':recipe.oncePerEncounter?'1 lần / trận':recipe.oncePerRound?'1 lần / vòng':recipe.cooldownRounds?`${recipe.cooldownRounds} vòng`:'Không hồi chiêu';}
export const BELLHAVEN_ENDINGS=['bh.read.foam','bh.read.shore'];
export const BLAIR_NORMAL_END='blair.end';
export function gearRecipeRequirement(content,recipe){
 if(recipe.requires?.anyStoryFlag)return 'Hoàn thành một trong hai kết thúc của vụ Bellhaven trong Hồ sơ Blair.';
 if(recipe.requires?.storyFlag===BLAIR_NORMAL_END)return 'Hoàn thành kết thường của vụ Lọ Lem trong Hồ sơ Blair.';
 if(recipe.requires?.anyBounty)return 'Chiến thắng một Truy Nã bất kỳ để mở.';
 if(recipe.requires?.trialScore)return 'Đạt 12 điểm tại '+content.encounters[recipe.requires.trialScore.encounterId].name+' để mở.';
 return recipe.requires?.firstClear?'Hoàn thành '+(content.encounters[recipe.requires.firstClear]?.name??'nhiệm vụ yêu cầu')+' để mở.':recipe.requires?.storyFlag?'Hoàn thành vĩ thanh Arthur để mở công thức.':'Công thức đã sẵn sàng.';
}
export function gearRecipeSource(recipe){
 if(recipe.requires?.anyStoryFlag)return '/chronicles/blair?book=bellhaven';
 if(recipe.requires?.storyFlag===BLAIR_NORMAL_END)return '/chronicles/blair?book=cinderella';
 if(recipe.requires?.anyBounty)return '/quests?tab=bounty';
 if(recipe.requires?.trialScore){const id=recipe.requires.trialScore.encounterId;return id.startsWith('imprisoned_')?'/chronicles/imprisoned/'+id.slice('imprisoned_'.length):'/chronicles/unrecorded/'+id.replace('song_','');}
 const id=recipe.requires?.firstClear;
 return id?'/quests?tab='+(id.startsWith('north_')?'north':id.startsWith('east_')?'east':'bounty')+'&selected='+id:'/stories/epilogue';
}
