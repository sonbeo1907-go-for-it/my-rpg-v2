import {eligibleSecondaryAlly} from './witch-cycle.js';
import {livePerformanceStage} from './performance-stage.js';
import {boundAlly} from './turn-delegation.js';
import {lifeDebt} from './life-debt.js';
import {resolveRankedAbility,resolveBattleAbility} from './skill-resolver.js';
import {activeStatuses} from './status-state.js';
import {defaultFormulaEdit,activeFormula,editedFormulaEntries,formulaCounts} from './formula-field.js';
import {commandAbilityIds} from './combat-modes.js';
import {battleStat,battleMaxMp,statusModifier} from './stat-values.js';
import {AUTO_TACTICS,normalizeAutoTactic} from './auto-tactics.js';
import {isAlive} from './actor-life.js';
import {softCapValue} from './pvp-damage.js';
import {isOnlyNormalDamage} from './damage-kind.js';
import {moonlightDamageEffect} from './moonlight-blessings.js';
import {criticalChance,criticalDamageMultiplier} from './critical.js';
import {mpCost,paidMpDamageEffect} from './conditional-combat.js';
const GENERIC={healBelow:.45,reserveMpRatio:.15,setupAbilities:[],burstAbilities:[],skillBias:{}};
export function arenaAiProfile(b,actor){return b.content.pvpAiProfiles?.[actor.characterId??actor.definitionId]??GENERIC;}
export function validatePvpAi(content){const errors=[];for(const[id,p]of Object.entries(content.pvpAiProfiles??{})){
 const c=content.characters[id];if(!c||id==='monica'||p.id!==id||!Number.isFinite(p.healBelow)||p.healBelow<=0||p.healBelow>1||!Number.isFinite(p.reserveMpRatio)||p.reserveMpRatio<0||p.reserveMpRatio>1){errors.push('PvP AI: invalid profile '+id);continue;}
 const skills=new Set([...c.abilities,...Object.values(content.upgrades).filter(u=>u.characterId===id).flatMap(u=>u.changes.flatMap(x=>[x.ability,x.to].filter(Boolean)))]);
 for(const key of ['setupAbilities','burstAbilities'])if(!Array.isArray(p[key])||p[key].some(x=>!skills.has(x)))errors.push('PvP AI: invalid ability list '+id);
 if(!p.skillBias||Object.entries(p.skillBias).some(([key,n])=>!skills.has(key)||!Number.isFinite(n)||Math.abs(n)>100))errors.push('PvP AI: invalid bias '+id);
 }return errors;}
