// Pure, data-driven Trấn Phái adapters. No battle state is mutated here.
export const SPECIAL_EXCLUSIVE_TYPES=['skill_mp_multiplier','skill_extra_effects','skill_cooldown_reduction','skill_cooldown_multiplier','skill_buff_upgrade','mode_bound_status','skill_stat_bonus','ally_exposure_self_buff','defend_adjacent_support','brace_chance','resource_skill_stat','resource_stat_status','after_skill_shield','heal_threshold','defend_recovery','skill_status_strength','skill_extra_buff','after_skill_mp','skill_speed_damage','shield_break_mp','automatic_damage_mp','team_tag_power','ward_shield','heal_buff_count','extra_payment_stat','team_mp_magic_guard','marked_ally_ratio','native_passive_override','skill_hp_difference_stat','skill_status_override','enemy_status_self_buff','resource_skill_penetration','resource_chance_bonus','mode_mp_discount','mode_stat_boost','resource_keep_chance','end_round_shielded_mp','on_revive_reset_cooldown','shielded_team_guard','skill_on_hit_dispel','initial_cooldown_zero','exposure_stack_bonus','soul_create_team_base_stat','starting_basic_resource_chance','critical_chance_bonus','critical_damage_bonus','mode_base_stat_bonus','round_team_resource_status','attack_status_upgrade','extra_turn_cooldown_reduction','missing_hp_critical','low_mp_refill','mode_skill_resource','full_spend_critical','mode_guaranteed_critical','skill_heal_regen','spent_resource_critical','team_spent_resource_critical','shield_hit_repeat','weakness_team_mp','mortgage_critical','team_spend_hit_bonus','enemy_count_stat_boost','team_spend_kill_repeat','mode_critical_bonus','skill_critical_damage','round_base_guard_growth','extra_turn_critical_status','skill_current_mp_cost','mode_entry_team_resource','turn_team_resource_mp','follow_up_hit_status','previous_round_spend_critical_damage'];
export function specialPassives(actor,type){const p=actor?.exclusiveGear?.template?.passive;return (p?.type==='bundle'?p.effects:p?[p]:[]).filter(p=>!type||p.type===type);}
export const hasLiveStatus=(actor,id)=>actor?.statuses?.some(s=>s.id===id&&(s.remaining==null||s.remaining>0))??false;
export function validateSpecialPassive(p,content){
 if(!SPECIAL_EXCLUSIVE_TYPES.includes(p.type)||!p.name?.trim()||!p.description?.trim())return false;
 if(p.abilityIds!==undefined&&(!Array.isArray(p.abilityIds)||!p.abilityIds.length||p.abilityIds.some(id=>!content.abilities[id])))return false;
 for(const key of ['statusId','requiresStatus'])if(p[key]!==undefined&&!content.statuses[p[key]])return false;
 if(p.stat!==undefined&&!['attack','magic','defense','resistance','speed'].includes(p.stat))return false;
 for(const key of ['ratio','bonusChance','atStat','duration','amount','threshold','hpRatio','extraDuration','mpMultiplier','fullTeamPenetration','atMp','cap','stacks'])if(p[key]!==undefined&&(!Number.isFinite(p[key])||p[key]<=0))return false;
 const required={
  skill_cooldown_multiplier:['abilityIds','ratio'],skill_buff_upgrade:['abilityIds','statusId','replacementStatusId','duration'],
  mode_bound_status:['modeId','statusId'],
  team_spend_hit_bonus:['abilityIds','amount'],enemy_count_stat_boost:['stat','ratio'],team_spend_kill_repeat:['abilityIds'],
  mode_critical_bonus:['modeId','chanceRatio','damageRatio'],skill_critical_damage:['abilityIds','ratio'],
  round_base_guard_growth:['initial','amount','maxStacks'],extra_turn_critical_status:['statusId'],
  skill_current_mp_cost:['abilityIds','ratio'],mode_entry_team_resource:['modeId','teamResourceId','amount'],
  turn_team_resource_mp:['teamResourceId','amount','ratio'],follow_up_hit_status:['statusId','duration'],
  previous_round_spend_critical_damage:['statusId','ratio','maximum'],
  low_mp_refill:['threshold','cooldownRounds'],mode_skill_resource:['abilityIds','modeId','resourceId','amount'],
  full_spend_critical:['abilityIds','teamResourceId','minimum','damageBonus'],mode_guaranteed_critical:['modeId'],
  skill_heal_regen:['healMultiplier','mpRatio'],spent_resource_critical:['teamResourceId','ratio'],
  team_spent_resource_critical:['teamResourceId','ratio'],shield_hit_repeat:['abilityIds','ratio'],
  weakness_team_mp:['ratio'],mortgage_critical:['ratio'],attack_status_upgrade:['ratio'],extra_turn_cooldown_reduction:['abilityIds','amount'],missing_hp_critical:['chanceRatio','damageRatio'],skill_mp_multiplier:['abilityIds','mpMultiplier'],critical_damage_bonus:['ratio'],critical_chance_bonus:['ratio'],mode_base_stat_bonus:['modeId','stat','amount','modeSummary'],round_team_resource_status:['teamResourceId','amount','statusId','duration','baseStatModifiers'],skill_extra_effects:['abilityIds','effects'],skill_cooldown_reduction:['abilityIds','amount'],skill_stat_bonus:['abilityIds','stat','ratio'],starting_basic_resource_chance:['resourceId','initial','amount','stat','atStat','cap'],ally_exposure_self_buff:['statusId'],defend_adjacent_support:["ratio","statusId","duration"],brace_chance:['statusId','stat','atStat','bonusChance','resourceId'],resource_skill_stat:['resourceId','stat','ratio'],resource_stat_status:['resourceId','statusId','duration'],after_skill_shield:['abilityIds','target','stat','ratio'],heal_threshold:['threshold','stat','ratio'],defend_recovery:['resourceId','amount','hpRatio'],skill_status_strength:['abilityIds','statusId','ratio','extraDuration','mpMultiplier'],skill_extra_buff:['abilityIds','statusId','duration','rankGrowth'],after_skill_mp:['abilityIds','amount'],skill_speed_damage:['abilityIds','requiresStatus','ratio'],shield_break_mp:['amount','oncePerRound'],automatic_damage_mp:['abilityIds','amount','oncePerRound'],team_tag_power:['tag','modifiers','fullTeamPenetration'],ward_shield:['stat','ratio'],heal_buff_count:['abilityIds','statusId','stat','ratio'],extra_payment_stat:['stat','ratio'],team_mp_magic_guard:['atMp','cap'],marked_ally_ratio:['statusId','stacks','ratio'],native_passive_override:['passiveType','changes'],skill_hp_difference_stat:['stat','ratio','cap'],skill_status_override:['abilityIds','statusId','modifiers'],enemy_status_self_buff:['statusKind','statusId','duration'],resource_skill_penetration:['abilityIds','resourceId','damageType','ratio'],resource_chance_bonus:['resourceId','chance','failureStep','amount'],mode_mp_discount:['modeId','ratio'],mode_stat_boost:['modeId','stat','ratio'],resource_keep_chance:['abilityIds','resourceId','stat','atStat'],end_round_shielded_mp:['ratio'],on_revive_reset_cooldown:['abilityIds'],shielded_team_guard:['ratio'],skill_on_hit_dispel:['abilityIds','count'],initial_cooldown_zero:['abilityIds'],exposure_stack_bonus:['abilityIds','amount'],soul_create_team_base_stat:['amount','stats','maxStacks']};
 if(required[p.type].some(key=>p[key]===undefined))return false;
 if(['duration','amount','extraDuration','stacks'].some(key=>p[key]!==undefined&&!Number.isSafeInteger(p[key])))return false;
 if(['team_spend_hit_bonus','team_spend_kill_repeat'].includes(p.type)&&p.abilityIds.some(id=>!content.abilities[id].cost?.preferTeamResource))return false;
 if(p.type==='team_spend_hit_bonus'&&p.abilityIds.some(id=>!content.abilities[id].effects.some(effect=>effect.hitsWhenTeamSpent)))return false;
 if(['mode_critical_bonus','mode_entry_team_resource'].includes(p.type)&&!Object.values(content.characters).some(actor=>actor.combatModes?.[p.modeId]&&(!p.teamResourceId||actor.teamResources?.[p.teamResourceId])))return false;
 if(p.type==='mode_critical_bonus'&&(!(p.chanceRatio>0&&p.chanceRatio<=1)||!(p.damageRatio>=0&&p.damageRatio<=1)))return false;
 if(p.type==='round_base_guard_growth'&&(!Number.isSafeInteger(p.initial)||p.initial<1||!Number.isSafeInteger(p.maxStacks)||p.maxStacks<1))return false;
 if(p.type==='extra_turn_critical_status'&&(content.statuses[p.statusId]?.kind!=='buff'||content.statuses[p.statusId]?.durationClock!=='round'))return false;
 if(p.type==='previous_round_spend_critical_damage'&&(content.statuses[p.statusId]?.kind!=='buff'||content.statuses[p.statusId]?.durationClock!=='round'||!(p.maximum>=p.ratio&&p.maximum<=1)))return false;
 if(p.type==='follow_up_hit_status'&&content.statuses[p.statusId]?.kind!=='debuff')return false;
 if(p.type==='skill_current_mp_cost'&&(p.ratio>=1||p.abilityIds.some(id=>!content.abilities[id].cost?.teamResource)))return false;
 if(p.type==='turn_team_resource_mp'&&(p.ratio>1||!Object.values(content.characters).some(actor=>actor.teamResources?.[p.teamResourceId])))return false;
 if(p.type==='skill_mp_multiplier'&&(p.mpMultiplier>1||p.abilityIds.some(id=>!(content.abilities[id]?.cost?.mp>0))))return false;
 if(p.type==='skill_extra_effects'){
  if(!Array.isArray(p.effects)||!p.effects.length||p.effects.length>6)return false;
  for(const e of p.effects){
   if(!e||!['status','grant_extra_turn'].includes(e.type)||e.to!==undefined&&!['self','all_allies'].includes(e.to))return false;
   const keys=e.type==='status'?['type','status','duration','to','selectAlly']:['type','to','selectAlly'];
   if(Object.keys(e).some(k=>!keys.includes(k)))return false;
   if(e.selectAlly&&(e.to!==undefined||!e.selectAlly.preferTag||e.selectAlly.excludeSelf!==true||e.selectAlly.requireTag!==true||Object.keys(e.selectAlly).some(k=>!['preferTag','excludeSelf','requireTag'].includes(k))||!Object.values(content.characters).some(a=>a.tags?.includes(e.selectAlly.preferTag))))return false;
   if(e.type==='status'&&(content.statuses[e.status]?.kind!=='buff'||(e.duration===undefined?!content.statuses[e.status]?.persistent:!Number.isSafeInteger(e.duration)||e.duration<1||e.duration>20)))return false;
  }
 }
 if(p.pveOnly!==undefined&&(p.pveOnly!==true||!['skill_extra_effects','skill_cooldown_multiplier'].includes(p.type)))return false;
 if(p.type==='skill_cooldown_multiplier'&&(p.ratio>=1||p.abilityIds.some(id=>!(content.abilities[id].cooldown>0))))return false;
 if(p.type==='skill_buff_upgrade'&&(p.duration>20||content.statuses[p.statusId]?.kind!=='buff'||
    content.statuses[p.replacementStatusId]?.kind!=='buff'||
    p.abilityIds.some(id=>!content.abilities[id].effects.some(e=>e.type==='status'&&e.status===p.statusId))))return false;
 if(p.type==='mode_bound_status'&&(!content.statuses[p.statusId]?.criticalScaling||
    !Object.values(content.characters).some(actor=>actor.combatModes?.[p.modeId])))return false;
 if(p.type==='skill_cooldown_reduction'&&(p.amount>10||p.abilityIds.some(id=>!content.abilities[id].cooldown)))return false;
 if(p.type==='attack_status_upgrade'&&p.ratio!==2)return false;
 if(p.type==='extra_turn_cooldown_reduction'&&(p.amount<1||p.amount>10||p.abilityIds.some(id=>!content.abilities[id].effects.some(e=>e.type==='grant_extra_turn'))))return false;
 if(p.type==='missing_hp_critical'&&(!(p.chanceRatio>0&&p.chanceRatio<=1)||!(p.damageRatio>0&&p.damageRatio<=2)))return false;
 if(p.type==='critical_chance_bonus'&&p.ratio>1)return false;
 if(p.type==='critical_damage_bonus'&&p.ratio>10)return false;
 if(p.type==='mode_base_stat_bonus'&&(!Object.values(content.characters).some(a=>a.combatModes?.[p.modeId])||p.amount>100||!p.modeSummary?.trim()))return false;
 if(p.type==='round_team_resource_status'&&(!Object.values(content.characters).some(a=>a.teamResources?.[p.teamResourceId])||p.amount>99||p.duration!==1||content.statuses[p.statusId]?.kind!=='buff'||content.statuses[p.statusId]?.durationClock!=='round'||!p.baseStatModifiers||Array.isArray(p.baseStatModifiers)||!Object.keys(p.baseStatModifiers).length||Object.entries(p.baseStatModifiers).some(([k,n])=>!['attack','magic','defense','resistance','speed'].includes(k)||!Number.isFinite(n)||n<=0||n>100)))return false;
 if(p.type==='skill_stat_bonus'&&p.ratio>1)return false;
 if(p.type==='starting_basic_resource_chance'&&(!Number.isSafeInteger(p.initial)||p.initial<1||p.amount!==1||p.cap>1))return false;
 if(p.type==='ally_exposure_self_buff'&&(content.statuses[p.statusId]?.kind!=='buff'||!content.statuses[p.statusId]?.persistent||!content.statuses[p.statusId]?.maxStacks))return false;
 if(p.type==='exposure_stack_bonus'&&(p.amount<1||p.amount>3))return false;
 if(p.type==='soul_create_team_base_stat'&&(!Array.isArray(p.stats)||!p.stats.length||p.stats.some(stat=>!['defense','resistance'].includes(stat))||!Number.isSafeInteger(p.maxStacks)||p.maxStacks<1||p.maxStacks>3))return false;
 if(['threshold','hpRatio','bonusChance','fullTeamPenetration','cap'].some(key=>p[key]!==undefined&&p[key]>1))return false;
 if(p.resourceId!==undefined&&(typeof p.resourceId!=='string'||!Object.values(content.characters).some(c=>c.resources?.[p.resourceId])))return false;
 if(p.tag!==undefined&&!Object.values(content.characters).some(c=>c.tags?.includes(p.tag)))return false;
 if(p.type==='after_skill_shield'&&!['self','lowest_hp_ally','all_allies'].includes(p.target))return false;
 if(p.type==='after_skill_shield'&&p.rankGrowth!==undefined&&typeof p.rankGrowth!=='boolean')return false;
 if(p.type==='shielded_team_guard'&&p.ratio>1)return false;
 if(p.type==='skill_on_hit_dispel'&&(!Number.isInteger(p.count)||p.count<1||p.count>3))return false;
 if(p.type==='skill_extra_buff'&&p.rankGrowth!=='stat_buff')return false;
 if(p.type==='team_tag_power'&&(!p.modifiers||Object.entries(p.modifiers).some(([key,n])=>!['attack','magic','defense','resistance'].includes(key)||!Number.isFinite(n)||n<=0)))return false;
 if(['shield_break_mp','automatic_damage_mp'].includes(p.type)&&p.oncePerRound!==true)return false;
 if(p.type==='low_mp_refill'&&(!(p.threshold>0&&p.threshold<1)||!Number.isSafeInteger(p.cooldownRounds)||p.cooldownRounds<1||p.cooldownRounds>20))return false;
 if(['mode_skill_resource','mode_guaranteed_critical'].includes(p.type)&&!Object.values(content.characters).some(a=>a.combatModes?.[p.modeId]&&(p.type!=='mode_skill_resource'||a.resources?.[p.resourceId]&&p.abilityIds.every(id=>a.abilities.includes(id)))))return false;
 if(['full_spend_critical','spent_resource_critical','team_spent_resource_critical'].includes(p.type)){
  const definition=Object.values(content.characters).map(a=>a.teamResources?.[p.teamResourceId]).find(Boolean);
  if(!definition)return false;
  if(p.type==='full_spend_critical'&&(!Number.isSafeInteger(p.minimum)||p.minimum<1||p.minimum>definition.max||!(p.damageBonus>0&&p.damageBonus<=1)||p.abilityIds.some(id=>content.abilities[id].cost?.teamResource?.id!==p.teamResourceId)))return false;
 }
 if(['spent_resource_critical','team_spent_resource_critical','shield_hit_repeat','weakness_team_mp','mortgage_critical'].includes(p.type)&&p.ratio>1)return false;
 if(p.type==='shield_hit_repeat'&&p.abilityIds.some(id=>!content.abilities[id].effects.some(e=>e.type==='damage')))return false;
 if(p.type==='skill_heal_regen'&&(!(p.healMultiplier>=1&&p.healMultiplier<=3)||!(p.mpRatio>0&&p.mpRatio<=1)))return false;
 if(p.type==='resource_stat_status'&&p.baseStatPerStack!==undefined){
  const status=content.statuses[p.statusId];
  if(status?.kind!=='buff'||status.durationClock!=='main_turn'||!(status.maxStacks>1)||!Object.keys(p.baseStatPerStack).length||Object.entries(p.baseStatPerStack).some(([key,n])=>!['attack','magic','defense','resistance','speed'].includes(key)||!Number.isFinite(n)||n<=0||n>100))return false;
 }
 if(p.type==='native_passive_override'){
  if(p.passiveType==='water_ally_mp'){
   const change=p.changes;
   return change?.countsSelf===true&&Number.isSafeInteger(change.waterBaseMagic)&&change.waterBaseMagic>0&&
    change.waterBaseMagic<=100&&Boolean(change.description?.trim())&&
    Object.keys(change).every(key=>['countsSelf','waterBaseMagic','description'].includes(key));
  }
  const alternatives={
   mode_support_charge:['amount',n=>Number.isSafeInteger(n)&&n>1&&n<=6],
   element_ally_charge:['elementMatch',mode=>mode==='any'],
   base_speed_physical_guard:['protectsMagic',value=>value===true],
   enemy_support_counter:['cooldownRounds',n=>Number.isSafeInteger(n)&&n>=1&&n<=10],
   life_mortgage_pact:['damageBonus',n=>Number.isFinite(n)&&n>0&&n<=1],
  };
  const alternative=alternatives[p.passiveType];
  if(alternative){
   const [key,valid]=alternative;
   return Boolean(p.changes&&!Array.isArray(p.changes)&&Object.keys(p.changes).every(k=>k===key||k==='description')&&valid(p.changes[key])&&p.changes.description?.trim()&&Object.values(content.characters).some(a=>a.passive?.type===p.passiveType));
  }
  if(!['dot_potency_bonus','stat_conversion','resource_stat_boost','formation_stance'].includes(p.passiveType)||!p.changes||Array.isArray(p.changes))return false;
  const keys=Object.keys(p.changes);if(!keys.length||keys.some(k=>!(p.passiveType==='formation_stance'?['odd','even','description']:p.passiveType==='stat_conversion'?['ratio','cap','description']:['ratio','description']).includes(k)))return false;
  if(p.passiveType==='formation_stance'){if(['odd','even'].some(k=>!p.changes[k]?.name?.trim()||!p.changes[k].modifiers||!Object.keys(p.changes[k].modifiers).length||Object.entries(p.changes[k].modifiers).some(([s,n])=>!['attack','magic','defense','resistance','speed'].includes(s)||!Number.isFinite(n)||n<=0||n>1)))return false;}
  else if(!Number.isFinite(p.changes.ratio)||p.changes.ratio<=0||p.changes.ratio>1)return false;
  if(p.changes.cap!==undefined&&(!Number.isFinite(p.changes.cap)||p.changes.cap<=0))return false;
  if(p.changes.description!==undefined&&!p.changes.description?.trim())return false;
 }
 if(p.type==='skill_hp_difference_stat'&&(p.stat!=='attack'||p.ratio>2))return false;
 if(p.type==='skill_status_override'&&(!p.modifiers||!Object.keys(p.modifiers).length||Object.entries(p.modifiers).some(([k,n])=>!['attack','magic','defense','resistance','speed'].includes(k)||!Number.isFinite(n)||n>=0||n< -1)))return false;
 if(p.type==='enemy_status_self_buff'&&(!['buff','debuff'].includes(p.statusKind)||content.statuses[p.statusId]?.kind!=='buff'||!content.statuses[p.statusId]?.maxStacks))return false;
 if(p.type==='resource_skill_penetration'&&(!['physical','magical'].includes(p.damageType)||p.ratio>1||p.abilityIds.some(id=>![content.abilities[id].cost?.resource?.id,content.abilities[id].cost?.preferResource?.id].includes(p.resourceId))))return false;
 if(p.type==='resource_chance_bonus'&&(!Number.isFinite(p.chance)||p.chance<=0||p.chance>1||!Number.isFinite(p.failureStep)||p.failureStep<=0||p.failureStep>1||p.amount!==1))return false;
 if(p.type==='mode_mp_discount'&&(!Object.values(content.characters).some(a=>a.combatModes?.[p.modeId])||p.ratio>=1||!p.modeSummary?.trim()))return false;
 if(p.type==='mode_stat_boost'&&(!Object.values(content.characters).some(a=>a.combatModes?.[p.modeId])||p.ratio>=1))return false;
 if(p.type==='resource_keep_chance'&&(p.abilityIds.some(id=>content.abilities[id].cost?.resource?.id!==p.resourceId)||p.cap!==undefined&&(p.cap<=0||p.cap>1)))return false;
 return true;
}
export function specialMpMultiplier(actor,skillId){return specialPassives(actor).filter(p=>['skill_status_strength','skill_mp_multiplier'].includes(p.type)&&p.abilityIds.includes(skillId)).reduce((n,p)=>n*p.mpMultiplier,1);}
export function applySpecialSkillModifiers(content,actor,skill,statFactor){
 for(const p of specialPassives(actor)){
  if(p.pveOnly&&actor.pvpCombat)continue;
  if(p.type==='mode_entry_team_resource'){
   const entry=skill.effects.findIndex(effect=>effect.type==='enter_mode'&&effect.mode===p.modeId);
   if(entry>=0)skill.effects.splice(entry+1,0,{type:'team_resource',resource:p.teamResourceId,amount:p.amount});
  }
  if(!p.abilityIds?.includes(skill.id))continue;
  if(p.type==='team_spend_hit_bonus')skill.effects=skill.effects.map(effect=>effect.hitsWhenTeamSpent?{...effect,hitsWhenTeamSpent:{...effect.hitsWhenTeamSpent,hits:effect.hitsWhenTeamSpent.hits+p.amount}}:effect);
  if(p.type==='skill_current_mp_cost')skill.cost={currentMp:{ratio:p.ratio}};
  if(p.type==='skill_extra_effects')skill.effects.push(...structuredClone(p.effects));
  if(p.type==='skill_cooldown_reduction')skill.cooldown=Math.max(0,(skill.cooldown??0)-p.amount);
  if(p.type==='skill_cooldown_multiplier')skill.cooldown=Math.ceil((skill.cooldown??0)*p.ratio);
  if(p.type==='skill_buff_upgrade')skill.effects=skill.effects.map(effect=>
   effect.type==='status'&&effect.status===p.statusId?{...effect,status:p.replacementStatusId,duration:p.duration,
    appliedModifiers:{...content.statuses[p.replacementStatusId].modifiers,...effect.appliedModifiers}}:effect);
  if(p.type==='skill_status_override')skill.effects=skill.effects.map(e=>e.status===p.statusId?{...e,appliedModifiers:{...p.modifiers}}:e);
  if(p.type==='exposure_stack_bonus'&&p.abilityIds.includes(skill.id))skill.effects=skill.effects.map(e=>e.onHitStatus?{...e,onHitStatus:{...e.onHitStatus,stacks:(e.onHitStatus.stacks??1)+p.amount,...(e.onHitStatus.primaryStacks!==undefined?{primaryStacks:e.onHitStatus.primaryStacks+p.amount}:{})}}:e);
  if(p.type==='skill_status_strength')skill.effects=skill.effects.map(effect=>effect.status===p.statusId?{...effect,duration:effect.duration+p.extraDuration,appliedModifiers:Object.fromEntries(Object.entries(content.statuses[effect.status].modifiers??{}).map(([k,n])=>[k,n*p.ratio]))}:effect);
  if(p.type==='skill_extra_buff')skill.effects.push({type:'status',status:p.statusId,duration:p.duration,appliedModifiers:Object.fromEntries(Object.entries(content.statuses[p.statusId].modifiers).map(([k,n])=>[k,n*statFactor]))});
 }
 return skill;
}
export function specialSkillStatBonuses(actor,skill,{spentResource,spent=0,fullExtraPayment=false}={}){
 const result={};for(const p of specialPassives(actor)){
  if(p.type==='skill_stat_bonus'&&p.abilityIds.includes(skill.id))result[p.stat]=(result[p.stat]??0)+p.ratio;
  if(p.type==='resource_skill_stat'&&spent>0&&spentResource===p.resourceId||p.type==='extra_payment_stat'&&fullExtraPayment)result[p.stat]=(result[p.stat]??0)+p.ratio;
 }return result;
}