function bestEdit(b,a,skill){
 const field=activeFormula(b,a);if(!field)return null;
 const edits=[];for(let i=0;i<field.entries.length;i++){for(let j=i+1;j<field.entries.length;j++)edits.push({kind:'swap',left:i,right:j});for(const tag of ['lead','break','strike'])if(field.entries[i].tag!==tag)edits.push({kind:'rewrite',index:i,tag});}
 const score=f=>{const x=formulaCounts(b.content,a,f);return x.correct*10+x.contributors;},before=score(field);
 const best=edits.map(edit=>({edit,score:score({...field,entries:editedFormulaEntries(field,edit,a,skill)})})).sort((x,y)=>y.score-x.score)[0];
 return best&&best.score>before?best.edit:null;
}
function threat(b,target,io){
 let maximum=0;
 for(const enemy of b.actors.filter(a=>a.team!==target.team&&isAlive(a)))for(const id of enemy.abilities){const rawSkill=b.content.abilities[id];if(!rawSkill||rawSkill.activation==='passive')continue;const s=resolveRankedAbility(b.content,enemy,rawSkill);if(!io.abilityAvailability(b,enemy,s).ok)continue;
 const paidMp=s.cost?.currentMp?mpCost(s,enemy,b):0;
 for(const effect of s.effects.filter(e=>e.type==='damage')){const e=paidMpDamageEffect(s,enemy,effect,paidMp),keys=e.scalingStats??[e.scalingStat??(e.damageType==='physical'?'attack':'magic')],power=keys.reduce((n,k)=>n+battleStat(b.content,enemy,k),0)/keys.length;
 const raw=Math.max(1,power*(e.primaryMultiplier??e.multiplier??1)*(e.rankDamageFactor??1)*(e.hits??1)-battleStat(b.content,target,e.damageType==='physical'?'defense':'resistance')*.55);
 maximum=Math.max(maximum,b.pvpRules?softCapValue(raw,b.pvpRules.softCaps.single):raw);
 }}return maximum;
}
function cheapScore(b,a,skill,t,p){
 let n=skill.id==='$defend'?(a.mp/battleMaxMp(b.content,a)<p.reserveMpRatio?40:0):skill.id==='$attack'?10:0;
 const paidMp=skill.cost?.currentMp?mpCost(skill,a,b):(skill.cost?.mp??0);
 for(const effect of skill.effects){
  const e=paidMpDamageEffect(skill,a,effect,paidMp);
  if(e.type==='damage')n+=20+(e.multiplier??1)*5+(1-t.hp/t.stats.maxHp)*20;
  if(e.type==='heal')n+=((1-t.hp/t.stats.maxHp)+lifeDebt(t)/t.stats.maxHp)*150;
  if(e.type==='shield')n+=t.shield===0?32:0;
  if(e.type==='bind_turns')n+=activeStatuses(t).some(s=>s.id===e.bindingId)?-50:55+Math.max(t.stats.attack,t.stats.magic)*.4;
  if(e.type==='status')n+=activeStatuses(t).some(s=>s.id===e.status)?-10:24;
  if(['enter_mode','prepare_mode','formula_field','summon_companion'].includes(e.type))n+=45;
  if(e.type==='grant_extra_turn')n+=25;
  if(e.type==='turn_order_field')n+=b.turnOrderField?.priorityTeam===a.team?0:60;
  if(e.type==='performance_stage')n+=livePerformanceStage(b,a)?-40:60;
 }
 return n+(p.skillBias[skill.id]??0)-paidMp*.1;
}
function damageAgainst(before,after,trial){
 if(!after)return before.hp+before.shield*.35;
 const hpLoss=before.trainingInfiniteHp&&trial
  ?trial.events.reduce((n,e)=>n+(e.type==='damage'&&e.targetId===before.id?e.amount:0),0)
  :Math.max(0,before.hp-after.hp);
 return hpLoss+Math.max(0,before.shield-after.shield)*.35;
}

function selfBuffEffect(skill,e,content){
 return e.type==='status'&&content.statuses[e.status]?.kind==='buff'&&
  (e.to==='self'||!e.to&&skill.target==='self');
}

function isSelfPreparation(skill,content){
 return skill.effects.some(e=>e.type==='enter_mode'||selfBuffEffect(skill,e,content));
}

function bestAttackOption(b,actor,io){
 let best=null;
 for(const id of commandAbilityIds(actor)){
  const raw=id==='$attack'?io.basicAbility(actor):b.content.abilities[id];
  if(!raw||raw.activation==='passive')continue;
  const skill=resolveBattleAbility(b,actor,raw);
  if(!skill.effects.some(e=>e.type==='damage')||!io.abilityAvailability(b,actor,skill).ok)continue;
  const paidMp=skill.cost?.currentMp?mpCost(skill,actor,b):0;
  const pressure=skill.effects.reduce((total,e)=>{
   if(e.type!=='damage')return total;
   const hit=moonlightDamageEffect(b,actor,paidMpDamageEffect(skill,actor,e,paidMp),{skillId:skill.id});
   const stats=hit.scalingStats??[hit.scalingStat??(hit.damageType==='physical'?'attack':'magic')];
   const power=stats.reduce((sum,key)=>sum+battleStat(b.content,actor,key),0)/stats.length;
   const school=hit.damageType==='physical'?'damageBonusPhysical':'damageBonusMagical';
   const amp=statusModifier(b.content,actor,'damageBonus')+statusModifier(b.content,actor,school);
   const crit=isOnlyNormalDamage(hit)
    ?1+criticalChance(actor,false,b.content)*(criticalDamageMultiplier(actor,b.content,hit)-1)
    :1;
   return total+power*(hit.primaryMultiplier??hit.multiplier??1)*(hit.rankDamageFactor??1)*(hit.hits??1)*Math.max(.1,1+amp)*crit;
  },0);
  if(pressure>(best?.pressure??0))best={skill,pressure};
 }
 return best;
}

function canProjectAttack(b,actor,command,io){
 if(!commandAbilityIds(actor).includes(command.abilityId))return false;
 const raw=command.abilityId==='$attack'?io.basicAbility(actor):b.content.abilities[command.abilityId];
 const skill=resolveBattleAbility(b,actor,raw);
 return io.abilityAvailability(b,actor,skill).ok&&
  io.targetsFor(b,actor,skill).some(target=>target.id===command.targetId);
}

function candidateDamage(b,trial,team){
 return b.actors.filter(x=>x.team!==team)
  .reduce((sum,x)=>sum+damageAgainst(x,trial.actors.find(y=>y.id===x.id),trial),0);
}

function preparationTurns(b,actor,trial,prepared,skill){
 const extraTurn=b.phase!=='extra'&&trial.extraTurnGrants.has(actor.id)?1:0;
 const turnsLeft=state=>state.expiresAfterRound===undefined
  ?state.remaining??3
  :state.expiresAfterRound-b.round+extraTurn;
 const oldStatuses=activeStatuses(actor);
 const buffs=activeStatuses(prepared).filter(s=>skill.effects.some(e=>selfBuffEffect(skill,e,b.content)&&e.status===s.id));
 let turns=0;
 for(const buff of buffs){
  const old=oldStatuses.find(s=>s.id===buff.id);
  if(!old||turnsLeft(old)<=1||(buff.stacks??1)>(old.stacks??1)){
   turns=Math.max(turns,Math.min(turnsLeft(buff),buff.charges??3));
  }
 }
 const renewed=prepared.modeRenewalTier&&prepared.modeExpiresAfterRound>actor.modeExpiresAfterRound;
 if(prepared.activeMode&&(prepared.activeMode!==actor.activeMode||renewed)){
  const modeTurns=prepared.modeExpiresAfterRound===undefined
   ?prepared.modeTurnsRemaining??3
   :prepared.modeExpiresAfterRound-b.round+extraTurn;
  turns=Math.max(turns,modeTurns);
 }
 return Math.min(3,turns);
}

function scoreSelfPreparation(b,actor,setup,attack,io,tactic){
 const trial=setup.trial,prepared=trial.actors.find(x=>x.id===actor.id);
 const turns=preparationTurns(b,actor,trial,prepared,setup.skill);
 if(turns<=0||!isAlive(prepared))return;
 const reference=attack?.command;
 const alternate=bestAttackOption(trial,prepared,io);
 const commands=[];
 if(reference&&canProjectAttack(trial,prepared,reference,io))commands.push(reference);
 if(alternate&&(!commands.length||alternate.skill.id!==reference?.abilityId)){
  const targets=io.targetsFor(trial,prepared,alternate.skill);
  const target=targets.find(t=>t.id===reference?.targetId)??targets[0];
  const ally=alternate.skill.secondaryAllyTarget&&trial.actors.find(t=>eligibleSecondaryAlly(prepared,t,alternate.skill));
  if(target&&(!alternate.skill.secondaryAllyTarget||ally)){
   commands.push({actorId:actor.id,abilityId:alternate.skill.id,targetId:target.id,...(ally?{allyTargetId:ally.id}:{})});
  }
 }
 const projected=commands.reduce((best,cmd)=>{
  try{return Math.max(best,candidateDamage(trial,io.forecast(trial,cmd),actor.team));}
  catch{return best;}
 },0);
 let baseline=attack?.damage??0;
 // Near expiry, compare the renewed attack to turns that would lose the stance.
 if(actor.modeRenewalTier&&prepared.modeExpiresAfterRound>actor.modeExpiresAfterRound){
  const remaining=Math.max(0,actor.modeExpiresAfterRound-b.round);
  const exposedTurns=Math.max(0,turns-remaining);
  const factor=(1+actor.modeAppliedModifiers.attack)*(1+(actor.combatModes[actor.activeMode].damageAmplification??0));
  baseline*=1-(1-1/factor)*exposedTurns/turns;
 }
 const gain=projected-baseline;
 if(gain<=0)return;
 // Discount later turns, but give real setup more weight than a modest hit now.
 setup.score+=gain*[0,1,1.85,2.5][turns]*tactic.selfSetup;
 setup.reason='tự chuẩn bị để tăng sát thương';
}