export function applyNativeExclusiveUpgrades(actor){
 for(const p of specialPassives(actor)){
  if(p.type==='native_passive_override'&&actor.passive?.type===p.passiveType)actor.passive={...actor.passive,...structuredClone(p.changes)};
  if(p.type==='mode_base_stat_bonus'&&actor.combatModes?.[p.modeId]){const mode=actor.combatModes[p.modeId];mode.baseStatBonuses={...mode.baseStatBonuses,[p.stat]:(mode.baseStatBonuses?.[p.stat]??0)+p.amount};mode.summary=p.modeSummary;}
  if(p.type==='mode_bound_status'&&actor.combatModes?.[p.modeId]){
   const mode=actor.combatModes[p.modeId];
   mode.boundStatuses=[...new Set([...(mode.boundStatuses??[]),p.statusId])];
  }
  if(p.type==='mode_mp_discount'&&actor.combatModes?.[p.modeId]){const mode=actor.combatModes[p.modeId];mode.mpCostReduction=p.ratio;mode.summary=p.modeSummary;}
 }
}
export function specialHitStatBonus(actor,target,context,key){
 if(context.reaction||context.automatic||!context.skill||context.skill.id.startsWith('$')||context.skill.activation==='passive')return 0;
 return specialPassives(actor,'skill_hp_difference_stat').filter(p=>p.stat===key).reduce((sum,p)=>sum+Math.min(p.cap,p.ratio*Math.abs(actor.hp/actor.stats.maxHp-target.hp/target.stats.maxHp)),0);
}
export function specialResourcePenetration(actor,skillId,effect,spent){
 return specialPassives(actor,'resource_skill_penetration').filter(p=>p.abilityIds.includes(skillId)&&p.damageType===effect.damageType).reduce((sum,p)=>sum+p.ratio*spent,0);
}
export function specialResourceKeepChance(actor,skillId,resourceId,baseStat){
 const p=specialPassives(actor,'resource_keep_chance').find(p=>p.abilityIds.includes(skillId)&&p.resourceId===resourceId);
 if(!p)return null;
 const cap=p.cap??1;
 return {passive:p,chance:Math.min(cap,Math.max(0,baseStat(p.stat))/p.atStat*cap)};
}