function hasRole(actor,role){
 return actor.roleGroup===role||actor.secondaryRoleGroups?.includes(role);
}

function protectionValue(content,x,y,threat,healing,shield,ward,removed){
 const missingHp=1-x.hp/x.stats.maxHp;
 const usableShield=Math.min(shield,Math.max(0,threat*1.3-x.shield));
 const urgency=Math.min(1,threat/Math.max(1,x.hp+x.shield));
 const damageReduction=(actor)=>statusModifier(content,actor,'damageReduction')+
  statusModifier(content,actor,'directDamageReduction');
 const reduced=Math.max(0,damageReduction(y)-damageReduction(x))*threat;
 const armor=['defense','resistance'].reduce((sum,key)=>sum+Math.max(0,battleStat(content,y,key)-battleStat(content,x,key)),0);
 const control=removed.reduce((sum,s)=>sum+(content.statuses[s.id]?.skipTurn?55:18),0);
 return healing*(.65+missingHp)+usableShield*(.32+urgency*.42)+ward+reduced+Math.min(threat,armor*.8)+control;
}

function evaluate(b,trial,a,skill,p,threats,auto){
 const after=trial.actors.find(x=>x.id===a.id),allies=b.actors.filter(x=>x.team===a.team),enemies=b.actors.filter(x=>x.team!==a.team);
 if(enemies.every(x=>!isAlive(trial.actors.find(y=>y.id===x.id))))return {score:100000,reason:'kết thúc trận',urgent:true};
 let kills=0,damage=0,protection=0,rescues=0,loss=0,buffs=0,cleanses=0,debuffs=0,teamSetup=0;
 const tactic=auto?.tactic, newCasterMode=after.activeMode&&after.activeMode!==a.activeMode;
 for(const x of enemies){
  const y=trial.actors.find(t=>t.id===x.id);
  if(isAlive(x)&&!isAlive(y))kills++;
  damage+=damageAgainst(x,y,tactic?trial:undefined);
  if(!y)continue;
  const before=activeStatuses(x),after=activeStatuses(y);
  for(const status of after){
   const def=b.content.statuses[status.id];
   if(def?.kind!=='debuff'||before.some(old=>old.id===status.id&&(old.remaining??99)>1))continue;
   debuffs+=8;
   for(const [key,value] of Object.entries(status.appliedModifiers??def.modifiers??{})){
    const points=Math.max(0,-value)*90;
    if(tactic&&['attack','magic','criticalChanceBonus'].includes(key))protection+=points;
    else debuffs+=points;
   }
   if(tactic&&def.skipTurn)protection+=35;
  }
  debuffs+=before.filter(status=>b.content.statuses[status.id]?.kind==='buff'&&!after.some(old=>old.id===status.id)).length*24;
 }
 for(const x of allies){
  const y=trial.actors.find(t=>t.id===x.id);
  if(isAlive(x)&&!isAlive(y))loss+=3000;
  if(!y)continue;
  loss+=Math.max(0,x.hp-y.hp)*2;
  const healing=Math.max(0,y.hp-x.hp),shield=Math.max(0,y.shield-x.shield),fresh=activeStatuses(y).filter(s=>!activeStatuses(x).some(old=>old.id===s.id&&((old.remaining??99)>1||(old.charges??0)>0)));
  const ward=fresh.some(s=>b.content.statuses[s.id]?.effectImmunity)?20:0;
  const reduction=fresh.reduce((n,s)=>n+(b.content.statuses[s.id]?.modifiers?.damageReduction??0)*70,0);
  const removed=activeStatuses(x).filter(s=>b.content.statuses[s.id]?.kind==='debuff'&&!activeStatuses(y).some(v=>v.id===s.id));
  cleanses+=removed.length;
  const threat=threats[x.id]??0, debtPaid=Math.max(0,lifeDebt(x)-lifeDebt(y));
  if(tactic){
   const prevention=protectionValue(b.content,x,y,threat,healing,shield,ward,removed);
   const revived=!isAlive(x)&&isAlive(y);
   protection+=prevention+debtPaid+(revived?x.stats.maxHp*.6:0);
   if(revived||(isAlive(x)&&isAlive(y)&&prevention>0&&(
    healing>0&&x.hp/x.stats.maxHp<tactic.healBelow||
    x.hp+x.shield<threat*.85&&(y.hp+y.shield>x.hp+x.shield||prevention>threat*.12)||
    removed.some(s=>b.content.statuses[s.id]?.skipTurn)
   )))rescues++;
   if(auto.offensiveSupport&&x!==a&&isAlive(y)){
    const extra=trial.extraTurnGrants.has(x.id)&&!b.extraTurnGrants.has(x.id);
    if(fresh.length||removed.length||newCasterMode||extra||y.mp>x.mp){
     if(!auto.baselines.has(x.id))auto.baselines.set(x.id,bestAttackOption(b,x,auto.io)?.pressure??0);
     const before=auto.baselines.get(x.id), next=bestAttackOption(trial,y,auto.io)?.pressure??0;
     const soon=b.phase==='main'&&b.queue.slice(b.cursor+1).includes(x.id);
     teamSetup+=Math.max(0,next-before)*(soon?1.35:1)+(extra?next*.72:0);
    }
   }
  }else{
   protection+=healing*.8+debtPaid+shield*.28+ward+reduction;
   if(isAlive(x)&&(x.hp/x.stats.maxHp<p.healBelow||x.hp+x.shield<threat*.8)&&(healing+shield+ward+reduction>0||removed.length))rescues++;
  }
  for(const status of fresh.filter(s=>b.content.statuses[s.id]?.kind==='buff')){const def=b.content.statuses[status.id],mods=status.appliedModifiers??def.modifiers??{};if(def.flatMagicSkill){const eligible=x.abilities.some(id=>b.content.abilities[id]?.activation!=='passive'&&b.content.abilities[id]?.effects.some(e=>e.type==='damage'&&e.damageType==='magical'));buffs+=eligible?(status.flatSkillBonus??0)*2:-40;continue;}buffs+=Object.values(status.baseStatModifiers??{}).reduce((n,v)=>n+Math.max(0,v)*3,0);const focus=skill.target==='ally'&&skill.targetElement&&['physical_dps','magical_dps','fighter','sorcerer'].includes(x.roleGroup)?1.4:1;buffs+=focus*(12+Object.entries(mods).reduce((n,[key,v])=>n+Math.max(0,key==='attackMultiplier'?v-1:v)*(['damageBonus','damageBonusPhysical','damageBonusMagical','attackMultiplier'].includes(key)?100*(status.charges??def.damageUses??1):key==='maxMp'?40:90),0));}
 }
 const newMode=after.activeMode!==a.activeMode&&after.activeMode||after.pendingMode&&!a.pendingMode||after.formulaField&&!a.formulaField;
 const newCompanion=Object.keys(after.companionStates??{}).length>Object.keys(a.companionStates??{}).length;
 const newStage=!livePerformanceStage(b,a)&&livePerformanceStage(trial,after);
 const setup=p.setupAbilities.includes(skill.id)&&(newMode||newCompanion||newStage||buffs>0);
 const resourceGain=Object.entries(after.resourceValues??{}).reduce((n,[id,v])=>n+Math.max(0,v-(a.resourceValues?.[id]??0))*12,0);
 const spentResource=Object.entries(a.resourceValues??{}).some(([id,n])=>n>=(a.resources?.[id]?.max??99)*.67&&(after.resourceValues?.[id]??0)<n);
 const mpGain=Math.max(0,after.mp-a.mp),lowMp=a.mp/battleMaxMp(b.content,a)<p.reserveMpRatio;
 const guardFocus=tactic&&(hasRole(a,'defensive_support')||hasRole(a,'tank'))?1.25:1;
 let score=rescues*(tactic?.rescue??1000)+kills*600+damage*(tactic?.damage??1)
  +protection*guardFocus*(tactic?.protection??1)+teamSetup*(tactic?.teamSetup??1)
  +buffs+debuffs+(tactic?0:cleanses*18)-loss+(newMode||newCompanion||newStage?70:0)+(setup?120:0)+resourceGain+(spentResource&&p.burstAbilities.includes(skill.id)?40:0)+mpGain*(lowMp?7:1)+(p.skillBias[skill.id]??0);
 const bound=boundAlly(trial,after);if(skill.effects.some(e=>e.type==='bind_turns')&&bound){const old=boundAlly(b,a),fresh=old?.id!==bound.id;if(fresh)score+=Math.max(bound.stats.attack,bound.stats.magic)*(['physical_dps','magical_dps','fighter','sorcerer'].includes(bound.roleGroup)?1.5:.3);else score-=160;}
 if(skill.effects.some(e=>e.type==='performance_stage')&&livePerformanceStage(b,a)&&livePerformanceStage(b,a).expiresAfterRound-b.round>=1)score-=120;
 if(skill.id==='$defend'&&!lowMp&&!rescues)score-=18;
 if(skill.id!=='$defend'&&after.mp/battleMaxMp(b.content,after)<p.reserveMpRatio&&!kills)score-=15;
 if(trial.extraTurnGrants.size>b.extraTurnGrants.size)score+=45*(trial.extraTurnGrants.size-b.extraTurnGrants.size);
 if(trial.turnOrderField?.priorityTeam===a.team&&b.turnOrderField?.priorityTeam!==a.team){const pending=b.queue.slice(b.cursor+1),next=trial.queue.slice(trial.cursor+1);let moved=0;for(const id of pending)if(b.actors.find(x=>x.id===id)?.team===a.team)moved+=Math.max(0,pending.indexOf(id)-next.indexOf(id));score+=40+moved*(trial.turnOrderField.kind==='speed_shift'?15:60);}
 if(resourceGain>0&&Object.entries(a.resourceValues??{}).some(([id,v])=>v<(a.resources[id]?.max??0)*.67))score+=40;
 for(const [id,state]of Object.entries(trial.teamResources?.[a.team]??{}))score+=Math.max(0,state.value-(b.teamResources?.[a.team]?.[id]?.value??0))*10;
 for(const x of trial.actors)for(const s of activeStatuses(x)){if(x.team!==a.team&&b.content.statuses[s.id]?.damageOverTime&&!activeStatuses(b.actors.find(y=>y.id===x.id)).some(v=>v.id===s.id))score+=(s.potency??0)*Math.min(2,s.remaining??1)*.6;}
 const reason=rescues?'cứu hoặc bảo vệ đồng đội':kills?'kết liễu mục tiêu':teamSetup>0?'buff hoặc cấp lượt cho đồng đội':setup||newMode?'chuẩn bị sức mạnh':skill.id==='$defend'&&lowMp?'phòng thủ để hồi MP':spentResource?'bùng nổ bằng tài nguyên':cleanses?'giải hiệu ứng bất lợi':'gây áp lực hiệu quả';
 return {score,reason,damage,urgent:kills>0||rescues>0&&tactic!==AUTO_TACTICS.all_in};
}
export function chooseBattleAction(b,actor,io,{auto=false,tactic}={}){
 const profile=arenaAiProfile(b,actor),candidates=[];
 const policy=auto?AUTO_TACTICS[normalizeAutoTactic(tactic)]:null;
 const p=policy?{...profile,reserveMpRatio:Math.max(.03,profile.reserveMpRatio+policy.reserveMp)}:profile;
 const valuation=policy?{tactic:policy,io,offensiveSupport:hasRole(actor,'offensive_support'),baselines:new Map()}:null;
 for(const id of new Set([...commandAbilityIds(actor),'$attack','$defend'])){
  const raw=id==='$attack'?io.basicAbility(actor):id==='$defend'?{id:'$defend',name:'Phòng thủ',target:'self',effects:[]} : b.content.abilities[id];
  if(!raw||raw.activation==='passive')continue;
  const skill=resolveBattleAbility(b,actor,raw);if(!io.abilityAvailability(b,actor,skill).ok)continue;
  const edit=skill.effects.some(e=>e.type==='edit_formula')?bestEdit(b,actor,skill):undefined;if(edit===null)continue;
  let targets=io.targetsFor(b,actor,skill);if(['self','all_allies','all_enemies','adjacent_allies','random_enemies'].includes(skill.target)&&!skill.effects.some(e=>e.primaryMultiplier!==undefined||e.to==='primary'))targets=targets.slice(0,1);
  const allies=skill.secondaryAllyTarget?b.actors.filter(a=>eligibleSecondaryAlly(actor,a,skill)):[null];
  for(const target of targets)for(const ally of allies)candidates.push({skill,score:cheapScore(b,actor,skill,target,p),command:{actorId:actor.id,abilityId:id,targetId:target.id,...(ally?{allyTargetId:ally.id}:{}),...(edit?{formulaEdit:edit}:{})}});
 }
 candidates.sort((a,b)=>b.score-a.score);
 const firstBySkill=new Map();
 if(policy)for(const candidate of candidates){
  if(!firstBySkill.has(candidate.skill.id))firstBySkill.set(candidate.skill.id,candidate);
 }
 const shortlist=[...new Set([...firstBySkill.values(),...candidates])].slice(0,b.pvpRules?.ai.maxCandidates??12);
 const setups=policy?shortlist.filter(c=>isSelfPreparation(c.skill,b.content)).slice(0,3):[];
 const threats=Object.fromEntries(b.actors.filter(a=>a.team===actor.team).map(a=>[a.id,threat(b,a,io)]));
 for(const c of shortlist){
  if(!io.forecast)continue;
  try{
   const trial=io.forecast(b,c.command);
   if(policy)io.refreshTrialAuras?.(trial);
   Object.assign(c,evaluate(b,trial,actor,c.skill,p,threats,valuation));
   if(setups.includes(c))c.trial=trial;
  }catch{c.score=-Infinity;}
 }
 if(setups.length&&!shortlist.some(c=>c.urgent)){
  const attack=shortlist.reduce((best,c)=>
   c.damage>(best?.damage??0)&&c.skill.effects.some(e=>e.type==='damage')?c:best,null);
  for(const setup of setups){
   if(!setup.trial)continue;
   try{scoreSelfPreparation(b,actor,setup,attack,io,policy);}
   catch{/* If the follow-up cannot be simulated, keep the original score. */}
  }
 }
 // Prefer breaking the relay unless the recipient has already grounded the heat.
 const heat=auto&&b.actors.find(unit=>unit.heat)?.heat;
 if(heat?.lock&&!heat.guarded&&!heat.fallen&&!heat.broken){
  for(const option of shortlist)if(option.command.targetId===heat.lock&&option.damage>0)option.score+=500;
 }
 shortlist.sort((a,b)=>b.score-a.score);const best=shortlist.find(c=>Number.isFinite(c.score));if(!best)throw Error('AI không tìm được hành động hợp lệ.');
 return {...best.command,aiReason:best.reason??'chỉ dẫn chung',aiScore:Math.round(best.score)};
}
