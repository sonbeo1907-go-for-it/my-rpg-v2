import {blocksFoamDamage,isNorthFoam,northKe8BossJob,settleNorthKe8Return} from './north-ke8-rules.js';
import {northKe7Incoming} from './north-ke7-rules.js';
import {initializeNorthKe4,northKe4RoundStart,northKe4Targetable,northKe4Incoming,blockNorthKe4Damage,
  observeNorthKe4Hit,observeNorthKe4Defeat,finishNorthKe4Attack,consumeNorthKe4Stagger,northKe4BossJob,
  northKe4BossCast} from './north-ke4-rules.js';
import {
  initializeNorthKe5,northKe5RoundStart,northKe5RoundEnd,northKe5Targetable,northKe5AfterHit,northKe5Defeat,
  northKe5BossJobs,northKe5Cast,northKe5Defend,northKe5WingDamage,northKe5ShieldedRoar,northKe5CriticalMultiplier,
  northKe5CooldownReduction,
} from './north-ke5-rules.js';
import {activateRoundExclusiveEffects} from './exclusive-round-effects.js';
import {damageFlags,copyDamageFlags,incomingDamageKindMultiplier} from './damage-kind.js';
import {resolveCritical} from './critical.js';
import {rewardAlliedCritical} from './critical-support.js';
import {chosenAlly,eligibleSecondaryAlly,extendBeneficial,markWaningBuff,expireWaningBuffs} from './witch-cycle.js';
import {supportTurnStart,drainHitMp} from './merchant-support.js';
import {applyRoomEffects,refreshMirageRoom} from './mirage-hazards.js';
import {respondToEnemyAction,respondToEnemySkill,refreshCounterSupport,healValmontGuards} from './valmont-staff.js';
import {holdBrake,tideEnd} from './bellhaven-tide.js';
import {valveKey} from './bellhaven.js';
import {clearHeat,heatStart,heatEnd,heatDefend,heatDamage,heatAuto} from './cinderella.js';
import {initializeNirvana,nirvanaRoundStart,nirvanaRoundEnd,nirvanaHit,nirvanaDamageMultiplier,nirvanaWingEffect} from './nirvana.js';
import {debuffBatch,setDebuffBatch,withDebuffBatch,witnessedDebuff,extendHostileDebuffs,lampkeeperRoundEnd} from './lampkeeper.js';
import {moonlightCyclePhase,moonlightMagicAmplification,advanceMoonlightCycles} from './moonlight-cycle.js';
import {lunarGearRoundStart,lunarTeamGearGuard,lunarBaseDamageMultiplier,lunarOutgoingAmp,lunarIncomingMultiplier,moonlightEmpoweredBuff,moonlightAspectAbility,lunarRoundStart,lunarRoundEnd} from './lunar-support.js';
import {moonlightActivated,moonlightPotencyMultiplier,providerBuff} from './moonlight-synergy.js';
import {revelationDamageEffect,revelationEffects,moonlightRoundStart,moonlightRoundEnd,moonlightPulseRank} from './moonlight-revelation.js';
import {moonlightDefinition as moonlightDefinitionForTarget,initializeMoonlight,activateMoonlight,recordMoonlightDamage,settleMoonlight,pulseMoonlight,expireMoonlight,moonlightDamageEffect,moonlightStat,moonlightTargetHits,commandMoonlight,canCommandMoonlight} from './moonlight-blessings.js';
import {judgeTournamentLimit} from './tournament-judging.js';
import {initializeEncounterBosses,observeEncounterBosses,encounterBossRoundStart,prepareBossRitual,observeBossWeakness,encounterHitMultiplier,encounterOffenseMultiplier,beginBossRitualTurn,finishBossRitualTurn,bossIncomingMultiplier,ritualJobAbility,beginRitualAction,finishEncounterBosses} from './encounter-rituals.js';
import {teamDamageGuard,growRoundAttack,syncTeamStatAuras,selfBuffOffense} from './knight-passives.js';
import {trialRoundStart,announceTrialMechanic} from './trial-warnings.js';
import {prepareExposureAttunement,attunedDamageEffect,recordCreatedExposure,finishExposureSkill,restoreTeamAtResource} from './remulia-combat.js';
import {boundAlly,cleanupTurnDelegations,delegatedTurnActor,turnOrderEntries,bindTurns,applyBoundExposure,grantDelegationExtraTurns} from './turn-delegation.js';
import {syncGodStats,godVictory,godObserveHit,godRoundEnd,godAvailability,godActionStarted,godCover,godCoverReduction,godEnemyCommand} from './imprisoned-god.js';
import {initializeTrial,observeTrialDefeat,observeTrialHit,trialRoundEnd,trialOffenseBonus,trialAfterAction} from './unrecorded-trials.js';
import {baseStatValue} from './combat-math.js';
import {recordContribution} from './combat-contributions.js';
import {takeDebuffs,teamShieldDamageMultiplier,restoreShieldedTeamMp} from './shield-guard.js';
import {supportChargeEligible,supportChargeFollowupEligible,rankedSupportFollowup} from './support-charge.js';
import {applyPerformanceStage,flatMagicSkillHitBonus,performanceDamageMultiplier} from './performance-stage.js';
import {canGainMagicSkillCharge} from './skill-procs.js';
import {primaryDamageEffect} from './combat-math.js';
import {statusApplicationChance,stunImmune} from './status-chance.js';
import {shieldAuraBonus,captureShieldAuras} from './shield-aura.js';
import {applyPvpDamageCap,allowPvpHit,pvpPeriodicContext,reservePvpAutomatic} from './pvp-damage.js';
import {chooseBattleAction} from './battle-ai.js';
import {payMpTeamResources,sharedPenetration,spentSharedDamage,nativePenetration,lightningChargeEligible} from './powder-combat.js';
import {teamPhysicalGuard,alteredDefenseBonus} from './tactical-passives.js';
import {stealBaseStat} from './stat-theft.js';

import {skillDamageBonus} from './damage-amplification.js';
import {formationAbility} from './advanced-combat.js';
import {damageElements,elementalResistance} from './elements.js';
import {hitGrowthRatio,modePenetration} from './hit-growth.js';
import {teamResourceState,priorityTaggedAlly,teamSpentPenetration,selectedTeamCost,growTeamResources,spentTeamHits,initializeTeamResources,teamResourceValue,teamResourceSpent,teamCostAvailability,changeTeamResource,scaledTeamEffect,teamCostAmount,teamSpendStatBonuses,scaledSpentTeamEffect} from './team-resources.js';
import {captureDamageBuffs,settleDamageBuffs} from './charged-buffs.js';
import {restoreFortressVitals} from './fortress-session.js';
import {fortressSupport} from './fortress-rules.js';
import {northernAttackBonus,suppressNorthernCrit,northernAgonyGuard,northernMoonResistance,northernShieldSplit,observeNorthernHit,northernArtAvailable,recordNorthernArt,announceNorthernArts,consumeNorthernArt} from './north-combat.js';
import {isAlive,isInAgony,routesToMaxHp,agonyReduction,applyLifeDamage,maybeGrantLowHpImmortality,expireAgony} from './actor-life.js';
import {supportFollowupReady,supportFollowupBonus} from './support-followup.js';
import {initializeExclusiveResources,exclusiveBasicResourceChance,exclusiveResourceChanged,exclusiveMpSpent,exclusiveAttackResourceChance,exclusiveHealBonus,exclusiveAfterSkill,exclusiveShieldBreak,exclusiveAutomaticHit,exclusiveWardBlocked,exclusiveEnemyStatusApplied,exclusiveResourceBonus} from './exclusive-runtime.js';
import {specialPassives,specialSkillStatBonuses,specialHitStatBonus,specialResourcePenetration,specialResourceKeepChance} from './exclusive-specials.js';
import {resolveRankedAbility,resolveBattleAbility,resolveLinkedPassiveAbility} from './skill-resolver.js';
import {questDifficulty} from './quest-difficulty.js';
import {shieldedDamageBonus} from './exclusive-field.js';
import {evasionChance,hasTrueStrike,isAirborne} from './evasion.js';
import {guardianRecipes,gearGuardAfterShield,gearShieldBroken,gearHealingOccurred} from './guardian-gear.js';
import {exposureStatus} from './weakness.js';
import {initializeGearEncounter,activateRoundGear,activateEndRoundGear,gearFirstMainTurn,gearMainTurn,gearTurnEnd,gearGuardReduction,gearIncomingMultiplier,gearOutgoingMultiplier,gearShieldExtra,gearHpLoss,gearAfterDirectHit,gearObserveWeakness,gearBuffApplied,prepareGearHealing,gearSkillHealed,gearAfterAction,gearAfterAttack,gearSwordSoulCreated,gearAfterCounter,gearSupportMultiplier,prepareGearShielding,gearSoulVigil} from './gear-effects.js';
import { captureExposures, availableExposureStacks, resolveWeakness, reserveExposure, finishExposures } from './weakness.js';
import {prepareCombatMode,prepareCompanion,roundSummons,expireRoundSummons} from './combat-summons.js';
import {periodicPotency} from './periodic-damage.js';
import { activeFormula, formulaAvailability, formulaSnapshot, formulaDamage, validateFormulaEdit, editedFormulaEntries, openFormula, closeFormula, expireFormulaFields, recordFormulaAction } from "./formula-field.js";
import { expireRoundEffects } from "./round-effects.js";
import {recipientStatusEffect,selectedAllyStatusEffect} from "./ally-observation.js";
import {isGuildHunter} from "./team-bonuses.js";
import { scalingValue, adjacentAllies, splashEnemies } from "./scaling.js";
import { statusModifier } from "./stat-values.js";
import { exclusivePassive, exclusivePassives, exclusiveDamageEffect, procAvailable, markProc } from "./exclusive-hooks.js";
import { enemyStatMultipliers, levelScaledEnemyStats } from "./enemy-scaling.js";
import { resolveCharacter } from "./progression.js";
import { seededRandom } from "./random.js";
import {
  ELEMENT_NAMES,
  DAMAGE_TYPE_NAMES,
} from "./content.js";
import { isValidParty } from "./party.js";
import {
  damageMultiplier,
  supportAmount,
  EMERGENCY_HP_THRESHOLD,
  effectiveStat,
  speedDamageBonus,
  mpRestoreAmount,
  shieldedDamageMultiplier,
  incomingDamageMultiplier,
} from "./combat-math.js";
import {
  canTriggerFollowUp,
  FOLLOW_UP_LABEL,
  REACTION_LABELS,
} from "./follow-up.js";
import { battleMaxMp,clampBattleMp,battleBaseStat,battleStat } from "./stat-values.js";
import { assertOwnedParty } from "./ownership.js";
import { assertValidEquipment } from "./equipment.js";
import {
  initializeBoss,
  bossHealthFloor,
  bossFireMultiplier,
  suppressOnWeakness,
  transitionBossPhases as updateBossPhases,
  bossTurnJobs,
} from "./boss-mechanics.js";
import { activeStatuses } from "./status-state.js";
import {receivedSupport,consumeStatusCharge} from "./status-policies.js";
import {bypassedBarrierReduction} from "./skill-barrier.js";
import { assertQuestUnlocked, assertEncounterParty } from "./quest-catalog.js";
import { normalizeBlacksmithState } from "./blacksmith-state.js";

import {lifeDebt,payLifeDebt,clearLifeDebt,preferredLifeDebtCost,externalHealingBlocked,mortgageDamageBonus} from './life-debt.js';
import { activeCombatMode, checkCombatMode, enterCombatMode, refreshRoundCombatMode, leaveCombatMode, modeAvailability, recordPaidMpForModes, spendModeTurn, switchDefenseStance } from "./combat-modes.js";
import { copyTurnOrderField, orderActorIds, expireTurnOrderField, applyTurnOrderField, skillBaseStatBonuses } from "./turn-order.js";
import { mpCost, hpCost, resourceCost, debuffTypeCount, debuffDamageBonus, buffTypeCount, buffDamageBonus, lowHpDamageBonus, targetsAsGroup, paidMpDamageEffect } from "./conditional-combat.js";
const modeIO = { announce:announcePassive, write, emit:(b,e)=>{emitEvent(b,e);if(['mode_enter','mode_exit'].includes(e.type))syncTeamStatAuras(b);}, restore: gainResource, outcome:checkOutcome, pulse:companionPulse,
  apply:(battle,actor,effects)=>{for(const effect of effects) applyEffect(battle,actor,[actor],effect,0,false);}
};
const valmontSupportIO={status:applyStatus,announce:announcePassive};
const specialIO={restore:gainResource,heal:healHp,status:applyStatus,stat,emit:emitEvent,write,shield:(b,t,flat,sourceId)=>applyEffect(b,getActor(b,sourceId)??t,[t],{type:'shield',flat},0,false)};
const teamIO={emit:emitEvent,write,onCreated:(b,a,id)=>gearSoulVigil(b,a,id,gearIO),status:applyStatus,announce:announcePassive,restore:gainResource,checkModes:(b,team)=>{for(const a of b.actors.filter(a=>a.team===team))checkCombatMode(b,a,'team_resource_changed',modeIO);}};
const moonlightIO={sync:syncTeamStatAuras,onActivate:(b,team,d)=>moonlightActivated(b,team,d,modeIO),stat,emit:emitEvent,write,outcome:checkOutcome,pulse:moonlightPulse,followUp:moonlightFollowUp};
const criticalSupportIO={announce:announcePassive,restore:gainResource,procAvailable,markProc};
const shieldRoundIO={...criticalSupportIO,maxMp:battleMaxMp};
const gearIO={status:applyStatus,dispel:dispelBuffs,heal:healHp,restore:gainResource,emit:emitEvent,write,shield:(battle,actor,flat)=>applyEffect(battle,actor,[actor],{type:'shield',flat},0,false)};
const northKe4IO={write,emit:emitEvent,status:applyStatus,heal:healHp,counter:northKe4Counter};
const nirvanaIO={write,emit:emitEvent,status:applyStatus,heal:healHp,restore:gainResource};
const northKe5IO={write,emit:emitEvent,status:applyStatus,spawn:spawnSummonedEnemy,detonate:detonateNorthKe5Blast};
const northKe8IO={write,emit:emitEvent,status:applyStatus,activate:(battle,team,id)=>activateMoonlight(battle,team,id,moonlightIO)};
function transitionBossPhases(battle,io){
  settleNorthKe8Return(battle,northKe8IO);
  updateBossPhases(battle,{...io,spawn:spawnSummonedEnemy});
}
const living = isAlive;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createBattle(
  content,
  campaign,
  encounterId,
  random = seededRandom(1),
  options = {},
) {
  if (options.continuesOnVictory !== undefined && typeof options.continuesOnVictory !== "boolean") throw new Error("Thiết lập chuyển trận không hợp lệ.");
  const encounter = content.encounters[encounterId];
  if (!encounter) throw new Error(`Unknown encounter ${encounterId}`);
  if (options.storyWaveIndex !== undefined && (!encounter.waves || !Number.isInteger(options.storyWaveIndex) || options.storyWaveIndex < 0 || options.storyWaveIndex >= encounter.waves.length)) throw new Error('Đợt truyện không hợp lệ.');
  if(encounter.category==='chronicle'&&encounter.bookId!=='book2'&&campaign.chronicles?.activeSession)throw Error('Hãy rời phiên pháo đài trước.');
  if(campaign.chronicles?.activeSession&&encounter.bookId!=='book2')throw Error('Hãy rời phiên pháo đài trước khi bắt đầu nội dung khác.');
  if(encounter.category==='mirage'){
    if(!options.mirageMembers||campaign.mirage?.run?.phase!=='battle')throw Error('Chỉ có thể gặp Kính Chủ tại Điện Gương Vô Tận.');
  }else assertQuestUnlocked(encounter, campaign);
  if(encounter.bookId==='book2'&&(!campaign.chronicles?.firstClearIds.includes('book1.intro.f10')||campaign.chronicles.activeSession?.currentLocation!==content.chronicleEvents[encounter.chronicleEventId]?.steps.find(s=>s.battle)?.locationId))throw Error('Hãy đến đúng khu vực trong phiên pháo đài.');
  if(encounter.category==='chronicle'&&![...Object.values(campaign.chronicles.pendingByLocation),campaign.chronicles.activeSession?.activeEvent].filter(Boolean).some(p=>p.instanceId===options.chronicleInstanceId&&p.eventId===encounter.chronicleEventId&&p.level===options.enemyLevel&&p.stepId===p.battleStepId))throw Error('Hãy bắt đầu trận từ địa điểm đang khám phá.');
  if(encounter.travelerStory&&encounter.fixedEnemyLevel!==undefined&&options.enemyLevel!==undefined&&options.enemyLevel!==encounter.fixedEnemyLevel)throw Error('Thử thách này dùng cấp cố định Lv'+encounter.fixedEnemyLevel+'.');
  if(encounter.superLevels&&options.enemyLevel!==undefined&&!encounter.superLevels.includes(options.enemyLevel))throw Error('Cấp thử thách không hợp lệ.');
  assertEncounterParty(encounter, campaign, content);
  if (!isValidParty(campaign.party, content.characters))
    throw new Error("Invalid party");
  assertOwnedParty(campaign);
  assertValidEquipment(campaign, content);
  normalizeBlacksmithState(campaign, content, campaign);
  const opponent=options.opponentCampaign;
  if(opponent){
    if(!isValidParty(opponent.party,content.characters))throw Error('Đội đối thủ không hợp lệ.');
    assertOwnedParty(opponent);assertValidEquipment(opponent,content);normalizeBlacksmithState(opponent,content,opponent);
  }
  const scale = enemyStatMultipliers(options.enemyScale ?? 1);
  const difficulty=questDifficulty(content,encounter,options.questDifficulty);
  if(['east_key','east_hunt','north_key'].includes(encounter.category)){
    const chosen=options.questDifficulty??encounter.defaultDifficulty;
    if(encounter.allowedDifficulties&&!encounter.allowedDifficulties.includes(chosen))throw Error('Độ khó nhiệm vụ không hợp lệ.');
    if(encounter.fixedEnemyLevel!==undefined&&difficulty?.level!==encounter.fixedEnemyLevel)throw Error('Nhiệm vụ chính dùng cấp cố định.');
    if(options.enemyLevel!==undefined&&options.enemyLevel!==difficulty?.level)throw Error('Cấp đối thủ không khớp độ khó.');
  }
  const requestedLevel=difficulty?(Object.hasOwn(options,"enemyLevel")?options.enemyLevel:difficulty.level):encounter.superLevels?(options.enemyLevel??encounter.superLevels[0]):['chronicle','mirage'].includes(encounter.category)?options.enemyLevel:encounter.enemyLevel;
  if (
    !Number.isSafeInteger(options.roundOffset ?? 0) ||
    (options.roundOffset ?? 0) < 0
  )
    throw new Error("Thiết lập đợt quái không hợp lệ.");
  const makeActor = (definition, team, id) => ({
    ...structuredClone(definition),
    definitionId: definition.id,
    id,
    team,
    hp: definition.stats.maxHp,
    mp: definition.stats.maxMp,
    shield: 0,
    shieldSourceId: null,
    statuses: [],
    cooldowns:Object.fromEntries((definition.abilities??[]).filter(id=>content.abilities[id]?.initialCooldown).map(id=>[id,content.abilities[id].initialCooldown+1])),
    reactionRound: 0,
    followUpRound: 0,
    resourceValues: Object.fromEntries(
      Object.keys(definition.resources ?? {}).map((key) => [key, 0]),
    ),
  });
  const actors = [
    ...(options.partyActors
      ? structuredClone(options.partyActors)
      : campaign.party
          .filter(Boolean)
          .map((id) =>
            makeActor(options.mirageMembers?.[id]?.hero ?? resolveCharacter(content, campaign, id), "party", opponent?`${options.unitIdPrefix??""}party:${campaign.party.indexOf(id)}:${id}`:id),
          )),
    ...(opponent ? opponent.party.filter(Boolean).map(id=>makeActor(resolveCharacter(content,opponent,id),'enemy',`${options.unitIdPrefix??''}enemy:${opponent.party.indexOf(id)}:${id}`)) : (encounter.waves?.[options.storyWaveIndex ?? 0] ?? encounter.enemies).map((id, index) => {
      const definition = structuredClone(content.enemies[id]);
      definition.referenceLevel=encounter.referenceLevel??definition.referenceLevel;
      const level=requestedLevel??definition.referenceLevel;
      definition.stats = levelScaledEnemyStats(definition,level,content,scale,
        options.mirageMembers ? {...encounter,hpScalingVersion:2,hpScalingProfile:options.mirageHpProfile} : encounter);definition.level=level;
      definition.pendingSuperLevelBalance=level>content.progressionRules.default.enemyStatGrowthTargets.offense.atLevel;
      return makeActor(
        definition,
        "enemy",
        `${options.enemyIdPrefix ?? "enemy_"}${index}`,
      );
    })),
  ];
  if((opponent&&!options.tournament)||options.pvpRules)for(const actor of actors)actor.pvpCombat=true;
  if(opponent&&!options.tournament?.accountBuild||options.pvpRules)for(const actor of actors){actor.masteryDisabled=true;actor.skillRanks=Object.fromEntries(Object.entries(actor.skillRanks??{}).map(([key,rank])=>[key,Math.min(5,rank)]));}
  if(opponent)for(const actor of actors){
    actor.actorKind='character';actor.characterId=actor.definitionId;actor.characterName=actor.name;if(actor.team==='enemy')actor.name+=' (đối thủ)';
    actor.formationSlot=(actor.team==='party'?campaign:opponent).party.indexOf(actor.characterId);
    for(const mode of Object.values(actor.combatModes??{})){mode.presentationScope='none';delete mode.background;delete mode.music;}
    for(const companion of Object.values(actor.companions??{}))delete companion.background;
  }
  for (const actor of actors.filter(item=>item.team==='party'&&!opponent)) {
    const member=options.mirageMembers?.[actor.id];
    if(member){
      actor.hp=member.hp;
      actor.mp=member.mp;
      actor.shield=member.shield;
      actor.shieldSourceId=member.shield ? actor.id : null;
      actor.encounterModifiers=member.modifiers;
    }
    const slot=campaign.party.indexOf(actor.id);
    actor.formationSlot=slot>=0?slot:actors.filter(item=>item.team==='party').indexOf(actor);
  }
  if(encounter.bookId==='book2')restoreFortressVitals(campaign,actors);
  const encounterSupport=fortressSupport(campaign,content,encounter,options.chronicleInstanceId);
  if(encounterSupport)for(const actor of actors.filter(a=>a.team==='party'))actor.encounterModifiers={...encounterSupport.modifiers};
  const enemies = actors.filter((actor) => actor.team === "enemy");
  for (const actor of enemies) {
    const siblings = enemies.filter(
      (item) => item.definitionId === actor.definitionId,
    );
    if (siblings.length > 1)
      actor.name = `${actor.name} ${siblings.indexOf(actor) < 26 ? String.fromCharCode(65 + siblings.indexOf(actor)) : siblings.indexOf(actor) + 1}`;
  }
  for (const actor of actors) {
    for(const passive of specialPassives(actor,'initial_cooldown_zero')){
      actor.cooldowns??={};
      for(const id of passive.abilityIds??[])actor.cooldowns[id]=0;
    }
  }
  for (const actor of actors) { initializeBoss(actor); clampBattleMp(content,actor); }
  const battle = {
    content,
    encounterId,
    ...(encounterId==='bh_leviathan'?{tide:{level:0,limit:26,releases:valveKey(campaign)?3:0}}:{}),
    training:options.training?structuredClone(options.training):null,
    contributions:{rows:{},events:0},
    tournament:options.tournament?structuredClone(options.tournament):null,
    arena:opponent&&!options.tournament?{prototype:true,opponentName:options.opponentName??'Đội mô phỏng',maxRounds:options.pvpRules?.maxRounds??40,rulesetVersion:options.pvpRules?.rulesetVersion}:null,
    pvpRules:options.pvpRules,
    formationSize:opponent?{party:4,enemy:4}:undefined,
    encounterSupport,
    questDifficulty:difficulty?.id??null,enemyLevel:requestedLevel??null,
    actors,
    random,
    round: options.roundOffset ?? 0,
    roundOffset: options.roundOffset ?? 0,
    sourceActors: structuredClone(options.sourceActors ?? []),
    phase: "main",
    extraTurnGrants: new Set(),
    extraTurnUsed: new Set(),
    extraPhaseRequired: false,
    turnOrderField: copyTurnOrderField(options.turnOrderField),
    mainTurnOrder: [],
    queue: [],
    cursor: 0,
    outcome: null,
    storyWave: encounter.waves ? {waveIndex:options.storyWaveIndex ?? 0,totalWaves:encounter.waves.length} : null,
    continuesOnVictory: options.continuesOnVictory === true || Boolean(encounter.waves && (options.storyWaveIndex ?? 0) < encounter.waves.length-1),
    log: [...(options.log ?? [])],
    events: [],
    actionCount: 0,
  };
  if(battle.training)for(const actor of actors.filter(a=>a.trainingDummy)){actor.shield=actor.trainingShield;actor.shieldSourceId=actor.shield?actor.id:null;}
  for(const actor of actors)for(const initial of actor.initialStatuses??[])applyStatus(battle,actor,initial.status,initial.duration,actor.id,{stacks:initial.stacks??1,silent:true});
  applyRoomEffects(battle,options.mirageStatuses,applyStatus,living);
  initializeEncounterBosses(battle);
  initializeNorthKe4(battle,northKe4IO);
  initializeNorthKe5(battle);
  initializeNirvana(battle);
  initializeTrial(battle,campaign,options.trial,{status:applyStatus,write});
  initializeTeamResources(battle,options.teamResources);
  initializeMoonlight(battle,options.moonlight);
  for(const actor of actors){if((options.partyActors??[]).some(a=>a.id===actor.id))continue;const p=actor.passive;if(p?.type==='starting_resource_skill_chance')gainResource(battle,actor,p.resource,p.initial);initializeExclusiveResources(battle,actor,specialIO);}
  if (!actors.some((actor) => actor.team === "party" && living(actor))) {
    battle.outcome = "defeat";
    write(battle, "Không còn đồng đội đứng vững để tiếp tục đợt mới.");
    return battle;
  }
  initializeGearEncounter(battle,(options.storyWaveIndex??0)>0);
  initializeSpeedLocks(battle);
  startRound(battle);
  return battle;
}

export function getActor(battle, id) {
  return (
    battle.actors.find((actor) => actor.id === id) ??
    battle.sourceActors?.find((actor) => actor.id === id)
  );
}
export {turnOrderEntries};
export function activeActor(battle) {
  return battle.outcome ? null : delegatedTurnActor(battle);
}

function write(battle, message) {
  battle.log.push(message);
  if (battle.log.length > 200) battle.log.shift();
}

// Presentation events describe actual outcomes, independently of translated log text.
// They contain only the most recent action, including reactions and next-turn regen.
function emitEvent(battle, event) {
  if(event.type==='damage'){const flags=damageFlags(event);Object.assign(event,flags,{damageFlags:flags});}
  if(battle.tournament&&event.tournamentDirect){const source=getActor(battle,event.sourceId),target=battle.actors.find(a=>a.id===event.targetId);if(source&&target&&source.team!==target.team)battle.tournament.directHpDamage[source.team]+=event.amount;}
  recordContribution(battle,event);
  battle.events.push(event);
  if(event.type==='extra_turn_granted'){
    const target=getActor(battle,event.targetId);
    if(target&&living(target))for(const rule of specialPassives(target,'extra_turn_critical_status'))applyStatus(battle,target,rule.statusId,1,target.id);
  }
  if(event.type==='ability_cast'&&!event.automaticCast)respondToEnemyAction(battle,getActor(battle,event.sourceId),valmontSupportIO);
  if((event.type==='ability_cast'&&!event.automaticCast&&event.abilityId&&!event.abilityId.startsWith('$'))||(event.type==='reaction'&&event.kind==='follow_up')){
    const source=getActor(battle,event.sourceId);
    if(event.type==='ability_cast')respondToEnemySkill(battle,source,valmontSupportIO);
    if(!source||!battle.content.characters[source.definitionId])return;
    for(const owner of battle.actors){
      const passive=owner.passive;
      if (passive?.type === 'ally_skill_charge_stance' && owner.activeMode === passive.defaultMode &&
          living(owner) && owner.team === source.team && owner.id !== source.id) {
        const chargeKey = passive.type + ':' + event.type;
        if (procAvailable(battle, owner, chargeKey)) {
          const before = owner.resourceValues[passive.resource] ?? 0;
          gainResource(battle, owner, passive.resource, 1, source.id);
          if (owner.resourceValues[passive.resource] > before) markProc(battle, owner, chargeKey);
        }
      }
      if(passive?.allySkillFollowUp&&!owner.activeMode&&living(owner)&&owner.team===source.team&&owner.id!==source.id){
        (battle.pendingAllySkillFollowUps??=[]).push({ownerId:owner.id,sourceId:source.id});
      }
    }
  }
}

function statusDefinitions(battle, actor) {
  return activeStatuses(actor).map(
    (status) => battle.content.statuses[status.id],
  );
}
function modifier(battle, actor, key, ignoreConsumables = false) {
  return statusModifier(battle.content, actor, key, ignoreConsumables);
}
function flag(battle, actor, key) {
  if(key==='skipTurn'&&stunImmune(battle.content,actor)&&!activeStatuses(actor).some(s=>s.bypassControlImmunity&&battle.content.statuses[s.id]?.skipTurn))return false;
  return statusDefinitions(battle, actor).some(status =>
    status[key] && !(key==='skipTurn' && status.skipMainOnly && battle.phase!=='main'));

}
function livingTeamFlatGuard(battle,actor,key){
 if(!['defense','resistance'].includes(key))return 0;
 let sum=0;
 for(const ally of battle.actors){
  if(ally.team!==actor.team||!isAlive(ally)||ally.passive?.type!=='living_team_flat_guard')continue;
  sum+=ally.passive.modifiers?.[key]??0;
 }
 return sum;
}
function syncSpeedLocks(battle){
 for(const actor of battle.actors){
  if(actor.passive?.type!=='speed_lock_ally')continue;
  let target=battle.actors.find(ally=>ally.id===actor.speedLockId&&ally.team===actor.team);
  if(!target){
   target=battle.actors.filter(ally=>ally.team===actor.team&&ally.id!==actor.id&&isAlive(ally))
    .sort((a,b)=>baseStatValue(b,'speed')-baseStatValue(a,'speed')||(a.formationSlot??99)-(b.formationSlot??99))[0];
   actor.speedLockId=target?.id??null;
  }
  const speed=target&&isAlive(target)?Math.max(1,baseStatValue(target,'speed')-1):1;
  actor.baseStats??={...actor.stats};
  actor.baseStats.speed=speed;
 }
}
function initializeSpeedLocks(battle){
 for(const actor of battle.actors)if(actor.passive?.type==='speed_lock_ally')delete actor.speedLockId;
 syncSpeedLocks(battle);
}
function enemyBossAlive(battle,team){return battle.actors.some(actor=>actor.team!==team&&isAlive(actor)&&(actor.boss||actor.bossClass==='super'));}
function enterBossHunterModes(battle){
 for(const actor of battle.actors){
  const passive=actor.passive;
  if(!isAlive(actor)||passive?.type!=='boss_hunter_mode'||actor.activeMode)continue;
  if(enemyBossAlive(battle,actor.team))enterCombatMode(battle,actor,passive.modeId,modeIO);
 }
}
function recordRoundCategory(battle,actor,skill){
 if(!skill||skill.activation==='passive'||typeof skill.id!=='string'||skill.id.startsWith('$'))return;
 const usage=(battle.categoryUsage??={});
 const categories=(usage[actor.team]??=new Set());
 if(skill.effects.some(effect=>['shield','heal','revive'].includes(effect.type)))categories.add('support');
 if(skill.effects.some(effect=>effect.type==='damage')){
  if(['all_enemies','enemy_splash','random_enemies'].includes(skill.target))categories.add('multi');
  else if(skill.target==='enemy')categories.add('single');
 }
}
function shieldedTeamGuard(battle,team){
 if(!battle.actors.some(ally=>ally.team===team&&isAlive(ally)&&ally.shield>0))return 0;
 let ratio=0;
 for(const ally of battle.actors){
  if(ally.team!==team||!isAlive(ally))continue;
  for(const passive of exclusivePassives(ally))if(passive.type==='shielded_team_guard')ratio=Math.max(ratio,passive.ratio??0);
 }
 return ratio;
}
function stat(battle, actor, key, ignoreConsumables = false) {
  syncGodStats(battle);
  syncTeamStatAuras(battle);
  const aura=key==='magic'?shieldAuraBonus(battle,actor):0;
  return battleStat(battle.content, actor, key, ignoreConsumables, aura, livingTeamFlatGuard(battle,actor,key));
}

function attackContext(battle, actor) {
  const buffs = actor.statuses.filter(
    (status) =>
      battle.content.statuses[status.id].consumeOnAttack === true,
  );
  return {
    pvpTargetSnapshot:battle.pvpRules?battle.actors.filter(a=>a.team!==actor.team&&living(a)).map(a=>a.id):undefined,
    teamResourceValues:Object.fromEntries(Object.entries(battle.teamResources?.[actor.team]??{}).map(([id,state])=>[id,state.value])),
    damageUseBuffs:captureDamageBuffs(battle.content,actor),
    gearTargetHpRatios:new Map(battle.actors.map(a=>[a.id,a.hp/a.stats.maxHp])),
    gearImpacts:[],
    weaknessTargets: new Set(),
    exposures: captureExposures(battle),
    consumedTargets: new Map(),
    newlyMarkedTargets: new Set(),
    shieldBreakBuffs: new Set(),
    shieldedAllyHits: new Set(),
    damagedAllyHits: new Set(),
    attackBuffs: buffs,
    mortgageDamageBonus:mortgageDamageBonus(actor),
    multiplier:1,
  };
}

function damageTakenUseMultiplier(battle,target,context){
 const used=context.damageTakenUses?.get(target.id);
 const statuses=used??target.statuses.filter(status=>status.stacks>0&&battle.content.statuses[status.id]?.damageTakenUses);
 return statuses.reduce((multiplier,status)=>multiplier*(1+battle.content.statuses[status.id].damageTakenUses),1);
}
function settleDamageTakenUses(battle,attacker,target,context){
 const used=context.damageTakenUses??=new Map();
 if(used.has(target.id))return;
 const statuses=target.statuses.filter(status=>status.stacks>0&&battle.content.statuses[status.id]?.damageTakenUses);
 used.set(target.id,statuses);
 for(const status of statuses){
  const remaining=--status.stacks;
  if(!remaining)target.statuses=target.statuses.filter(other=>other!==status);
  emitEvent(battle,{type:'status_consumed',sourceId:attacker.id,targetId:target.id,statusId:status.id,amount:1,remaining});
 }
}
function finishAttackContext(battle,actor,context){return withDebuffBatch(battle,context,()=>finishAttackContextBody(battle,actor,context));}
function finishAttackContextBody(battle, actor, context) {
  syncTeamStatAuras(battle);
  rewardAlliedCritical(battle,actor,context,criticalSupportIO);
  if(context.lifeStealHp>0&&living(actor))healHp(battle,actor,context.lifeStealHp,actor.id,'Hút máu');
  settleDamageBuffs(battle,actor,context,{emit:emitEvent,write});
  finishExposures(battle, context, (target, statusId, remaining) => {
    emitEvent(battle, {type:"status_consumed", sourceId:actor.id, targetId:target.id, statusId, amount:1, remaining});
    write(battle, `${target.name}: tiêu 1 tầng ${battle.content.statuses[statusId].name}, còn ${remaining} tầng.`);
  });
  for (const [sourceId, proc] of context.supportMpSources ?? []) {
    const source = getActor(battle, sourceId);
    if (source && living(source)) {
      const passive = source.passive;
      announcePassive(battle,source,source.id);
      write(battle, `${source.name} kích hoạt ${passive.name}.`);
      gainResource(battle, source, "mp", passive.amount + (proc.weakness ? passive.weaknessBonus : 0), source.id);
    }
  }
  context.supportMpSources?.clear();
  actor.statuses = actor.statuses.filter(
    (status) => !context.attackBuffs.includes(status),
  );
  if (living(actor))
    for (const statusId of context.shieldBreakBuffs)
      applyStatus(battle, actor, statusId, undefined, actor.id);
  if(context.reactionKind==='follow_up'&&living(actor)){
    const targets=new Set((context.gearImpacts??[]).map(hit=>hit.target));
    for(const rule of specialPassives(actor,'follow_up_hit_status')){
      for(const target of targets)if(living(target))applyStatus(battle,target,rule.statusId,rule.duration,actor.id);
    }
  }
  gearAfterAttack(battle,actor,context,gearIO);
  if(context.reactionKind==='counter'){
    refreshCounterSupport(battle,actor,modeIO);
    gearAfterCounter(battle,actor,gearIO);
    syncTeamStatAuras(battle);
  }
  triggerValmontHitCounters(battle,actor,context);
  triggerShieldSurvivalFollowups(battle,actor,context);
  triggerAllySkillCounters(battle,actor,context);
  triggerReceivedDamageCounters(battle,actor,context);
  triggerGearEchoes(battle,actor,context);
  triggerBlessedResource(battle,context);
  triggerKillRepeat(battle,actor,context);
  triggerSupportChargeFollowups(battle,actor,context);
  if(context.northGuards||context.northAmbush)finishNorthKe4Attack(battle,actor,context,northKe4IO);
}

function northKe4Counter(battle,owner,target,id){
  if(!permitsCounter(battle,target))return;
  const skill=battle.content.abilities[id];
  const context={...attackContext(battle,owner),skill,skillId:id,reaction:true,reactionKind:'counter',primaryTargetId:target.id};
  emitEvent(battle,{type:'reaction',kind:'counter',sourceId:owner.id,targetId:target.id,abilityId:id,label:skill.name});
  write(battle,owner.name+' phản công: '+skill.name+'.');
  for(const effect of skill.effects)applyEffect(battle,owner,[target],effect,0,false,context);
  finishAttackContext(battle,owner,context);
}

function triggerGearEchoes(battle,actor,context){
 if(!living(actor)||context.reaction||context.automatic||!context.skillId||context.skillId.startsWith('$')||context.skill?.activation==='passive')return;
 const send=(recipe,targets,packets)=>{
  if(!targets.length||!packets.length||!reservePvpAutomatic(battle,actor,modeIO))return false;
  const skill={id:'$gear.'+recipe.id,name:recipe.name,target:targets.length>1?'all_enemies':'enemy',activation:'passive',effects:packets};
  const next={...attackContext(battle,actor),pvpRegistered:true,skill,skillId:skill.id,reaction:true,reactionKind:'follow_up',primaryTargetId:targets[0].id};
  emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:actor.id,targetId:targets[0].id,targetIds:targets.map(t=>t.id),abilityId:skill.id,gearEffectId:recipe.id,area:targets.length>1});
  write(battle,actor.name+' '+FOLLOW_UP_LABEL+' bằng '+recipe.name+'.');
  for(const target of targets)for(const packet of packets){if(!living(target)||!living(actor))break;hit(battle,actor,target,packet,0,{area:targets.length>1,reaction:true,actionContext:next});}
  finishAttackContext(battle,actor,next);return true;
 };
 if(context.skill.target==='enemy')for(const r of guardianRecipes(actor,'single_skill_echo')){
  if(actor.gearEffectProcRounds?.[r.effectGroup]===battle.round)continue;
  const primary=getActor(battle,context.primaryTargetId),slot=primary?.formationSlot??0;
  const targets=battle.actors.filter(t=>living(t)&&t.team!==actor.team&&t.id!==context.primaryTargetId).sort((a,b)=>Math.abs((a.formationSlot??0)-slot)-Math.abs((b.formationSlot??0)-slot)||(a.formationSlot??0)-(b.formationSlot??0)).slice(0,r.effect.maxTargets);
  const packets=(context.gearEchoPackets??[]).map(e=>({...e,...copyDamageFlags(e),multiplier:e.multiplier*r.effect.ratio}));
  if(!targets.length||!packets.length)continue;
  (actor.gearEffectProcRounds??={})[r.effectGroup]=battle.round;
  if(!send(r,targets,packets))delete actor.gearEffectProcRounds[r.effectGroup];
 }
 for(const r of guardianRecipes(actor,'debuff_skill_echo')){
  const seen=new Set();for(const h of context.gearImpacts??[]){const target=h.target;if(seen.has(target.id)||!living(target))continue;seen.add(target.id);
   const count=debuffTypeCount(battle.content,target);if(count<r.effect.threshold)continue;
   const packet={type:'damage',...copyDamageFlags(h),scalingStat:'magic',damageType:h.damageType,element:h.element,...(h.elements?.length>1?{additionalElements:h.elements.filter(e=>e!==h.element)}:{}),multiplier:count>=r.effect.highThreshold?r.effect.highRatio:r.effect.ratio};
   send(r,[target],[packet]);
  }
 }
}

// Reaction limits are reserved before creating resources or resolving repeated damage.
function triggerBlessedResource(battle,context){
 for(const id of context.blessedResourceOwners??[]){const owner=getActor(battle,id),p=owner?.passive;if(!living(owner)||p?.type!=='blessed_team_resource')continue;
  const key=Array.from({length:p.perRound},(_,i)=>p.type+':'+i).find(key=>procAvailable(battle,owner,key));if(!key)continue;
  markProc(battle,owner,key);announcePassive(battle,owner,owner.id);changeTeamResource(battle,owner,p.resource,p.amount,teamIO);
 }
}
function createdSwordSoulsThisAction(battle,actor,start=0){
 return (battle.events??[]).slice(start).filter(event=>event.type==='team_resource_created'&&event.resource==='sword_soul'&&event.sourceId===actor.id).reduce((sum,event)=>sum+(event.created??event.amount??0),0);
}
function triggerSoulCreation(battle,actor,amount,io){
 if(amount<=0)return;
 gearSwordSoulCreated(battle,actor,amount,io);
 for(const p of specialPassives(actor,'soul_create_team_base_stat')){
  const stacks=actor.soulCreateStacks??0;
  if(stacks>=p.maxStacks)continue;
  actor.soulCreateStacks=stacks+1;
  for(const ally of battle.actors.filter(a=>a.team===actor.team)){
   ally.baseStats??={...ally.stats};
   for(const key of p.stats??['defense','resistance'])ally.baseStats[key]=(ally.baseStats[key]??ally.stats[key])+p.amount;
  }
  announcePassive(battle,actor);
  write(battle,actor.name+' kích hoạt '+p.name+': toàn đội +'+p.amount+' '+p.stats.map(key=>key==='defense'?'DEF':'RES').join('/')+' căn bản ('+actor.soulCreateStacks+'/'+p.maxStacks+').');
 }
}
function triggerCreationSupport(battle,source,skill,context){
 if(skill.id.startsWith('$')||skill.activation==='passive'||context.reaction||context.automatic)return;
 for(const owner of battle.actors){const p=owner.passive;if(!living(owner)||owner.team!==source.team||owner.id===source.id||!['ally_team_creation','ally_creation_followup'].includes(p?.type)||!context.explicitTeamCreated?.has(p.resource))continue;
  // Keep the first key compatible with saved one-use quotas; all uses share the round clock.
  const limit=p.type==='ally_creation_followup'?(p.perRound??1):1;
  const key=Array.from({length:limit},(_,i)=>i===0?p.type:p.type+':'+i).find(k=>procAvailable(battle,owner,k));if(!key)continue;
  if(p.type==='ally_creation_followup'){
   const target=battle.actors.filter(a=>a.team!==owner.team&&living(a)).sort((a,b)=>b.hp-a.hp||(a.formationSlot??99)-(b.formationSlot??99))[0];
   if(!target||!canTriggerFollowUp(owner,source,target)||!reservePvpAutomatic(battle,owner,modeIO))continue;
   markProc(battle,owner,key);announcePassive(battle,owner,target.id);
   const follow=resolveRankedAbility(battle.content,owner,p.followUpAbility),reaction={...attackContext(battle,owner),pvpRegistered:true,skill:follow,skillId:follow.id,reaction:true,reactionKind:'follow_up',primaryTargetId:target.id};
   emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:target.id,abilityId:follow.id});write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+follow.name+'.');
   for(const effect of follow.effects)applyEffect(battle,owner,[target],effect,0,false,reaction);finishAttackContext(battle,owner,reaction);
   if(living(owner))changeTeamResource(battle,owner,p.resource,p.amount,teamIO);
  }else{markProc(battle,owner,p.type);announcePassive(battle,owner,owner.id);changeTeamResource(battle,owner,p.resource,p.amount,teamIO);applyStatus(battle,owner,p.statusId,p.duration,owner.id);}
 }
}
function triggerKillRepeat(battle,owner,context){
 const p=owner.passive;
 if(!living(owner)||p?.type!=='team_spend_penetration'||context.reaction||context.automatic||context.skillId!==p.repeatAbility)return;
 const powered=(context.teamResourceSpent?.[p.resource]??0)>0&&specialPassives(owner,'team_spend_kill_repeat').some(rule=>rule.abilityIds.includes(context.skillId));
 if(!powered&&(!context.directDefeats?.size||!procAvailable(battle,owner,'kill_repeat')))return;
 if(!powered)markProc(battle,owner,'kill_repeat');
 const repeatKilled=resolveKillRepeat(battle,owner,p);
 if(powered&&(context.directDefeats?.size||repeatKilled)&&living(owner))resolveKillRepeat(battle,owner,p);
}
function resolveKillRepeat(battle,owner,p){
 const targets=battle.actors.filter(a=>a.team!==owner.team&&living(a));if(!targets.length||!reservePvpAutomatic(battle,owner,modeIO))return;
 announcePassive(battle,owner,targets[0].id);
 const skill=resolveRankedAbility(battle.content,owner,p.repeatAbility),reaction={...attackContext(battle,owner),pvpRegistered:true,skill,skillId:skill.id,reaction:true,reactionKind:'follow_up',primaryTargetId:targets[0].id,teamResourceSpent:{[p.resource]:p.virtualSpent}};
 write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+skill.name+' · tính là dùng Hồn Kiếm, không trả chi phí.');
 emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:targets[0].id,targetIds:targets.map(t=>t.id),area:true,abilityId:skill.id});
 for(const effect of skill.effects)applyEffect(battle,owner,targets,effect,0,true,reaction);
 finishAttackContext(battle,owner,reaction);
 return Boolean(reaction.directDefeats?.size);
}
function triggerResourceFollowUp(battle,owner,skill,context){
 const rule=skill.resourceFollowUp;
 // Only this explicitly authored own-skill chain may continue from a reaction.
 if(!rule||context.reaction&&!(context.resourceChain&&rule.chain)||context.automatic||!living(owner)||battle.outcome||!battle.actors.some(t=>t.team!==owner.team&&living(t)))return;
 const key='resource_followup:'+skill.id;
 if(!procAvailable(battle,owner,key)||(owner.resourceValues[rule.resource]??0)<rule.amount)return;
 const repeat=resolveRankedAbility(battle.content,owner,rule.abilityId),self=repeat.target==='self',legal=targetsFor(battle,owner,repeat);
 const anchor=self?owner:legal.find(t=>t.id===context.primaryTargetId&&living(t))??legal.find(living);if(!anchor)return;
 const targets=self?[owner]:splashEnemies(battle,owner,anchor.id);if(!targets.length||!reservePvpAutomatic(battle,owner,modeIO))return;
 markProc(battle,owner,key);owner.resourceValues[rule.resource]-=rule.amount;exclusiveResourceChanged(battle,owner,rule.resource,-rule.amount,specialIO);
 emitEvent(battle,{type:'resource',sourceId:owner.id,targetId:owner.id,resource:rule.resource,amount:-rule.amount,value:owner.resourceValues[rule.resource]});
 write(battle,owner.name+': tiêu '+rule.amount+' '+owner.resources[rule.resource].name+' để nối tiếp '+repeat.name+'.');
 const reaction={...attackContext(battle,owner),pvpRegistered:true,skill:repeat,skillId:repeat.id,reaction:true,reactionKind:'follow_up',resourceChain:rule.chain===true,primaryTargetId:self?context.primaryTargetId:anchor.id};
 const offensive=repeat.effects.some(e=>e.type==='damage');
 emitEvent(battle,{type:'reaction',kind:'follow_up',label:offensive?FOLLOW_UP_LABEL:'Nối tiếp',sourceId:owner.id,targetId:anchor.id,targetIds:targets.map(t=>t.id),area:!self,attack:offensive,abilityId:repeat.id});
 for(const effect of repeat.effects)applyEffect(battle,owner,targets,effect,0,!self,reaction);
 if(offensive)finishAttackContext(battle,owner,reaction);
 if(rule.chain)triggerResourceFollowUp(battle,owner,repeat,reaction);
}

function triggerChanceSkillFollowUp(battle,owner,skill,context,seen=new Set()){
 const rule=skill.chanceFollowUp;
 if(!rule||!living(owner)||battle.outcome||seen.has(skill.id)||seen.size>=8)return;
 const repeat=resolveRankedAbility(battle.content,owner,rule.abilityId),legal=targetsFor(battle,owner,repeat);
 const anchor=legal.find(t=>t.id===context.primaryTargetId&&living(t))??legal.find(living);
 if(!anchor)return;
 const targets=selectedTargets(battle,owner,repeat,anchor.id);
 if(!targets.length)return;
 if(battle.pvpRules&&(battle.pvpTriggers?.round===battle.round?(battle.pvpTriggers.counts[owner.id]??0):0)>=battle.pvpRules.loopGuards.maxAutomaticActionsPerUnitPerRound){reservePvpAutomatic(battle,owner,modeIO);return;}
 seen.add(skill.id);
 const guaranteed=owner.passive?.followUpGuarantee===true&&owner.skillFollowUpState?.guaranteed===true;
 const success=guaranteed||battle.random()<rule.chance;
 if(success&&!reservePvpAutomatic(battle,owner,modeIO))return;
 if(owner.passive?.followUpGuarantee===true)owner.skillFollowUpState={guaranteed:!success};
 emitEvent(battle,{type:'follow_up_roll',sourceId:owner.id,abilityId:skill.id,followUpAbilityId:repeat.id,success,guaranteed});
 if(!success){write(battle,owner.name+': Liên kích chưa thành công'+(owner.passive?.followUpGuarantee?' · lần thử kế tiếp được bảo đảm.':'.'));return;}
 const reaction={...attackContext(battle,owner),pvpRegistered:true,skill:repeat,skillId:repeat.id,reaction:true,reactionKind:'follow_up',primaryTargetId:anchor.id};
 write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+repeat.name+'.');
 emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:anchor.id,targetIds:targets.map(t=>t.id),area:targetsAsGroup(repeat),abilityId:repeat.id});
 for(const effect of repeat.effects)applyEffect(battle,owner,targets,effect,0,targetsAsGroup(repeat),reaction);
 finishAttackContext(battle,owner,reaction);
 triggerChanceSkillFollowUp(battle,owner,repeat,reaction,seen);
}

function triggerShieldHitRepeat(battle,owner,skill,context,originalTargets){
 const rule=exclusivePassive(owner,'shield_hit_repeat',skill.id);
 if(!rule||context.reaction||context.automatic||!living(owner)||battle.outcome||!context.gearImpacts.some(impact=>impact.absorbed>0))return;
 const legal=targetsFor(battle,owner,skill);
 const anchor=legal.find(t=>t.id===context.primaryTargetId)??originalTargets.find(t=>legal.includes(t));
 if(!anchor||!reservePvpAutomatic(battle,owner,modeIO))return;
 const targets=selectedTargets(battle,owner,skill,anchor.id);
 const area=targetsAsGroup(skill),reaction={...attackContext(battle,owner),pvpRegistered:true,skill,skillId:skill.id,reaction:true,reactionKind:'follow_up',primaryTargetId:anchor.id,multiplier:1+rule.ratio};
 write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+skill.name+'.');
 emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:anchor.id,targetIds:targets.map(t=>t.id),area,abilityId:skill.id});
 for(const effect of skill.effects)applyEffect(battle,owner,targets,effect,0,area,reaction);
 finishAttackContext(battle,owner,reaction);
}

function triggerSurvivingTargetRepeat(battle,owner,skill,context){
 if(!skill.survivingTargetRepeat||context.reaction||context.automatic||!living(owner)||battle.outcome)return;
 const target=getActor(battle,context.primaryTargetId),key='surviving_repeat:'+skill.id;
 if(!target||target.team===owner.team||!living(target)||!procAvailable(battle,owner,key)||!reservePvpAutomatic(battle,owner,modeIO))return;
 markProc(battle,owner,key);
 const repeat=resolveRankedAbility(battle.content,owner,skill.id),reaction={...attackContext(battle,owner),pvpRegistered:true,skill:repeat,skillId:repeat.id,reaction:true,reactionKind:'follow_up',primaryTargetId:target.id};
 write(battle,owner.name+' tái kích bằng '+repeat.name+'.');
 emitEvent(battle,{type:'reaction',kind:'follow_up',label:'Tái kích',sourceId:owner.id,targetId:target.id,targetIds:[target.id],area:false,abilityId:repeat.id});
 for(const effect of repeat.effects)applyEffect(battle,owner,[target],effect,0,false,reaction);
 finishAttackContext(battle,owner,reaction);
}
export function moonlightSnapshot(battle){
 const view=structuredClone(battle.moonlight??{});
 for(const [team,state]of Object.entries(view))if(state.active)state.active.statValue=moonlightStat(battle,team,(a,key)=>stat(battle,a,key));
 return view;
}
function moonlightPulse(battle,source,definition,targets,amount,phase,request,commander){
 const options=typeof request==='number'?{multiplier:request}:request??{},base=battle.content.abilities[definition.abilityId];
 // Snapshot each target's debuffs once for the complete batch; exposure is spent at batch end.
 const plan=targets.map(target=>({target,hits:options.hits??moonlightTargetHits(battle.content,definition,target,1)})).filter(p=>p.hits>0);
 if(!plan.length)return false;
 targets=plan.map(p=>p.target);const maxHits=Math.max(...plan.map(p=>p.hits));
 const skill={...base,...(options.targetMode==='selected'?{target:'enemy'}:{}),effects:[{...base.effects[0],...(options.hits!==undefined||definition.debuffHits?{hits:maxHits}:{}),...(options.multiplier!==undefined?{multiplier:options.multiplier}:{}),...(options.primaryMultiplier!==undefined?{primaryMultiplier:options.primaryMultiplier}:{}),...(options.rankDamageFactor!==undefined?{rankDamageFactor:options.rankDamageFactor}:{})}]};
 const primary=targets.find(t=>t.id===options.primaryTargetId)??targets[0],potency=moonlightPotencyMultiplier(battle,source.team,definition.id);
 skill.effects[0].multiplier*=potency;if(skill.effects[0].primaryMultiplier!==undefined)skill.effects[0].primaryMultiplier*=potency;
 const ctx={...attackContext(battle,source),skill,skillId:skill.id,reaction:true,reactionKind:'follow_up',automatic:true,primaryTargetId:primary.id,...(phase==='command'&&commander?{moonlightCommanderId:commander.id}:{})};
 emitEvent(battle,{type:phase==='command'?'reaction':'ability_cast',...(phase==='command'?{kind:'follow_up',label:FOLLOW_UP_LABEL}:{}),sourceId:source.id,...(phase==='command'&&commander?{commanderId:commander.id}:{}),targetId:primary.id,targetIds:targets.map(a=>a.id),abilityId:skill.id,presentation:skill.presentation,area:options.targetMode!=='selected',automaticCast:true,moonlight:true,team:source.team});
 write(battle,phase==='command'&&commander?commander.name+' ra lệnh cho '+source.name+' Liên kích.':source.name+' tấn công · '+(phase==='start'?'đầu vòng':'cuối vòng')+'.');
 for(let i=0;i<maxHits;i++){
  ctx.hitIndex=i;
  for(const {target,hits} of plan){
   if(i>=hits||!living(target)||battle.outcome)continue;
   hit(battle,source,target,primaryDamageEffect({...skill.effects[0],gearPower:amount},target.id===primary.id),i,{area:options.targetMode!=='selected',reaction:true,actionContext:ctx});
  }
 }
 finishAttackContext(battle,source,ctx);
 transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
 return ctx.pvpDenied!==true;
}
function moonlightFollowUp(battle,owner,abilityId){
 const targets=battle.actors.filter(a=>a.team!==owner.team&&living(a));if(!targets.length||!reservePvpAutomatic(battle,owner,modeIO))return;
 const skill=resolveRankedAbility(battle.content,owner,abilityId),ctx={...attackContext(battle,owner),pvpRegistered:true,skill,skillId:skill.id,reaction:true,reactionKind:'follow_up',primaryTargetId:targets[0].id};
 emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:targets[0].id,targetIds:targets.map(a=>a.id),area:true,abilityId:skill.id,presentation:skill.presentation});
 write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+skill.name+'.');
 for(const effect of skill.effects)applyEffect(battle,owner,targets,effect,0,true,ctx);
 finishAttackContext(battle,owner,ctx);
 transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
}
const DEFAULT_DRAW_ROUND_LIMIT = 240;

function startRound(battle) {
  if (battle.round - (battle.roundOffset ?? 0) >= DEFAULT_DRAW_ROUND_LIMIT) {
    battle.outcome = "draw";
    finishEncounterBosses(battle);
    for (const actor of battle.actors) {
      checkCombatMode(battle,actor,"battle_end",modeIO);
      closeFormula(battle,actor,modeIO,"battle_end");
    }
    write(battle, `Trận đấu dừng sau ${DEFAULT_DRAW_ROUND_LIMIT} vòng.`);
    return;
  }
  battle.round += 1;
  battle.phase = "main";
  refreshMirageRoom(battle,applyStatus,living,write);
  northKe4RoundStart(battle,northKe4IO);
  northKe5RoundStart(battle,northKe5IO);
  nirvanaRoundStart(battle,nirvanaIO);
  heatStart(battle,northKe5IO);
  trialRoundStart(battle,{write,emit:emitEvent});
  delete battle.shieldAuraSnapshot;
  battle.categoryUsage = {};
  syncSpeedLocks(battle);
  enterBossHunterModes(battle);
  for(const actor of battle.actors)if(actor.passive?.type==='ally_skill_charge_stance'||actor.passive?.alternatingModes)checkCombatMode(battle,actor,'round_start',modeIO);
  battle.extraTurnGrants = new Set();
  battle.extraTurnUsed = new Set();
  for(const actor of battle.actors)delete actor.pendingExtraTurnCooldown;
  battle.extraPhaseRequired = false;
  expireFormulaFields(battle,modeIO);
  expireRoundEffects(battle,modeIO);
  expireTurnOrderField(battle,modeIO);
  for(const owner of battle.actors){const p=owner.passive;if(!living(owner)||p?.type!=='previous_round_team_spend_buff'||!procAvailable(battle,owner,p.type))continue;
    markProc(battle,owner,p.type);const state=teamResourceState(battle,owner,p.resource),spent=state?.spentRound===battle.round-1?state.spent:0,ratio=Math.min(p.cap,spent*p.perStack);
    if(ratio>0){announcePassive(battle,owner,owner.id);applyStatus(battle,owner,p.statusId,1,owner.id,{appliedModifiers:{[p.stat]:ratio}});}
    if(spent>0)for(const rule of specialPassives(owner,'previous_round_spend_critical_damage')){
      applyStatus(battle,owner,rule.statusId,1,owner.id,{appliedModifiers:{criticalDamageBonus:Math.min(rule.maximum,spent*rule.ratio)}});
    }
  }
  for(const owner of battle.actors){
    if(living(owner) && owner.passive?.type==='guild_leadership'){
      for(const ally of battle.actors){
        if(ally.team!==owner.team || !living(ally) || !isGuildHunter(ally))continue;
        const max=battleMaxMp(battle.content,ally);
        if(ally.mp<max)gainResource(battle,ally,'mp',Math.ceil(max*owner.passive.mpRatio),owner.id);
      }
    }
    if(growRoundAttack(owner,battle.round))announcePassive(battle,owner,owner.id);
    if(battle.round===1&&living(owner)&&owner.passive?.type==='team_damage_guard'&&owner.passive.entryAbility){
      announcePassive(battle,owner,owner.id);
      companionPulse(battle,owner,owner.passive.entryAbility,owner.passive.name,'entry');
    }
  }
  activateRoundExclusiveEffects(battle,teamIO);
  advanceMoonlightCycles(battle,moonlightIO);
  healValmontGuards(battle,{stat,heal:healHp});
  activateRoundGear(battle,{status:applyStatus,heal:healHp,restore:gainResource,emit:emitEvent,write});
  lunarGearRoundStart(battle,{restore:gainResource,emit:emitEvent,write});
  roundSummons(battle,"start",modeIO);
  moonlightRoundStart(battle,modeIO);lunarRoundStart(battle,modeIO);
  if(!battle.outcome)for(const owner of battle.actors)restoreShieldedTeamMp(battle,owner,shieldRoundIO);
  for(const owner of battle.actors){const p=owner.passive;if(!living(owner)||p?.type!=='round_team_resource'||!procAvailable(battle,owner,p.type))continue;
    markProc(battle,owner,p.type);const members=battle.actors.filter(a=>a.team===owner.team&&a.tags?.includes(p.memberTag)).length;
    announcePassive(battle,owner,owner.id);changeTeamResource(battle,owner,p.resource,members>=p.memberThreshold?p.enhancedAmount:p.amount,teamIO);
    if(members>=p.memberThreshold&&p.enhancedTeamMpRatio)for(const ally of battle.actors.filter(a=>a.team===owner.team&&living(a)))gainResource(battle,ally,"mp",Math.floor(battleMaxMp(battle.content,ally)*p.enhancedTeamMpRatio),owner.id);
  }
  for(const owner of battle.actors)checkCombatMode(battle,owner,'team_resource_changed',modeIO);
  settleAllySkillFollowUps(battle);
  settleMoonlight(battle,moonlightIO);
  pulseMoonlight(battle,"start",moonlightIO);
  settleMoonlight(battle,moonlightIO);
  if (checkOutcome(battle)) return;
  cleanupTurnDelegations(battle);grantDelegationExtraTurns(battle,{write,emit:emitEvent});
  battle.queue = orderActorIds(battle,battle.actors.filter(actor=>living(actor)&&actor.northKe4!=='tail_part'&&actor.northKe5!=='thicket'&&!actor.heatRelay).map(actor=>actor.id));
  encounterBossRoundStart(battle,{write,emit:emitEvent});
  battle.mainTurnOrder = [...battle.queue];
  battle.cursor = 0;
  for (const actor of battle.actors) {
    for (const id of Object.keys(actor.cooldowns))
      actor.cooldowns[id] = Math.max(0, actor.cooldowns[id] - 1);
  }
  write(battle, `— Vòng Chính ${battle.round} —`);
  announceNorthernArts(battle, (actor, skill) => abilityAvailability(battle, actor, skill).ok, { write, emit: emitEvent });
  beginTurn(battle);
}

function announcePassive(battle,source,targetId,label=source?.passive?.name) {
  if (source?.passive && label) emitEvent(battle,{type:"passive",sourceId:source.id,targetId,label});
}

function healHp(...args) {
  return resolveHpHealing(...args)?.amount ?? 0;
}

// A valid heal can land at full HP. Only the actual gain counts toward healing totals.
function resolveHpHealing(battle, target, requested, sourceId, label = "", gearOrigin=null, periodic=false) {
  if (!living(target)||isInAgony(target)) return null;
  if(externalHealingBlocked(target,sourceId)){
    emitEvent(battle,{type:'healing_blocked',sourceId,targetId:target.id});
    write(battle,target.name+': Thế Chấp chỉ cho phép tự hồi HP.');return null;
  }
  const effective=receivedSupport(battle.content,target,requested,"healingReceivedReduction");
  const {paid,remaining}=payLifeDebt(target,effective);
  if(paid>0){
    emitEvent(battle,{type:'life_debt_paid',sourceId,targetId:target.id,amount:paid,remaining:lifeDebt(target)});
    write(battle,`${target.name} thanh toán ${paid} Thế Chấp${label ? " từ " + label : ""}, còn ${lifeDebt(target)} HP.`);
  }
  const amount = Math.min(Math.max(0,target.stats.maxHp - target.hp),remaining);
  target.hp += amount;
  const healer=getActor(battle,sourceId),passive=healer?.passive;
  if (amount > 0) {
    if (label && (passive?.name===label || passive?.type==="shield_break_heal")) announcePassive(battle,healer,target.id,label);
    emitEvent(battle, { type: "heal", targetId: target.id, sourceId, amount });
  }
  const guard=passive?.healGuard;
  if (remaining>0 && guard && living(healer) && healer.team===target.team) {
    applyStatus(battle,target,guard.status,guard.duration,sourceId);
  }
  if (amount>0 && target.passive?.type === "ally_heal_mp" && healer && healer.id !== target.id && healer.team === target.team && procAvailable(battle,target,"ally_heal_mp")) {
    markProc(battle,target,"ally_heal_mp");
    announcePassive(battle,target,target.id);
    gainResource(battle,target,"mp",Math.ceil(battleMaxMp(battle.content,target) * target.passive.ratio),target.id);
  }
  if(!periodic&&requested>0&&passive?.type==='full_hp_heal_cleanse'&&living(healer)&&healer.team===target.team&&target.hp>=target.stats.maxHp){
    const removed=takeDebuffs(battle.content,target,passive.count);
    if(removed.length){
      clampBattleMp(battle.content,target);
      announcePassive(battle,healer,target.id);
      emitEvent(battle,{type:'cleanse',sourceId:healer.id,targetId:target.id,statusIds:removed.map(s=>s.id),amount:removed.length});
      write(battle,target.name+': '+passive.name+' giải '+removed.map(s=>battle.content.statuses[s.id].name).join(', ')+'.');
    }
  }
  if(amount>0&&gearOrigin)gearHealingOccurred(battle,healer,target,amount,gearOrigin,gearIO);
  write(battle, `${target.name} hồi ${amount} HP${label ? " từ " + label : ""}.`);
  return {amount, available:remaining};
}

// Healing also restores MP to the healed ally, based on the HP Amaryllis authored for that target.
function grantHealMp(battle, healer, target, healed) {
  const passive = healer.passive;
  if (passive?.type !== "heal_mp_regen" || !living(healer) || !living(target) || target.team !== healer.team || healed <= 0) return;
  const want = Math.min(passive.cap, Math.floor(healed * passive.ratio));
  if (want <= 0) return;
  announcePassive(battle, healer, target.id);
  gainResource(battle, target, "mp", want, healer.id);
}

function beginTurn(battle) {
  delete battle.delegatedTurn;
  cleanupTurnDelegations(battle);
  const owner=getActor(battle,battle.queue[battle.cursor]);
  if(!owner)return;
  if(battle.phase==='main'&&boundAlly(battle,owner)){
    // The original slot still owns Rotary's DoT, durations and mode clock.
    if(!beginActorTurn(battle,owner,true))return;
    cleanupTurnDelegations(battle);
    const target=boundAlly(battle,owner);
    if(target){
      finishStatuses(battle,owner,[...owner.statuses],false);spendModeTurn(owner,battle.phase);
      for(const a of battle.actors)checkCombatMode(battle,a,'action_end',modeIO);
      endTurnPassive(battle,owner);
      battle.delegatedTurn={ownerId:owner.id,actorId:target.id,round:battle.round,phase:battle.phase,cursor:battle.cursor};
      write(battle,target.name+' nhận lượt chính từ '+owner.name+' qua Voodoo.');
      emitEvent(battle,{type:'turn_delegated',sourceId:owner.id,targetId:target.id,label:'Voodoo'});
      beginActorTurn(battle,target);return;
    }
    // A link can end during turn-start reactions; Rotary keeps the prepared slot.
    skipStunnedTurn(battle,owner);return;
  }
  beginActorTurn(battle,owner);
}
function skipStunnedTurn(battle,actor){
  const stagger=consumeNorthKe4Stagger(battle,actor,northKe4IO);
  if(!stagger&&!flag(battle,actor,'skipTurn'))return false;
  const asleep=activeStatuses(actor).some(status=>status.id==='north7_sleep')&&battle.phase==='main';
  write(battle, `${actor.name} ${stagger?'mất lượt do vỡ giáp.':asleep?'ngủ quên, mất lượt chính.':'bị choáng, mất lượt hành động.'}`);
  if(stagger)transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
  finishStatuses(battle,actor,[...actor.statuses],false);battle.actionCount++;
  spendModeTurn(actor,battle.phase);for(const member of battle.actors)checkCombatMode(battle,member,'action_end',modeIO);
  finishBossRitualTurn(battle,actor);
  endTurnPassive(battle,actor);advance(battle);return true;
}
function effectDamageVulnerability(battle,target,effect){
 return damageFlags(effect).effectDamage
  ?incomingDamageMultiplier(modifier(battle,target,'effectDamageTakenBonus'))
  :1;
}

function incomingDamageByKind(battle,target,effect){
 return incomingDamageKindMultiplier(target,effect)*effectDamageVulnerability(battle,target,effect);
}

function advanceAllyClock(battle,source,target){
  if(!source||source.team===target.team||!battle.content.characters[source.definitionId])return;
  for(const owner of battle.actors){
    if(owner.passive?.type!=='ally_damage_clock'||owner.team!==source.team||owner.id===source.id||
      !living(owner)||owner.activeMode||owner.clockRound===battle.round||owner.resourceValues.hours>=12)continue;
    owner.clockRound=battle.round;
    gainResource(battle,owner,'hours',3,source.id);
  }
}

function beginActorTurn(battle,actor,delegating=false) {
  if (!actor) return false;
  checkCombatMode(battle,actor,"turn_start",modeIO);
  if (battle.phase === "extra") battle.extraTurnUsed.add(actor.id);
  // Poison resolves before any regeneration or turn-start passive, even after its source falls.
  for (const status of [...actor.statuses]) {
    const definition = battle.content.statuses[status.id];
    if (!definition.damageOverTime) continue;
    const periodicSource=getActor(battle,status.sourceId),periodicEffect=moonlightDamageEffect(battle,periodicSource,{...definition.damageOverTime});
    const lunarPeriodic=(1+(activeCombatMode(periodicSource)?.damageAmplification??0))*(1-lunarTeamGearGuard(battle,actor))*lunarBaseDamageMultiplier(battle,periodicSource,periodicEffect)*lunarOutgoingAmp(battle,periodicSource,periodicEffect)*lunarIncomingMultiplier(battle,actor,periodicEffect);
    if(blocksFoamDamage(actor,periodicEffect))continue;
    const critical=resolveCritical(battle,periodicSource,periodicEffect,{},false,suppressNorthernCrit(battle,periodicSource,actor));
    const periodicNativeReduction=actor.passive?.appliesToPeriodic?actor.passive.amount:0;
    const requested=Math.floor(Math.floor(incomingDamageByKind(battle,actor,periodicEffect)*lunarPeriodic*status.potency*(status.stacks??1)*bossIncomingMultiplier(actor)*incomingDamageMultiplier(modifier(battle,actor,"damageTakenBonus"))*northernMoonResistance(actor,periodicEffect)*(1-clamp(agonyReduction(actor)+northernAgonyGuard(actor,periodicEffect)+periodicNativeReduction+teamDamageGuard(battle,actor.team),0,.75)))*critical.multiplier*nirvanaDamageMultiplier(periodicSource,actor));
    const periodicPower=!northKe5Targetable(actor)||blockNorthKe4Damage(battle,periodicSource,actor,periodicEffect,null,northKe4IO)?0:Math.floor(requested*northKe4Incoming(battle,actor,periodicEffect,false)*northKe7Incoming(battle,actor));
    const periodicCap=applyPvpDamageCap(battle,getActor(battle,status.sourceId),actor,periodicPower,battle.pvpRules?pvpPeriodicContext(battle,getActor(battle,status.sourceId),actor):{},false,modeIO);
    const life=applyLifeDamage(battle,actor,periodicCap.amount>0?periodicCap.amount:status.potency>0&&isInAgony(actor)?1:0,{element:periodicEffect.element,elements:damageElements(periodicEffect),healthFloor:bossHealthFloor(actor)},{write,emit:emitEvent});
    const amount=life.hpLost+life.maxHpLost;
    heatDamage(battle,actor,amount);
    if(amount>0)advanceAllyClock(battle,periodicSource,actor);
    observeNorthKe4Hit(battle,periodicSource,actor,periodicEffect,{power:periodicCap.amount,actual:amount,absorbed:0},null,northKe4IO);
    nirvanaHit(battle,periodicSource,actor,periodicEffect,periodicCap.amount,nirvanaIO);
    maybeEnterContingency(battle,actor,life.hpLost);
    recordMoonlightDamage(battle,getActor(battle,status.sourceId),actor,periodicEffect,amount,moonlightIO);
    status.remaining -= 1;
    emitEvent(battle, {
      type: "damage",
      targetId: actor.id,
      sourceId: status.sourceId,
      amount,
      absorbed: 0,
      weakness: false,
      ...(critical.critical?{critical:true,criticalMultiplier:critical.multiplier}:{}),
      periodic: true, ...damageFlags(periodicEffect), damageFlags:damageFlags(periodicEffect),
      element:periodicEffect.element, ...(periodicEffect.additionalElements?{elements:damageElements(periodicEffect)}:{}),
      ...(periodicCap.info?{pvpDamage:periodicCap.info}:{}),
      ...(life.maxHpLost?{maxHpDamage:life.maxHpLost}:{}),
    });
    write(battle, `${actor.name} mất ${amount} ${life.maxHpLost?"HP tối đa":"HP"} vì ${definition.name}${critical.critical?" (Bạo Kích)":""}.`);
    if(amount>0) gearHpLoss(battle,actor,actor.hp,gearIO);
    if(amount>0&&critical.critical&&periodicSource?.team!==actor.team)rewardAlliedCritical(battle,periodicSource,{dealtCriticalDamage:true},criticalSupportIO);
    transitionBossPhases(battle, { write, restoreMp: gainResource, emit:emitEvent });
    if (status.remaining <= 0)
      actor.statuses = actor.statuses.filter((item) => item !== status);
    if (!living(actor)) {
      if(tryVengefulRevive(battle,actor))continue;
      actor.statuses = actor.statuses.filter(
        (item) => !battle.content.statuses[item.id].turnStartAbility,
      );
      onActorDefeated(battle,getActor(battle,status.sourceId),actor);
      write(battle, `${actor.name} gục xuống vì ${definition.name}.`);
      advance(battle); // Skip the defeated actor, including a last-enemy victory.
      return false;
    }
  }
  if(battle.phase==='extra'&&actor.pendingExtraTurnCooldown){
    const {amount,sourceId}=actor.pendingExtraTurnCooldown;
    delete actor.pendingExtraTurnCooldown;
    reduceCooldowns(battle,sourceId,actor,amount);
  }
  supportTurnStart(battle,actor,{announce:announcePassive,restore:gainResource,maxMp:battleMaxMp});
  if(battle.phase==='main'&&living(actor)&&actor.enhancementEffects?.mp_regen){
    gainResource(battle,actor,'mp',Math.ceil(battleMaxMp(battle.content,actor)*actor.enhancementEffects.mp_regen));
  }
  for(const rule of specialPassives(actor,'turn_team_resource_mp')){
    changeTeamResource(battle,actor,rule.teamResourceId,rule.amount,teamIO);
    for(const ally of battle.actors.filter(ally=>ally.team===actor.team&&living(ally)))gainResource(battle,ally,'mp',Math.ceil(battleMaxMp(battle.content,ally)*rule.ratio),actor.id);
  }
  gearMainTurn(battle,actor,gearIO);
  const passive = actor.passive;
  if (passive?.type === 'turn_start_highest_hp_debuff') {
    const target = targetsFor(battle, actor, {target:'all_enemies'}).reduce((highest, candidate) =>
      !highest || candidate.hp * highest.stats.maxHp > highest.hp * candidate.stats.maxHp ? candidate : highest, null);
    if (target) {
      announcePassive(battle,actor,target.id);
      withDebuffBatch(battle,{},()=>applyStatus(battle,target,passive.statusId,1,actor.id));
    }
  }
  if (
    passive?.type === "magic_followup_mp" &&
    actor.resourceValues[passive.resource] >= passive.threshold
  ) {
    const consumed = actor.resourceValues[passive.resource];
    actor.resourceValues[passive.resource] = 0;
    announcePassive(battle,actor);
    write(
      battle,
      `${actor.name} kích hoạt ${passive.name}, tiêu ${consumed} ${actor.resources[passive.resource].name}: hồi ${Math.round(passive.mpRestoreRatio * 100)}% MP tối đa toàn đội.`,
    );
    for (const ally of battle.actors.filter(
      (ally) => ally.team === actor.team && living(ally),
    )) {
      gainResource(
        battle,
        ally,
        "mp",
        Math.round(battleMaxMp(battle.content,ally) * passive.mpRestoreRatio),
        actor.id,
      );
    }
  }
  for (const status of [...actor.statuses]) {
    const definition = battle.content.statuses[status.id];
    if (definition.regen && (definition.durationClock!=='main_turn'||battle.phase==='main')) {
      healHp(battle,actor,actor.stats.maxHp*definition.regen*(status.regenHealMultiplier??1),status.sourceId,definition.name,null,true);
      if(status.regenMpRatio&&!isInAgony(actor))gainResource(battle,actor,'mp',Math.ceil(battleMaxMp(battle.content,actor)*status.regenMpRatio),status.sourceId);
    }
  }
  if (actor.pendingExclusiveHeal) {
    const pending = actor.pendingExclusiveHeal;
    delete actor.pendingExclusiveHeal;
    healHp(battle, actor, actor.stats.maxHp * pending.ratio, pending.sourceId, pending.name, null, true);
  }
  for (const status of [...actor.statuses]) {
    const abilityId = battle.content.statuses[status.id].turnStartAbility;
    if (!abilityId) continue;
    const growth = actor.passive;
    if (growth?.type === "field_growth" && growth.statusId === status.id) {
      status.growth = Math.min(growth.maxStacks, (status.growth ?? 0) + 1);
      const label = {
        attack: "ATK",
        magic: "MAG",
        defense: "DEF",
        resistance: "RES",
        speed: "SPD",
      }[growth.stat];
      write(
        battle,
        `${actor.name}: ${growth.name} +${Math.round(status.growth * growth.ratio * 100)}% ${label}.`,
      );
    }
    const skill = battle.content.abilities[abilityId];
    const context = {
      ...attackContext(battle, actor),
      attackBuffs: [],
      multiplier: 1,
      automatic: true,
    };
    write(
      battle,
      `${actor.name} kích hoạt ${skill.name} từ ${battle.content.statuses[status.id].name}.`,
    );
    const targets = targetsFor(battle, actor, skill);
    emitEvent(battle,{type:"ability_cast",sourceId:actor.id,abilityId:skill.id,label:skill.name,attack:true,automaticCast:true,area:targetsAsGroup(skill),targetId:targets[0]?.id,presentation:skill.presentation});
    context.skillId=skill.id;context.skill=skill;
    for (const effect of skill.effects) {
      for (const target of targets)
        for (let i = 0; i < (effect.hits ?? 1) && living(target); i++)
          hit(battle, actor, target, effect, 0, {
            reaction: true,
            area: true,
            actionContext: context,
          });
    }
    exclusiveAutomaticHit(battle,actor,skill.id,context.gearImpacts?.some(h=>h.lostHp+h.absorbed>0),specialIO);
    finishAttackContext(battle, actor, context);
    transitionBossPhases(battle, { write, restoreMp: gainResource, emit:emitEvent });
    if (checkOutcome(battle)) return false;
  }
  const followed=settleAllySkillFollowUps(battle);
  settleMoonlight(battle,moonlightIO);
  if(followed&&checkOutcome(battle))return false;
  if(followed&&!living(actor)){advance(battle);return false;}
  if(!delegating){
    if(skipStunnedTurn(battle,actor))return false;
    gearFirstMainTurn(battle,actor,gearIO);
  }
  return true;
}

function endTurnPassive(battle, actor) {
  gearTurnEnd(battle,actor,gearIO);
  const passive = actor.passive;
  if (!living(actor) || passive?.type !== "end_turn_mp_regen") return;
  announcePassive(battle,actor);
  write(battle, `${actor.name} kích hoạt ${passive.name} cuối lượt.`);
  for (const ally of battle.actors.filter(
    (target) => target.team === actor.team && living(target),
  )) {
    const multiplier = ally.tags?.includes(passive.tag)
      ? passive.tagMultiplier
      : 1;
    gainResource(
      battle,
      ally,
      "mp",
      Math.ceil(battleMaxMp(battle.content,ally) * passive.ratio * multiplier),
      actor.id,
    );
  }
}

function tryVengefulRevive(battle,target){
 const passive=target?.passive;
 if(passive?.type!=='vengeful_revive')return false;
 if(battle.round<(target.vengefulReadyRound??0))return false;
 const status=battle.content.statuses[passive.statusId];
 if(!status?.maxStacks||status.maxStacks<(passive.stacks??5))return false;
 const ratio=passive.hpRatio??1;
 target.hp=Math.max(1,Math.min(target.stats.maxHp,Math.round(target.stats.maxHp*ratio)));
 target.mp=battleMaxMp(battle.content,target);
 target.shield=0;target.shieldSourceId=null;delete target.shieldExpiresAfterRound;
 clearLifeDebt(target);
 target.statuses=[];
 applyStatus(battle,target,passive.statusId,undefined,target.id,{stacks:passive.stacks??5});
 applyEffect(battle,target,[target],{type:'grant_extra_turn'},0,false);
 for(const exclusive of specialPassives(target,'on_revive_reset_cooldown')){
  target.cooldowns??={};
  for(const id of exclusive.abilityIds??[])target.cooldowns[id]=0;
 }
 target.vengefulReadyRound=battle.round+(passive.cooldownRounds??5);
 syncSpeedLocks(battle);
 announcePassive(battle,target);
 write(battle,`${target.name} hồi sinh ngay lập tức, nhận Lượt Thêm và ${passive.stacks??5} Ám Ảnh.`);
 emitEvent(battle,{type:'revive',targetId:target.id,sourceId:target.id,fallen:true,amount:target.hp,mp:target.mp});
 return true;
}
function onActorDefeated(battle,killer,target) {
  observeNorthKe4Defeat(battle,target,northKe4IO);
  northKe5Defeat(battle,target,northKe5IO);
  cleanupTurnDelegations(battle);
  clearLifeDebt(target);
  syncSpeedLocks(battle);
  if(target.addTag==='web_anchor'&&!battle.actors.some(actor=>actor.addTag==='web_anchor'&&living(actor))){
    for(const ally of battle.actors.filter(actor=>actor.team==='party'&&living(actor)))ally.statuses=ally.statuses.filter(status=>status.id!=='east_web_tether');
    write(battle,'Nhện giăng tơ bị hạ: toàn bộ Tơ Trói tan biến.');
  }
  if(target.addTag==='orochi_head'){
    const boss=battle.actors.find(actor=>actor.id===target.summonedBy);
    if(boss&&living(boss)){applyStatus(battle,boss,'east_head_severed',3,target.id);write(battle,'Một đầu xà bị chém: Orochi suy yếu.');}
  }
  const passive=killer?.passive;
  if (!killer || killer.team===target.team || passive?.type!=="kill_mp_discount" || killer.statuses.some(status=>status.id===passive.statusId)) return;
  announcePassive(battle,killer);
  applyStatus(battle,killer,passive.statusId,undefined,killer.id);
  write(battle,killer.name+" kích hoạt "+passive.name+": giảm "+Math.round(passive.ratio*100)+"% MP tiêu hao.");
}

// Shared revival: restore the whole team at the authored ratios, bringing the fallen back.
// Revived actors do not gain a turn in the current round; the next round rebuilds the queue.
function reviveTeam(battle, actor, effect, actionContext) {
  const hpRatio = effect.hpRatio ?? 1, mpRatio = effect.mpRatio ?? 1;
  for (const ally of battle.actors.filter(item => item.team === actor.team)) {
    if (ally.stats.maxHp <= 0) continue;
    const fallen = !living(ally);
    // Living allies with a self-only pact retain their debt/HP even under team restoration.
    // Revival of an actually fallen ally is allowed: defeat already clears its debt.
    if(!fallen&&externalHealingBlocked(ally,actor.id)){
      healHp(battle,ally,0,actor.id);
      gainResource(battle,ally,'mp',Math.max(0,Math.round(battleMaxMp(battle.content,ally)*mpRatio)-ally.mp),actor.id);
      continue;
    }
    if (fallen) {
      ally.shield = 0;ally.shieldSourceId = null;delete ally.shieldExpiresAfterRound;
    }
    // Revival clears every status on an actually fallen ally. Living allies keep their
    // non-debt statuses; only the mortgage ledger is paid by the restoration.
    ally.statuses = fallen
      ? []
      : ally.statuses.filter(status => !battle.content.statuses[status.id].healingDebt);
    clearLifeDebt(ally);
    ally.hp = Math.max(1, Math.round(ally.stats.maxHp * hpRatio));
    ally.mp = Math.round(battleMaxMp(battle.content, ally) * mpRatio);
    clampBattleMp(battle.content, ally);
    write(battle, fallen
      ? `${ally.name} hồi sinh với ${ally.hp} / ${ally.stats.maxHp} HP và ${ally.mp} MP.`
      : `${ally.name} được hồi đầy: ${ally.hp} / ${ally.stats.maxHp} HP, ${ally.mp} MP.`);
    emitEvent(battle, {type:'revive',targetId:ally.id,sourceId:actor.id,fallen,amount:ally.hp,mp:ally.mp,abilityId:actionContext?.skillId});
  }
  syncSpeedLocks(battle);
}

function checkOutcome(battle) {
  settleNorthKe8Return(battle,northKe8IO);
  settleAllySkillFollowUps(battle);
  retireDefeatedSummons(battle);
  syncGodStats(battle);
  cleanupTurnDelegations(battle);
  syncTeamStatAuras(battle);
  observeTrialDefeat(battle,{write,emit:emitEvent});
  observeEncounterBosses(battle,{write,emit:emitEvent});
  const encounter = battle.content.encounters[battle.encounterId];
  const surrendered = encounter?.victoryEnemyId && battle.actors.some(actor =>
    actor.team === 'enemy' && actor.definitionId === encounter.victoryEnemyId && !living(actor));
  if (godVictory(battle) || surrendered || !battle.actors.some(actor => actor.team === 'enemy' && living(actor))) {
    if (!battle.outcome && !battle.continuesOnVictory && encounter?.victoryLog) write(battle, encounter.victoryLog);
    battle.outcome = 'victory';
  }
  else if (
    !battle.actors.some((actor) => actor.team === "party" && living(actor))
  )
    battle.outcome = "defeat";
  for (const actor of battle.actors) {
    if(!living(actor)||(battle.outcome&&!(battle.outcome==='victory'&&battle.continuesOnVictory)))clearLifeDebt(actor);
    checkCombatMode(battle,actor,battle.outcome ? "battle_end" : "owner_state",modeIO);
    if (!living(actor) || (battle.outcome && !(battle.outcome==='victory' && battle.continuesOnVictory))) closeFormula(battle,actor,modeIO,!living(actor)?'owner_ko':'battle_end');
  }
  if(battle.outcome){
    for(const actor of battle.actors)if(actor.heat)clearHeat(battle,actor);
    retireDefeatedSummons(battle);
    finishEncounterBosses(battle);
  }
  return battle.outcome;
}

function advance(battle) {
  settleAllySkillFollowUps(battle);
  settleMoonlight(battle,moonlightIO);
  delete battle.delegatedTurn;
  if (checkOutcome(battle)) return;
  battle.cursor += 1;
  while (
    battle.cursor < battle.queue.length &&
    !living(getActor(battle, battle.queue[battle.cursor]))
  )
    battle.cursor += 1;
  if (battle.cursor >= battle.queue.length) finishPhase(battle);
  else beginTurn(battle);
}

function triggerExtraPhasePassives(battle) {
  for(const id of battle.queue){
    const actor=getActor(battle,id),p=actor?.passive;
    if(!living(actor)||p?.type!=='extra_phase_resource_buff'||!procAvailable(battle,actor,p.type))continue;
    markProc(battle,actor,p.type);announcePassive(battle,actor,actor.id);
    changeTeamResource(battle,actor,p.resource,p.amount,teamIO);
    applyStatus(battle,actor,p.statusId,p.duration,actor.id);
  }
}

// The phase boundary is independent of recipient survival: even an empty extra phase resolves.
function finishPhase(battle) {
  if (checkOutcome(battle)) return;
  if (battle.phase === "main" && battle.extraPhaseRequired) {
    battle.phase = "extra";
    battle.queue = orderActorIds(battle,battle.actors.filter(actor => living(actor) && battle.extraTurnGrants.has(actor.id)).map(actor=>actor.id));
    battle.cursor = 0;
    write(battle, `— Vòng Phụ ${battle.round} —`);
    emitEvent(battle, { type: "phase", phase: "extra", round: battle.round });
    triggerExtraPhasePassives(battle);
    if (battle.queue.length) { beginTurn(battle); return; }
  }
  finishMainRound(battle);
}

function finishMainRound(battle) {
  if (checkOutcome(battle) || battle.endOfRoundResolvedRound === battle.round) return;
  battle.endOfRoundResolvedRound = battle.round;
  roundSummons(battle,"end",modeIO);
  if (checkOutcome(battle)) return;
  expireRoundSummons(battle,modeIO);
  for (const actor of battle.actors) if(!actor.combatModes?.[actor.activeMode]?.moonlightField&&!actor.combatModes?.[actor.activeMode]?.roundEndAbility)checkCombatMode(battle,actor,"round_end",modeIO);
  for (const source of battle.actors.filter(living)) {
    for(const rule of specialPassives(source,'round_base_guard_growth'))source.signatureGuardRounds=Math.min(rule.maxStacks,(source.signatureGuardRounds??0)+1);
    const passive = source.passive;
    for(const exclusive of exclusivePassives(source).filter(p=>p.type==='end_round_shielded_mp')){
      const shielded=battle.actors.filter(ally=>ally.team===source.team&&living(ally)&&ally.shield>0).length;
      if(!shielded)continue;
      const amount=Math.ceil(battleMaxMp(battle.content,source)*exclusive.ratio*shielded);
      write(battle,source.name+' kích hoạt '+exclusive.name+': hồi '+amount+' MP ('+shielded+' thành viên có khiên).');
      gainResource(battle,source,'mp',amount,source.id);
    }
    if(passive?.type==='water_ally_mp'){
      const waterAllies=battle.actors.filter(ally=>ally.team===source.team&&living(ally)&&(passive.countsSelf||ally.id!==source.id)&&ally.element==='water').length;
      if(waterAllies>0){
        announcePassive(battle,source);
        const ratio=passive.ratio*waterAllies;
        write(battle,source.name+' kích hoạt '+passive.name+': hồi '+Math.round(ratio*100)+'% MP toàn đội ('+waterAllies+' đồng đội Thủy).');
        for(const ally of battle.actors.filter(a=>a.team===source.team&&living(a)))gainResource(battle,ally,'mp',Math.ceil(battleMaxMp(battle.content,ally)*ratio),source.id);
      }
      continue;
    }
    if(passive?.type==='round_category_mp'){
      const categories=battle.categoryUsage?.[source.team];
      if((categories?.size??0)>=passive.requiredCategories){
        announcePassive(battle,source);
        write(battle,source.name+' kích hoạt '+passive.name+': hồi '+Math.round(passive.ratio*100)+'% MP toàn đội ('+categories.size+'/3 nhóm kỹ năng).');
        for(const ally of battle.actors.filter(a=>a.team===source.team&&living(a)))gainResource(battle,ally,'mp',Math.ceil(battleMaxMp(battle.content,ally)*passive.ratio),source.id);
      }
      continue;
    }
    if(passive?.type==='spent_resource_team_mp'){
      const ratio=Math.min(passive.cap,teamResourceSpent(battle,source,passive.resource)*passive.perStack);
      if(ratio>0){announcePassive(battle,source);write(battle,source.name+' kích hoạt '+passive.name+': hồi '+Math.round(ratio*100)+'% MP toàn đội.');for(const ally of battle.actors.filter(a=>a.team===source.team&&living(a)))gainResource(battle,ally,'mp',Math.ceil(battleMaxMp(battle.content,ally)*ratio),source.id);}
      continue;
    }
    if (passive?.type === "end_round_team_mp") {
      announcePassive(battle,source);
      write(battle,source.name+" kích hoạt "+passive.name+" cuối Vòng.");
      for (const ally of battle.actors.filter(item=>living(item) && item.team===source.team)) gainResource(battle,ally,"mp",Math.ceil(battleMaxMp(battle.content,ally)*passive.ratio),source.id);
      continue;
    }
    if (passive?.type !== "end_round_lowest_mp") continue;
    const target = battle.actors.filter(actor => living(actor) && actor.team === source.team && battleMaxMp(battle.content,actor) > 0)
      .sort((a,b) => a.mp / battleMaxMp(battle.content,a) - b.mp / battleMaxMp(battle.content,b))[0];
    if (target) {
      announcePassive(battle,source,target.id);
      write(battle, `${source.name} kích hoạt ${passive.name} cuối Vòng.`);
      gainResource(battle, target, "mp", Math.ceil(battleMaxMp(battle.content,target) * passive.ratio), source.id);
    }
  }
  if(northKe5RoundEnd(battle,northKe5IO)&&checkOutcome(battle))return;
  expireFormulaFields(battle,modeIO,true);
  expireRoundEffects(battle,modeIO,true);
  expireTurnOrderField(battle,modeIO,true);
  expireAgony(battle,{write,emit:emitEvent});
  trialRoundEnd(battle,{write,emit:emitEvent,maxMp:battleMaxMp,restore:gainResource,heal:healHp,shield:(b,a,flat)=>applyEffect(b,a,[a],{type:'shield',flat},0,false),pulse:(b,a,effect)=>{const ctx={...attackContext(b,a),skillId:'$trial_echo',reaction:true,automatic:true};for(const target of b.actors.filter(t=>t.team!==a.team&&living(t)))hit(b,a,target,effect,0,{area:true,reaction:true,actionContext:ctx});finishAttackContext(b,a,ctx);}});
  if(checkOutcome(battle))return;
  settleMoonlight(battle,moonlightIO);
  pulseMoonlight(battle,"end",moonlightIO);
  if(checkOutcome(battle))return;
  moonlightRoundEnd(battle,{...modeIO,maxMp:battleMaxMp});lampkeeperRoundEnd(battle,modeIO);
  lunarRoundEnd(battle,modeIO);if(checkOutcome(battle))return;
  for(const actor of battle.actors)if(actor.combatModes?.[actor.activeMode]?.moonlightField||actor.combatModes?.[actor.activeMode]?.roundEndAbility)checkCombatMode(battle,actor,'round_end',modeIO);
  expireWaningBuffs(battle,{emit:emitEvent,write});
  godRoundEnd(battle,{heal:healHp,write,emit:emitEvent,warn:announceTrialMechanic});
  if(checkOutcome(battle))return;
  activateEndRoundGear(battle,gearIO);
  expireMoonlight(battle,moonlightIO);
  const followed=settleAllySkillFollowUps(battle);
  settleMoonlight(battle,moonlightIO);
  if(followed&&checkOutcome(battle))return;
  nirvanaRoundEnd(battle,nirvanaIO);
  if(heatEnd(battle,northKe5IO,releaseHeat)&&checkOutcome(battle))return;
  if(tideEnd(battle,write)){checkOutcome(battle);return;}
  emitEvent(battle, { type: "round_end", round: battle.round });
  write(battle, `— Kết thúc Vòng Chính ${battle.round} —`);
  if(judgeTournamentLimit(battle))return;
  if(battle.arena&&battle.round>=battle.arena.maxRounds){battle.outcome='draw';write(battle,'Đã hết giới hạn vòng · Hòa.');checkOutcome(battle);return;}
  startRound(battle);
}

export function targetsFor(battle, actor, skill) {
  skill=formationAbility(skill,actor);
  if (skill.target === "self") return living(actor) ? [actor] : [];
  if (skill.target === "adjacent_allies") return adjacentAllies(battle,actor);
  const allies = skill.target === "ally" || skill.target === "all_allies";
  let targets = battle.actors.filter(
    (target) =>
      living(target) &&
      (allies ? target.team === actor.team : target.team !== actor.team && northKe4Targetable(battle,target) && northKe5Targetable(target) &&
        (skill.target==='all_enemies'||!isAirborne(target))),
  );
  if(skill.targetElements)targets=targets.filter(target=>skill.targetElements.includes(target.element));
  if(skill.targetElement)targets=targets.filter(target=>target.element===skill.targetElement);
  if(skill.excludedTargetElements)targets=targets.filter(target=>!skill.excludedTargetElements.includes(target.element));
  if(skill.targetTag)targets=targets.filter(target=>target.tags?.includes(skill.targetTag));
  if(skill.excludeSelf)targets=targets.filter(target=>target.id!==actor.id);
  if (skill.requiresTargetStatus) targets = targets.filter(target => target.statuses.some(status => status.id === skill.requiresTargetStatus && status.stacks > 0 && (status.remaining==null||status.remaining>0) && (!battle.content.statuses[status.id]?.turnDelegation||status.sourceId===actor.id)));
  if (skill.target === "enemy") {
    const taunting = targets.filter((target) => flag(battle, target, "taunt"));
    if (taunting.length) targets = taunting;
  }
  return skill.excludeSelf ? targets.filter(target => target.id !== actor.id) : targets;
}

function hasHostileAnchor(actor, skill) {
  const { target } = formationAbility(skill, actor);
  return target === "enemy" || target === "enemy_splash";
}

function pickEnemyTarget(battle, actor, skill, preferredIds) {
  const legal = targetsFor(battle, actor, skill);
  const candidates = preferredIds?.length
    ? legal.filter(target => preferredIds.includes(target.id))
    : legal;
  const pool = candidates.length ? candidates : legal;
  if (!pool.length) return undefined;
  if (preferredIds?.length === 1 && candidates.length) return candidates[0];
  if (!hasHostileAnchor(actor, skill)) return pool[Math.floor(battle.random() * pool.length)];

  const pressure = battle.enemyTargetPressure;
  const counts = pressure?.round === battle.round ? pressure.counts : {};
  const weights = pool.map(target => {
    const roundFocus = counts[target.id] ?? 0;
    const repeat = actor.lastEnemyTargetId === target.id ? 1 : 0;
    return 1 / (1 + 2 * roundFocus + repeat);
  });
  let roll = battle.random() * weights.reduce((sum, weight) => sum + weight, 0);
  return pool.find((_, index) => (roll -= weights[index]) < 0) ?? pool.at(-1);
}

function recordEnemyTarget(battle, actor, skill, targetId) {
  if (actor.team !== "enemy" || battle.arena || (battle.tournament && !battle.tournament.specialEncounter)) return;
  if (!targetId || !hasHostileAnchor(actor, skill)) return;
  if (battle.enemyTargetPressure?.round !== battle.round) {
    battle.enemyTargetPressure = { round: battle.round, counts: {} };
  }
  const counts = battle.enemyTargetPressure.counts;
  counts[targetId] = (counts[targetId] ?? 0) + 1;
  actor.lastEnemyTargetId = targetId;
}

// Legal anchors and actual area recipients are separate: splash must preserve formation gaps.
export function selectedTargets(battle,actor,skill,targetId) {
  skill=formationAbility(skill,actor);
  if (skill.target==="enemy_splash") return targetsFor(battle,actor,skill).some(target=>target.id===targetId)?splashEnemies(battle,actor,targetId).filter(target=>northKe4Targetable(battle,target)&&northKe5Targetable(target)):[];
  const legal=targetsFor(battle,actor,skill);
  return targetsAsGroup(skill)||skill.target==="self" ? legal : legal.filter(target=>target.id===targetId);
}

export function abilityAvailability(battle, actor, skill) {
  if(actor&&skill)skill=resolveBattleAbility(battle,actor,skill);
  const godCheck=godAvailability(battle,actor,skill);if(godCheck)return godCheck;
  if(actor&&(skill.targetElements||skill.targetElement||skill.targetTag||skill.excludeSelf)&&!targetsFor(battle,actor,skill).length)return {ok:false,reason:"Không có đồng đội phù hợp để nhận kỹ năng."};
  if (!actor || !living(actor))
    return { ok: false, reason: "Không thể hành động." };
  if (!northernArtAvailable(battle,actor,skill)) return {ok:false,reason:'Chỉ dùng khi Oán Hận và đối phương chưa có Chúc Phúc.'};
  if(skill.requiresMoonlightPhase&&moonlightCyclePhase(battle,actor.team)?.id!==skill.requiresMoonlightPhase)return {ok:false,reason:'Chỉ có thể dùng khi Nguyệt Nhật Hỗn Mang ở Trăng Tròn.'};
  if(skill.requiresLifeDebt&&lifeDebt(actor)<=0)return {ok:false,reason:'Cần có Thế Chấp để tất toán.'};
  if(skill.requiresHpBelow!==undefined && actor.hp/actor.stats.maxHp>=skill.requiresHpBelow) return {ok:false,reason:"HP chưa đủ thấp để dùng chiêu này."};
  if(skill.maxSelfStatus&&(actor.statuses.find(s=>s.id===skill.maxSelfStatus)?.stacks??0)>=battle.content.statuses[skill.maxSelfStatus].maxStacks)return {ok:false,reason:'Đã đạt tối đa '+battle.content.statuses[skill.maxSelfStatus].maxStacks+' tầng.'};
  const teamCheck=teamCostAvailability(battle,actor,skill);if(teamCheck)return teamCheck;
  const formulaCheck = formulaAvailability(battle,actor,skill);
  if (formulaCheck) return formulaCheck;
  const modeCheck = modeAvailability(actor,skill);
  if (modeCheck) return modeCheck;
  if (!skill.ignoreSkillCooldown && (actor.cooldowns[skill.id] ?? 0) > 0)
    return {
      ok: false,
      reason: `Hồi chiêu: ${actor.cooldowns[skill.id]} vòng.`,
    };
  if (hpCost(skill,actor)>0 && actor.hp<=hpCost(skill,actor)) return {ok:false,reason:"Không đủ HP; không thể tự hạ gục bằng chi phí kỹ năng."};
  if (actor.mp < mpCost(skill,actor,battle))
    return { ok: false, reason: "Không đủ MP." };
  if (skill.target === "adjacent_allies" && !targetsFor(battle,actor,skill).length) return {ok:false,reason:"Không có đồng đội còn sống ở hai ô kề."};
  if (skill.requiresTargetStatus && !targetsFor(battle,actor,skill).length)
    return { ok: false, reason: `Cần mục tiêu có ${battle.content.statuses[skill.requiresTargetStatus].name}.` };
  for(const effect of skill.effects??[])if(effect.type==='command_moonlight'&&!effect.optional&&!canCommandMoonlight(battle,actor,effect.blessingId))return {ok:false,reason:'Cần '+(battle.content.moonlightBlessings[effect.blessingId]?.name??'Nguyệt Quang Chúc Phúc')+' đang hoạt động và sẵn sàng nhận hiệu lệnh.'};
  const resource = resourceCost(skill,actor);
  if (
    resource &&
    (actor.resourceValues[resource.id] ?? 0) <
      (resource.min ?? resource.amount ?? 1)
  )
    return {
      ok: false,
      reason: `Chưa đủ ${actor.resources?.[resource.id]?.name ?? resource.id}.`,
    };
  return { ok: true, reason: "" };
}

function gainResource(battle, actor, id, amount, sourceId = actor.id) {
  if (id === "mp") {
    const previous = actor.mp;
    const recovered = Math.min(amount, battleMaxMp(battle.content,actor) - actor.mp);
    actor.mp = clamp(actor.mp + amount, 0, battleMaxMp(battle.content,actor));
    if (recovered > 0) {
      emitEvent(battle, {
        type: "mp_restore",
        targetId: actor.id,
        sourceId,
        amount: recovered,
      });
      write(battle, `${actor.name} hồi ${recovered} MP.`);
    }
    exclusiveMpSpent(battle,actor,previous-actor.mp,specialIO);
    return;
  }
  if (!actor.resources?.[id]) return;
  // Exhaustion prevents resource generation, but does not remove stored resources.
  if (amount > 0 && flag(battle, actor, "blockResourceGain")) return;
  const beforeResource=actor.resourceValues[id]??0;
  actor.resourceValues[id] = clamp(
    (actor.resourceValues[id] ?? 0) + amount,
    0,
    actor.resources[id].max,
  );
  exclusiveResourceChanged(battle,actor,id,actor.resourceValues[id]-beforeResource,specialIO);
}

function coverTarget(battle, target, area = false, reaction = false) {
  for (const status of target.statuses) {
    const definition = battle.content.statuses[status.id];
    if (definition.cover && (!area || definition.coverArea) && (!reaction || definition.coverReactions)) {
      const source = getActor(battle, status.sourceId);
      if (source && living(source) && source.id !== target.id && (area||!isAirborne(source))) return source;
    }
  }
  // Team guard: a living ally projects cover onto the whole team while his own status lasts.
  for (const source of battle.actors) {
    if (source.id === target.id || source.team !== target.team || !living(source) || (!area&&isAirborne(source))) continue;
    const guardian = source.statuses.some(status => {
      if (status.sourceId !== source.id) return false;
      const definition = battle.content.statuses[status.id];
      return definition.cover && definition.coverTeam
        && (!area || definition.coverArea) && (!reaction || definition.coverReactions);
    });
    if (guardian) return source;
  }
  return target;
}

// Element specialists react once after a complete active cast, after its exposure is settled.
function reduceCooldowns(battle,sourceId,target,amount,excluded){
 let reduced=false;
 for(const id of Object.keys(target.cooldowns)){
  if(excluded?.includes(id)||target.cooldowns[id]<=0)continue;
  target.cooldowns[id]=Math.max(0,target.cooldowns[id]-amount);
  reduced=true;
 }
 if(reduced){
  emitEvent(battle,{type:'cooldowns_reduced',sourceId,targetId:target.id,amount});
  write(battle,target.name+': giảm '+amount+' vòng hồi chiêu đang có.');
 }
}
function dispelBuffs(battle,actor,target,count,all=false,quietIfEmpty=false){
 const buffs=target.statuses.filter(status=>battle.content.statuses[status.id].kind==='buff'&&!battle.content.statuses[status.id].dispelImmune);
 const removed=all?buffs:buffs.slice(0,count);
 if(removed.length){target.statuses=target.statuses.filter(status=>!removed.includes(status));clampBattleMp(battle.content,target);emitEvent(battle,{type:'dispel',sourceId:actor.id,targetId:target.id,amount:removed.length});}
 if(removed.length||!quietIfEmpty)write(battle,target.name+': bị xóa '+removed.length+' hiệu ứng có lợi.');
 return removed.length;
}
function triggerElementSupports(battle,source,skill,context){
 if(!context.dealtDirectDamage||context.reaction||context.automatic||skill.activation==='passive'||skill.id.startsWith('$'))return;
 for(const owner of battle.actors){
  const p=owner.passive;
  if(!living(owner)||owner.team!==source.team||owner.id===source.id||p?.element!==source.element)continue;
  const impacts=context.gearImpacts.filter(impact=>(impact.elements??[impact.element]).includes(p.element));
  if(p.type==='element_ally_weakness_mp'){
   const upgrade=exclusivePassive(owner,'weakness_team_mp');
   const recipients=(upgrade?battle.actors.filter(a=>a.team===owner.team):[source])
    .filter(a=>living(a)&&a.mp<battleMaxMp(battle.content,a));
   if(!recipients.length||!impacts.some(impact=>impact.weakness)||!procAvailable(battle,owner,p.type))continue;
   markProc(battle,owner,p.type);announcePassive(battle,owner,source.id);
   write(battle,owner.name+' kích hoạt '+p.name+'.');
   for(const ally of recipients)gainResource(battle,ally,'mp',upgrade?Math.ceil(battleMaxMp(battle.content,ally)*upgrade.ratio):p.amount,owner.id);
  }
  if(p.type!=='element_ally_followup'||!procAvailable(battle,owner,p.type))continue;
  const targets=impacts.map(impact=>impact.target).filter(target=>canTriggerFollowUp(owner,source,target));
  const target=targets.find(target=>target.id===context.primaryTargetId)??targets[0];
  if(!target||!reservePvpAutomatic(battle,owner,modeIO))continue;
  markProc(battle,owner,p.type);announcePassive(battle,owner,target.id);
  const ability=battle.content.abilities[p.followUpAbility];
  const reactionContext={...attackContext(battle,owner),pvpRegistered:true,skill:ability,skillId:ability.id,reaction:true,reactionKind:'follow_up',primaryTargetId:target.id};
  write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+ability.name+'.');
  emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:target.id,abilityId:ability.id});
  for(const effect of ability.effects)applyEffect(battle,owner,[target],effect,0,false,reactionContext);
  finishAttackContext(battle,owner,reactionContext);
 }
}

// Resolve after the triggering action has dealt its damage or finished its support effects.
function settleAllySkillFollowUps(battle){
  if(battle.settlingAllySkillFollowUps||!battle.pendingAllySkillFollowUps?.length)return false;
  let followed=false;
  const pending=battle.pendingAllySkillFollowUps;
  battle.settlingAllySkillFollowUps=true;
  try{
    for(const {ownerId,sourceId} of pending){
      const owner=getActor(battle,ownerId),source=getActor(battle,sourceId),rule=owner?.passive?.allySkillFollowUp;
      if(battle.outcome||!source||!rule||owner.activeMode||!living(owner))continue;
      const state=owner.allySkillFollowUpState;
      const count=state?.round===battle.round?state.count:0;
      if(count>=rule.perRound)continue;
      const skill=resolveRankedAbility(battle.content,owner,rule.abilityId);
      const targets=targetsFor(battle,owner,skill).filter(target=>canTriggerFollowUp(owner,source,target));
      if(!targets.length||!reservePvpAutomatic(battle,owner,modeIO))continue;
      followed=true;
      owner.allySkillFollowUpState={round:battle.round,count:count+1};
      announcePassive(battle,owner,source.id);
      write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+skill.name+'.');
      emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:targets[0].id,targetIds:targets.map(target=>target.id),abilityId:skill.id,area:true});
      const context={...attackContext(battle,owner),pvpRegistered:true,skill,skillId:skill.id,reaction:true,reactionKind:'follow_up',primaryTargetId:targets[0].id};
      for(const effect of skill.effects)applyEffect(battle,owner,targets,effect,0,true,context);
      finishAttackContext(battle,owner,context);
      transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
    }
  }finally{
    delete battle.pendingAllySkillFollowUps;
    delete battle.settlingAllySkillFollowUps;
  }
  return followed;
}

// One observation per completed active cast, never per hit or reaction.
function triggerElementObservations(battle,source,skill,context){
 if(context.reaction||context.automatic||skill.activation==='passive'||skill.id.startsWith('$'))return;
 for(const owner of battle.actors){
  const p=owner.passive;
  if(p?.type!=='element_skill_observation'||owner.team!==source.team||owner.id===source.id||!living(owner))continue;
  const element=context.gearImpacts.flatMap(h=>h.elements??[h.element]).find(e=>p.elements.includes(e));
  if(!element)continue;
  const state=owner.elementObservationState;
  if(state?.round===battle.round&&state.count>=p.perRound)continue;
  const pool=battle.actors.filter(t=>canTriggerFollowUp(owner,source,t));
  if(!pool.length||!reservePvpAutomatic(battle,owner,modeIO))continue;
  owner.elementObservationState={round:battle.round,count:(state?.round===battle.round?state.count:0)+1};
  const roll=battle.random();if(!Number.isFinite(roll)||roll<0||roll>=1)throw Error('Nguồn chọn mục tiêu không hợp lệ.');
  const anchor=pool[Math.floor(roll*pool.length)],targets=splashEnemies(battle,owner,anchor.id);
  const echo=resolveRankedAbility(battle.content,owner,p.followUpAbility);
  const reaction={...attackContext(battle,owner),pvpRegistered:true,skill:echo,skillId:echo.id,reaction:true,reactionKind:'follow_up',primaryTargetId:anchor.id};
  announcePassive(battle,owner,source.id);
  emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:anchor.id,targetIds:targets.map(t=>t.id),abilityId:echo.id,area:true});
  write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+echo.name+'.');
  for(const effect of echo.effects)applyEffect(battle,owner,targets,effect.type==='damage'?{...effect,onHitStatus:{status:'exposure_'+element,stacks:p.exposureStacks,primaryStacks:p.primaryExposureStacks}}:effect,0,true,reaction);
  finishAttackContext(battle,owner,reaction);
  for(const ally of battle.actors.filter(a=>a.team===owner.team&&living(a)))gainResource(battle,ally,'mp',mpRestoreAmount({maxMpRatio:p.teamMpRatio},battleMaxMp(battle.content,ally)),owner.id);
 }
}

// Echo a ranked active skill without paying its MP/CD; never execute another active cast.
function triggerElementSkillEchoes(battle,source,skill,context){
 if(context.reaction||context.automatic||skill.activation==='passive'||skill.id.startsWith('$'))return;
 const damaging=skill.effects.some(effect=>effect.type==='damage');
 for(const owner of battle.actors){
  const p=owner.passive;
  if(p?.type!=='element_skill_echo'||owner.team!==source.team||owner.id===source.id||!living(owner)||source.element!==p.element)continue;
  if(damaging&&!context.gearImpacts.some(hit=>hit.damageType===p.damageType&&(hit.elements??[hit.element]).includes(p.element)))continue;
  const state=owner.elementSkillEchoState;
  if(state?.round===battle.round&&state.count>=p.perRound)continue;
  const echo=resolveRankedAbility(battle.content,owner,p.followUpAbility);
  const targets=targetsFor(battle,owner,echo).filter(target=>canTriggerFollowUp(owner,source,target));
  if(!targets.length||!reservePvpAutomatic(battle,owner,modeIO))continue;
  owner.elementSkillEchoState={round:battle.round,count:(state?.round===battle.round?state.count:0)+1};
  announcePassive(battle,owner,source.id);
  const reaction={...attackContext(battle,owner),pvpRegistered:true,skill:echo,skillId:echo.id,reaction:true,reactionKind:'follow_up',primaryTargetId:targets[0].id};
  write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+echo.name+'.');
  emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:targets[0].id,targetIds:targets.map(t=>t.id),abilityId:echo.id,area:true});
  for(const effect of echo.effects)applyEffect(battle,owner,targets,effect,0,true,reaction);
  finishAttackContext(battle,owner,reaction);
 }
}

function triggerMagicFollowups(battle, attacker, target) {
  for (const ally of battle.actors) {
    const passive = ally.passive;
    if (!living(target)) break;
    if (
      !canTriggerFollowUp(ally, attacker, target) ||
      passive?.type !== "magic_followup_mp" ||
      ally.followUpRound === battle.round
    )
      continue;
    // Reserve the once-per-round activation before damage to prevent reaction chains.
    if(!reservePvpAutomatic(battle,ally,modeIO))continue;
    ally.followUpRound = battle.round;
    const ability = battle.content.abilities[passive.followUpAbility];
    const actionContext = attackContext(battle, ally);
    actionContext.pvpRegistered=true;actionContext.skillId=ability.id;actionContext.skill=ability;actionContext.reactionKind='follow_up';
    write(battle, `${ally.name} ${FOLLOW_UP_LABEL} bằng ${ability.name}.`);
    emitEvent(battle, {
      type: "reaction",
      kind: "follow_up",
      label: FOLLOW_UP_LABEL,
      sourceId: ally.id,
      targetId: target.id,
      abilityId: ability.id,
    });
    for (const effect of ability.effects) {
      for (let i = 0; i < (effect.hits ?? 1) && living(target); i += 1)
        hit(battle, ally, target, effect, 0, { reaction: true, actionContext });
    }
    finishAttackContext(battle, ally, actionContext);
    gainResource(battle, ally, passive.resource, 1);
    write(
      battle,
      `${ally.name}: ${ally.resources[passive.resource].name} ${ally.resourceValues[passive.resource]} / ${ally.resources[passive.resource].max}.`,
    );
  }
}

// Settle once after the complete hostile attack, never recursively from reactions or DoT.
function triggerShieldSurvivalFollowups(battle,attacker,context) {
  if (!context.shieldedAllyHits?.size) return;
  for (const owner of battle.actors) {
    const passive=owner.passive;
    if (passive?.type!=="shield_survival_followup" || !living(owner) || !procAvailable(battle,owner,"shield_survival")) continue;
    const enemies=battle.actors.filter(target=>target.team!==owner.team && living(target));
    const protectedAlly=battle.actors.find(target=>context.shieldedAllyHits.has(target.id) && target.shield>0 && enemies.some(enemy=>canTriggerFollowUp(owner,target,enemy)));
    if (!protectedAlly || attacker.team===owner.team || !enemies.length) continue;
    if(!reservePvpAutomatic(battle,owner,modeIO))continue;
    markProc(battle,owner,"shield_survival");
    const ability=battle.content.abilities[passive.followUpAbility];
    announcePassive(battle,owner,protectedAlly.id);
    write(battle,owner.name+" "+FOLLOW_UP_LABEL+" bằng "+ability.name+".");
    emitEvent(battle,{type:"reaction",kind:"follow_up",label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:enemies[0].id,targetIds:enemies.map(target=>target.id),abilityId:ability.id,area:true});
    const reactionContext=attackContext(battle,owner);
    reactionContext.pvpRegistered=true;reactionContext.skillId=ability.id;reactionContext.skill=ability;reactionContext.reaction=true;reactionContext.reactionKind='follow_up';
    for (const effect of ability.effects) applyEffect(battle,owner,enemies,effect,0,true,reactionContext);
    finishAttackContext(battle,owner,reactionContext);
  }
}

// One stack per originating damage action, including a separate ally reaction.
function maybeEnterContingency(battle,actor,hpLost){
 const p=actor.passive;if(p?.type!=='vampire_contingency'||hpLost<=0||!living(actor)||actor.activeMode||actor.hp/actor.stats.maxHp>=p.threshold||battle.round<=(actor.modeReentryAfterRound?.[p.modeId]??-1))return;
 actor.statuses=actor.statuses.filter(s=>!battle.content.statuses[s.id].taunt);
 announcePassive(battle,actor,actor.id);enterCombatMode(battle,actor,p.modeId,modeIO);
 applyStatus(battle,actor,p.immortalityStatus,1,actor.id);
 applyEffect(battle,actor,[actor],{type:'grant_extra_turn'},0,false);
}
// An enemy skill that lists a shield effect rouses an ancient blade — even if that shield is refused
// or does not overwrite a stronger one. Resolved once per cast, at most one entry per round.
function triggerShieldModeRouse(battle,caster,skill,context){
 if(!skill||battle.outcome||context?.reaction||context?.automatic||skill.activation==='passive'||skill.id.startsWith('$'))return;
 if(!skill.effects.some(effect=>effect.type==='shield'))return;
 for(const owner of battle.actors){
  const p=owner.passive;
  if(p?.type!=='enemy_shield_mode'||!living(owner)||owner.team===caster.team||owner.activeMode)continue;
  if(!procAvailable(battle,owner,'enemy_shield_mode'))continue;
  markProc(battle,owner,'enemy_shield_mode');
  announcePassive(battle,owner,caster.id);
  write(battle,owner.name+': '+p.name+' kích hoạt.');
  enterCombatMode(battle,owner,p.modeId,modeIO);
 }
}
// Explicit own-attack exception: one native follow-up per active attacking skill.
// Other characters retain the global no-self-trigger rule; reactions cannot recurse.
function triggerOwnModeFollowup(battle,actor,skill,context){
 const p=actor.passive;if(p?.type!=='vampire_contingency'||actor.activeMode!==p.modeId||!living(actor)||context.castMode!==p.modeId||skill.id.startsWith('$')||skill.activation==='passive'||!skill.effects.some(e=>e.type==='damage'))return;
 const targets=splashEnemies(battle,actor,context.primaryTargetId,true);if(!targets.length||!reservePvpAutomatic(battle,actor,modeIO))return;
 const follow=battle.content.abilities[p.followUpAbility],reaction={...attackContext(battle,actor),pvpRegistered:true,skillId:follow.id,skill:follow,reaction:true,reactionKind:'follow_up',primaryTargetId:context.primaryTargetId};
 announcePassive(battle,actor);write(battle,actor.name+' '+FOLLOW_UP_LABEL+' bằng '+follow.name+'.');emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:actor.id,targetId:context.primaryTargetId,targetIds:targets.map(a=>a.id),abilityId:follow.id,area:true});
 for(const effect of follow.effects)applyEffect(battle,actor,targets,effect,0,true,reaction);
 finishAttackContext(battle,actor,reaction);transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
}
function chargeReceivedElement(battle,source,target,effect,context){
 if(!lightningChargeEligible(context.skill,context))return;
 for(const owner of battle.actors){const p=owner.passive;if(p?.type!=='element_received_charge'||!living(owner)||owner.team!==source.team||target.team===owner.team||!damageElements(effect).includes(p.element))continue;
  const before=owner.resourceValues[p.resource]??0;gainResource(battle,owner,p.resource,p.amount,source.id);
  if(owner.resourceValues[p.resource]>before){exclusiveResourceBonus(battle,owner,p.resource,specialIO);announcePassive(battle,owner,source.id);write(battle,owner.name+': '+p.name+' → '+owner.resourceValues[p.resource]+'/'+owner.resources[p.resource].max+' '+owner.resources[p.resource].name+'.');}
 }
}
function triggerPowderFollowups(battle,source,skill,parent){
 if(skill.id.startsWith('$')||skill.activation==='passive'||!skill.effects.some(e=>e.type==='damage'))return;
 for(const owner of battle.actors){const p=owner.passive;if(p?.type!=='powder_ally_followup'||owner.team!==source.team||owner.id===source.id||!living(owner))continue;
  const old=owner.powderFollowupState;if(old?.round===battle.round&&old.count>=p.perRound)continue;
  const pool=battle.actors.filter(a=>a.team!==owner.team&&living(a));if(!pool.length)continue;
  if(!reservePvpAutomatic(battle,owner,modeIO))continue;
  const roll=battle.random();if(!Number.isFinite(roll)||roll<0||roll>=1)throw Error('Nguồn chọn mục tiêu không hợp lệ.');
  const anchor=pool[Math.floor(roll*pool.length)],targets=splashEnemies(battle,owner,anchor.id),spent=parent.teamResourceSpent?.[p.resource]??0;
  owner.powderFollowupState={round:battle.round,count:old?.round===battle.round?old.count+1:1};
  const follow=resolveRankedAbility(battle.content,owner,p.followUpAbility),context={...attackContext(battle,owner),pvpRegistered:true,skill:follow,skillId:follow.id,reaction:true,reactionKind:'follow_up',primaryTargetId:anchor.id,extraPrimaryPenetration:spent*p.penetrationPerCharge};
  announcePassive(battle,owner,source.id);write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+follow.name+'.');emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:anchor.id,targetIds:targets.map(a=>a.id),abilityId:follow.id,area:true});
  for(const effect of follow.effects)applyEffect(battle,owner,targets,effect,0,true,context);
  finishAttackContext(battle,owner,context);
  if(spent>0&&living(owner))changeTeamResource(battle,owner,p.resource,p.generatedAfterPowered,teamIO);
  transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
 }
}

function chargeMagicSkillAllies(battle,source,effect,context){
 context.magicSkillCharged??=new Set();
 for(const owner of battle.actors){
  if(!canGainMagicSkillCharge(owner,source,effect,context)||context.magicSkillCharged.has(owner.id))continue;
  context.magicSkillCharged.add(owner.id);gainResource(battle,owner,owner.passive.resource,owner.passive.amount,source.id);
 }
}

function chargeElementAllies(battle,source,context,damageElement){
 context.elementCharged??=new Set();
 for(const owner of battle.actors){
  const p=owner.passive;
  if(p?.type!=='element_ally_charge'||!living(owner)||owner.id===source.id||owner.team!==source.team||context.elementCharged.has(owner.id))continue;
  const elements=p.elementSource==='damage'?damageElement:[source.element];
  if(!elements.some(element=>p.elementMatch==='any'||(p.elementMatch==='different'?element!==p.element:element===p.element)))continue;
  context.elementCharged.add(owner.id);const before=owner.resourceValues[p.resource]??0;gainResource(battle,owner,p.resource,p.amount,source.id);
  if(owner.resourceValues[p.resource]>before){exclusiveResourceBonus(battle,owner,p.resource,specialIO);announcePassive(battle,owner,source.id);write(battle,owner.name+': '+p.name+' → '+owner.resourceValues[p.resource]+'/'+owner.resources[p.resource].max+' '+owner.resources[p.resource].name+'.');}
 }
}
function permitsCounter(battle,initiator){
 return !battle.arena||initiator?.passive?.suppressArenaCounters!==true;
}

function triggerValmontHitCounters(battle,attacker,context){
  for(const id of context.valmontHitTargets??[]){
    const owner=getActor(battle,id),passive=owner?.passive;
    if(passive?.type!=='valmont_hit_counter'||!living(owner)||owner.team===attacker.team)continue;
    applyStatus(battle,owner,passive.statusId,undefined,owner.id);
    executeValmontCounter(battle,owner,attacker,context);
  }
  for(const owner of battle.actors){
    const passive=owner.passive;
    if(passive?.type!=='valmont_defensive_support'||owner.team===attacker.team||!living(owner)||
       owner.activeMode!==passive.modeId)continue;
    if(context.gearImpacts?.some(({target})=>target.team===owner.team&&
       (target.id===owner.id||target.tags?.includes(passive.memberTag))))
      executeValmontCounter(battle,owner,attacker,context);
  }
}

function executeValmontCounter(battle,owner,attacker,context){
  const passive=owner.passive;
  if(owner.activeMode!==passive.modeId||context.reactionKind==='counter'||!living(attacker)||!permitsCounter(battle,attacker))return;
  if(owner.valmontCounterRound!==battle.round){
    owner.valmontCounterRound=battle.round;
    owner.valmontCountersUsed=0;
  }
  if(owner.valmontCountersUsed>=passive.perRound)return;
  const skill=passive.rankAbilityId
    ? resolveLinkedPassiveAbility(battle.content,owner,passive.rankAbilityId)
    : battle.content.abilities[passive.counterAbility];
  const area=skill.target==='enemy_splash';
  const targets=area
    ? selectedTargets(battle,owner,skill,attacker.id)
    : [attacker].filter(target=>northKe4Targetable(battle,target)&&northKe5Targetable(target));
  if(!targets.length||!reservePvpAutomatic(battle,owner,modeIO))return;
  owner.valmontCountersUsed++;
  const counter={...attackContext(battle,owner),pvpRegistered:true,skillId:skill.id,skill,
    reaction:true,reactionKind:'counter',primaryTargetId:attacker.id};
  emitEvent(battle,{type:'reaction',kind:'counter',label:REACTION_LABELS.counter,
    sourceId:owner.id,targetId:attacker.id,targetIds:targets.map(target=>target.id),abilityId:skill.id,area});
  write(battle,owner.name+' phản công bằng '+skill.name+'.');
  for(const effect of skill.effects)applyEffect(battle,owner,targets,effect,0,area,counter);
  finishAttackContext(battle,owner,counter);
  transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
}

function triggerReceivedDamageCounters(battle,attacker,context){
 if(!permitsCounter(battle,attacker)||context.reaction||!context.receivedCounterDamage?.size||!living(attacker))return;
 for(const[id,raw]of context.receivedCounterDamage){const owner=getActor(battle,id),p=owner?.passive;if(p?.type!=='received_damage_counter'||!living(owner)||owner.team===attacker.team||!procAvailable(battle,owner,'received_damage_counter')||!living(attacker))continue;
  if(!reservePvpAutomatic(battle,owner,modeIO))continue;
  markProc(battle,owner,'received_damage_counter');const multiplier=p.minimum+(p.maximum-p.minimum)*clamp(raw/owner.stats.maxHp,0,1),skill=battle.content.abilities[p.counterAbility];
  const counter={...attackContext(battle,owner),pvpRegistered:true,skillId:skill.id,skill,reaction:true,reactionKind:'counter',primaryTargetId:attacker.id};
  announcePassive(battle,owner,attacker.id);write(battle,owner.name+' phản công bằng '+skill.name+' ('+Math.round(multiplier*100)+'% HP tối đa).');
  emitEvent(battle,{type:'reaction',kind:'counter',label:REACTION_LABELS.counter,sourceId:owner.id,targetId:attacker.id,abilityId:skill.id,rawDamage:raw,multiplier});
  for(const e of skill.effects)applyEffect(battle,owner,[attacker],{...e,multiplier},0,false,counter);
  finishAttackContext(battle,owner,counter);transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
 }
}

function triggerSupportChargeFollowups(battle,source,context){
 for(const owner of battle.actors){
  if(!supportChargeFollowupEligible(owner,source,context))continue;
  const p=owner.passive,state=owner.supportChargeFollowupState;
  if(state?.round===battle.round&&state.count>=p.perRound)continue;
  const targets=battle.actors.filter(t=>canTriggerFollowUp(owner,source,t));
  if(!targets.length||!reservePvpAutomatic(battle,owner,modeIO))continue;
  owner.supportChargeFollowupState={round:battle.round,count:(state?.round===battle.round?state.count:0)+1};
  gainResource(battle,owner,p.resource,-1,owner.id);
  const ability=rankedSupportFollowup(battle.content,owner),anchor=targets.find(t=>t.id===context.primaryTargetId)??targets[0];
  const reaction={...attackContext(battle,owner),pvpRegistered:true,skill:ability,skillId:ability.id,reaction:true,reactionKind:'follow_up',primaryTargetId:anchor.id};
  announcePassive(battle,owner,source.id);write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+ability.name+'.');
  emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:anchor.id,targetIds:targets.map(t=>t.id),abilityId:ability.id,area:true});
  for(const effect of ability.effects)applyEffect(battle,owner,targets,effect,0,true,reaction);
  finishAttackContext(battle,owner,reaction);
 }
}

function triggerSupportFollowups(battle,source,skill){
  for(const owner of battle.actors){
    if(!supportFollowupReady(battle,owner,source,skill))continue;
    const targets=battle.actors.filter(a=>a.team!==owner.team&&living(a));if(!targets.length)continue;
    if(!reservePvpAutomatic(battle,owner,modeIO))continue;
    const previous=owner.supportFollowupState;owner.supportFollowupState={round:battle.round,count:previous?.round===battle.round?previous.count+1:1};
    const base=battle.content.abilities[owner.passive.followUpAbility],bonus=supportFollowupBonus(owner);
    const ability={...base,effects:base.effects.map(e=>e.type==='damage'?{...e,multiplier:e.multiplier+bonus}:e)};
    announcePassive(battle,owner,source.id);write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+ability.name+'.');
    emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:targets[0].id,targetIds:targets.map(a=>a.id),abilityId:ability.id,area:true});
    const context={...attackContext(battle,owner),pvpRegistered:true,skillId:ability.id,skill:ability,reaction:true,reactionKind:'follow_up'};
    for(const effect of ability.effects)applyEffect(battle,owner,targets,effect,0,true,context);
    finishAttackContext(battle,owner,context);
    transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
  }
}

function chargeSupportModes(battle,source,context){
 const scope=battle.supportChargeScope??context;scope.supportCharged??=new Set();
 for(const owner of battle.actors){const p=owner.passive;if(p?.type!=='mode_support_charge'||!living(owner)||owner.activeMode!==p.modeId||scope.supportCharged.has(owner.id))continue;
  scope.supportCharged.add(owner.id);const before=owner.resourceValues[p.resource]??0;gainResource(battle,owner,p.resource,p.amount,source.id);
  if(owner.resourceValues[p.resource]>before){exclusiveResourceBonus(battle,owner,p.resource,specialIO);announcePassive(battle,owner,source.id);write(battle,owner.name+': '+p.name+' → '+owner.resourceValues[p.resource]+'/'+owner.resources[p.resource].max+' '+owner.resources[p.resource].name+'.');}
 }
}

function triggerSpentResourceFollowups(battle,source,cost){
 for(const owner of battle.actors){const p=owner.passive;if(p?.type!=='spent_resource_followup'||p.resource!==cost.id||!living(owner))continue;
  const target=battle.actors.filter(t=>canTriggerFollowUp(owner,source,t)).sort((a,b)=>b.hp-a.hp||(a.formationSlot??0)-(b.formationSlot??0))[0];if(!target||!reservePvpAutomatic(battle,owner,modeIO))continue;
  const skill=resolveRankedAbility(battle.content,owner,p.followUpAbility),context={...attackContext(battle,owner),pvpRegistered:true,skillId:skill.id,skill,reaction:true,reactionKind:'follow_up'};
  announcePassive(battle,owner,source.id);write(battle,owner.name+' '+FOLLOW_UP_LABEL+' bằng '+skill.name+'.');emitEvent(battle,{type:'reaction',kind:'follow_up',label:FOLLOW_UP_LABEL,sourceId:owner.id,targetId:target.id,abilityId:skill.id});
  for(const effect of skill.effects)applyEffect(battle,owner,[target],effect,0,false,context);
  finishAttackContext(battle,owner,context);transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
 }
}

function triggerAllySkillCounters(battle,attacker,context) {
  if(!permitsCounter(battle,attacker)||!living(attacker)||!context.damagedAllyHits?.size||!context.skillId||context.skillId.startsWith("$")||context.reaction||context.automatic||context.skill?.activation==="passive") return;
  for(const owner of battle.actors) {
    const p=owner.passive;
    if(p?.type!=="ally_skill_counter" || !living(owner)||owner.team===attacker.team||!procAvailable(battle,owner,"ally_skill_counter"))continue;
    const harmed=battle.actors.some(ally=>ally.team===owner.team&&ally.id!==owner.id&&context.damagedAllyHits.has(ally.id));
    if(!harmed||!living(attacker))continue;
    if(!reservePvpAutomatic(battle,owner,modeIO))continue;
    markProc(battle,owner,"ally_skill_counter");announcePassive(battle,owner,attacker.id);
    const ability=battle.content.abilities[p.counterAbility],reactionContext=attackContext(battle,owner);
    reactionContext.pvpRegistered=true;reactionContext.skill=ability;reactionContext.skillId=ability.id;reactionContext.reaction=true;reactionContext.reactionKind='counter';
    write(battle,owner.name+" phản đòn: "+ability.name+".");
    emitEvent(battle,{type:"reaction",kind:"counter",label:REACTION_LABELS.counter,sourceId:owner.id,targetId:attacker.id,abilityId:ability.id});
    for(const effect of ability.effects) applyEffect(battle,owner,[attacker],effect,0,false,reactionContext);
    finishAttackContext(battle,owner,reactionContext);
  }
}

// An enemy skill that deals no direct damage (defend excluded) can be answered on a shared cooldown.
function triggerSupportSkillCounters(battle,caster,skill,context) {
  if(!permitsCounter(battle,caster)||!living(caster)||!skill||context.reaction||context.automatic||skill.activation==='passive'||skill.id.startsWith('$'))return;
  if(skill.effects.some(effect=>effect.type==='damage'))return;
  for(const owner of battle.actors) {
    const p=owner.passive;
    if(p?.type!=='enemy_support_counter'||!living(owner)||owner.team===caster.team)continue;
    if(owner.supportCounterRound!==undefined&&battle.round-owner.supportCounterRound<p.cooldownRounds)continue;
    if(!living(caster))break;
    if(!reservePvpAutomatic(battle,owner,modeIO))continue;
    owner.supportCounterRound=battle.round;
    const cleansed=takeDebuffs(battle.content,owner);
    if(cleansed.length){
      clampBattleMp(battle.content,owner);
      emitEvent(battle,{type:'cleanse',sourceId:owner.id,targetId:owner.id});
      write(battle,owner.name+' giải '+cleansed.length+' hiệu ứng bất lợi bằng '+p.name+'.');
    }
    announcePassive(battle,owner,caster.id);
    const ability=resolveRankedAbility(battle.content,owner,p.counterAbility),reactionContext={...attackContext(battle,owner),pvpRegistered:true,skill:ability,skillId:ability.id,reaction:true,reactionKind:'counter'};
    write(battle,owner.name+' phản đòn: '+ability.name+'.');
    emitEvent(battle,{type:'reaction',kind:'counter',label:REACTION_LABELS.counter,sourceId:owner.id,targetId:caster.id,abilityId:ability.id});
    for(const effect of ability.effects) applyEffect(battle,owner,[caster],effect,0,false,reactionContext);
    finishAttackContext(battle,owner,reactionContext);
    transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
  }
}

function companionPulse(battle,owner,abilityId,name,phase) {
  const source=moonlightAspectAbility(battle,owner,battle.content.abilities[abilityId]);if(!source)return;
 const skill=phase==='entry'||source.activation!=='passive'?resolveRankedAbility(battle.content,owner,source):moonlightPulseRank(battle.content,owner,source),targets=targetsFor(battle,owner,skill);
  if (!targets.length||!reservePvpAutomatic(battle,owner,modeIO)) return;
  write(battle,name+" "+FOLLOW_UP_LABEL+" "+(phase==="entry"?"mở trận":phase==="start"?"đầu vòng":phase==="resource_end"?"khi dùng hết tài nguyên":"cuối vòng")+": "+skill.name+".");
  emitEvent(battle,{type:"reaction",kind:"follow_up",label:name+" · "+FOLLOW_UP_LABEL,sourceId:owner.id,targetId:targets[0].id,targetIds:targets.map(target=>target.id),abilityId,area:true,automaticCast:true});
  const context={...attackContext(battle,owner),pvpRegistered:true,skillId:abilityId,skill,attackBuffs:[],multiplier:1,automatic:true,reaction:true,reactionKind:'follow_up'};
  for(const effect of skill.effects) applyEffect(battle,owner,targets,effect,0,true,context);
  finishAttackContext(battle,owner,context);
  transitionBossPhases(battle,{write,restoreMp:gainResource,emit:emitEvent});
}

function hit(
  battle,
  attacker,
  originalTarget,
  effect,
  spent = 0,
  options = {},
) {
  const context = options.actionContext ?? attackContext(battle, attacker);
  const growth=hitGrowthRatio(battle.content,attacker);
  const splitSingleTarget=context.skill?.target==='enemy'&&context.skill.effects.filter(effect=>effect.type==='damage').length>1;
  if(growth>0||splitSingleTarget||context.skill?.presentation?.startsWith('iaido_')){
    context.hitSequences??=new Map();
    const index=context.hitSequences.get(originalTarget.id)??0;
    context.hitSequences.set(originalTarget.id,index+1);
    context.hitIndex=index;
    context.hitGrowthMultiplier=(1+growth)**index;
  }
  try {
    return withDebuffBatch(battle,context,()=>resolveHit(battle, attacker, originalTarget, effect, spent, {
      ...options,
      actionContext: context,
    }));
  } finally {
    if (!options.actionContext) finishAttackContext(battle, attacker, context);
  }
}

function resolvedHitPower(battle,attacker,target,effect,actionContext){
  let hitMagicBonus = 0;
  if (effect.damageType === "magical") {
    for (const ally of battle.actors.filter(candidate => living(candidate) && candidate.team === attacker.team && candidate.id !== attacker.id)) {
      const passive = ally.passive;
      if (passive?.type === "marked_ally_magic" && target.statuses.some(status => status.id === passive.statusId)) hitMagicBonus += specialPassives(ally,'marked_ally_ratio').find(p=>p.statusId===passive.statusId&&(target.statuses.find(s=>s.id===p.statusId)?.stacks??0)>=p.stacks)?.ratio??passive.ratio;
    }
  }
  syncTeamStatAuras(battle);syncGodStats(battle);
  return  effect.gearPower??scalingValue(effect,key=>battleStat(battle.content,attacker,key,actionContext.automatic,(key==="magic"?hitMagicBonus+shieldAuraBonus(battle,attacker):0)+(actionContext.statRatioBonuses?.[key]??0)+specialHitStatBonus(attacker,target,actionContext,key)+northernAttackBonus(battle,attacker,key),actionContext.baseStatBonuses?.[key]??0));
}

function resolveHit(
  battle,
  attacker,
  originalTarget,
  effect,
  spent,
  { reaction = false, area = false, actionContext, fixedDamage },
) {
  if(!area&&attacker.team!==originalTarget.team&&isAirborne(originalTarget))return;
  let target = coverTarget(battle, originalTarget, area, reaction);
  if (!living(attacker) || !living(target)) return;
  if(reaction) actionContext.reaction=true;
  if(!allowPvpHit(battle,attacker,actionContext,modeIO))return;

  effect=exclusiveDamageEffect(attacker,actionContext.skillId,effect);
  effect=attunedDamageEffect(target,effect,actionContext);
  effect=revelationDamageEffect(battle,attacker,effect,actionContext);
  effect=moonlightDamageEffect(battle,attacker,effect,actionContext);
  effect=nirvanaWingEffect(attacker,effect);
  effect={...effect,...damageFlags(effect),damageFlags:damageFlags(effect)};
  target=godCover(battle,target,effect);
  if(blocksFoamDamage(target,effect)){
    emitEvent(battle,{type:'effect_blocked',sourceId:attacker.id,targetId:target.id});
    return;
  }
  if(!northKe5Targetable(target)||blockNorthKe4Damage(battle,attacker,target,effect,actionContext,northKe4IO))return;
  if(target.id!==originalTarget.id)write(battle,`${target.name} chắn đòn cho ${originalTarget.name}.`);
  if(!actionContext.reaction&&!actionContext.automatic&&actionContext.skillId&&!actionContext.skillId.startsWith('$')&&originalTarget.id===actionContext.primaryTargetId&&[...guardianRecipes(attacker,'single_skill_echo')].length){
    const multiplier=damageMultiplier(effect,{spent,stacks:effect.consumeStatus?(target.statuses.find(s=>s.id===effect.consumeStatus)?.stacks??0):0,hpRatio:attacker.hp/attacker.stats.maxHp,buffs:buffTypeCount(battle.content,target)});
    (actionContext.gearEchoPackets??=[]).push({type:'damage',...copyDamageFlags(effect),damageType:effect.damageType,element:effect.element,...(effect.additionalElements?{additionalElements:[...effect.additionalElements]}:{}),gearPower:resolvedHitPower(battle,attacker,target,effect,actionContext),multiplier,penetration:effect.penetration??0});
  }
  const evasion=hasTrueStrike(battle.content,attacker)?0:evasionChance(target,effect,modifier(battle,target,"evasion"));
  if (evasion > 0 && battle.random() < evasion) {
    emitEvent(battle, {
      type: "dodge",
      targetId: target.id,
      sourceId: attacker.id,
      damageType: effect.damageType, element: effect.element, ...(effect.additionalElements?{elements:damageElements(effect)}:{}),
      hitIndex: actionContext.hitIndex ?? 0, ...(effect.to==='primary'?{primaryOnly:true}:{}),
    });
    write(battle, `${target.name} né đòn của ${attacker.name}.`);
    const dodgeHeal = exclusivePassive(target,"dodge_heal");
    if (dodgeHeal && (target.hp < target.stats.maxHp || lifeDebt(target)>0) && procAvailable(battle,target,"exclusive_dodge")) {
      const beforeDebt=lifeDebt(target);
      if (healHp(battle,target,target.stats.maxHp * dodgeHeal.ratio,target.id,dodgeHeal.name) > 0 || lifeDebt(target)<beforeDebt) markProc(battle,target,"exclusive_dodge");
    }
    if (
      !reaction &&
      permitsCounter(battle,attacker) && target.passive?.type === "dodge_counter" &&
      target.reactionRound !== battle.round && reservePvpAutomatic(battle,target,modeIO)
    ) {
      target.reactionRound = battle.round;
      if(target.passive.resource)gainResource(battle, target, target.passive.resource, 1);
      write(battle, `${target.name} ${target.passive.counterAbility ? "phản công!" : "phản kiếm!"}`);
      emitEvent(battle, {
        type: "reaction",
        kind: "counter",
        label: REACTION_LABELS.counter,
        abilityId: target.passive.counterAbility,
        sourceId: target.id,
        targetId: attacker.id,
      });
      const counter = battle.content.abilities[target.passive.counterAbility];
      if (counter) {
        const context = attackContext(battle, target);context.pvpRegistered=true;
        context.skillId = counter.id;context.skill=counter;context.reaction=true;context.reactionKind='counter';context.primaryTargetId=attacker.id;
        for (const effect of counter.effects) {
          if (living(attacker) && living(target)) {
            if (effect.type === "damage") hit(battle, target, attacker, effect, 0, { reaction: true, actionContext: context });
            else applyEffect(battle, target, [attacker], effect, 0, false, context);
          }
        }
        finishAttackContext(battle, target, context);
      } else {
        const context = attackContext(battle, target);context.pvpRegistered=true;context.reaction=true;context.reactionKind='counter';
        hit(
        battle,
        target,
        attacker,
        {
          type: "damage",
          damageType: "physical",
          element: target.element,
          multiplier: 0.85,
          unavoidable: true,
        },
        0,
        { reaction: true, actionContext: context },
      );
        finishAttackContext(battle, target, context);
      }
    }
    return;
  }
  const exposed=exposureStatus(battle.content,target),entry=actionContext.exposures?.get(target.id);
  const exposureBonus=effect.bonusVsExposure&&entry&&(entry.reserved||(exposed===entry.status&&availableExposureStacks(exposed)>0))?effect.bonusVsExposure:0;
  syncTeamStatAuras(battle);
  const intrinsic=selfBuffOffense(battle.content,attacker);
  const power=resolvedHitPower(battle,attacker,target,effect,actionContext);
  const { elementWeakness, typeWeakness, multiplier: weaknessMultiplier, matchedElements, skillWeaknessDamageBonus, skillWeaknessPenetration } =
    resolveWeakness(battle.content, attacker, target, effect, actionContext);
  const penetration = exclusivePassive(attacker,"skill_penetration",actionContext.skillId);
  const selfStacks=effect.consumeSelfStatus?(attacker.statuses.find(status=>status.id===effect.consumeSelfStatus)?.stacks??0):0;
  const study = attacker.passive?.type === 'target_study' ? attacker.passive : null;
  const studyStacks = study && effect.damageType === 'magical' && actionContext.skillId &&
    !actionContext.skillId.startsWith('$') && !reaction && !actionContext.automatic
    ? target.statuses.find(status => status.id === study.markStatus)?.stacks ?? 0 : 0;
  const extraPenetration = studyStacks * (study?.penetrationPerStack ?? 0) + skillWeaknessPenetration+(effect.damageType==='physical'?intrinsic.penetration:0)+modePenetration(attacker,effect.damageType)+specialResourcePenetration(attacker,actionContext.skillId,effect,spent)+(penetration && spent >= (penetration.minSpent ?? 0) ? penetration.ratio : 0)+(attacker.exclusiveTeamPenetration??0)+nativePenetration(attacker,effect.damageType)+teamSpentPenetration(attacker,actionContext,effect)+(actionContext.sharedPenetration??0)+(target.id===actionContext.primaryTargetId?(actionContext.extraPrimaryPenetration??0):0)+selfStacks*(effect.penetrationPerSelfStack??0);
  const defenseStat=stat(battle,target,effect.damageType==="physical"?"defense":"resistance");
  let stacks = 0;
  if (effect.consumeStatusAfterCast) {
    stacks = actionContext.castTargetStacks?.get(effect.consumeStatus) ?? 0;
    if (effect.fullStackCriticalChance && stacks >= battle.content.statuses[effect.consumeStatus].maxStacks) {
      effect = {...effect, skillCriticalChanceBonus: effect.fullStackCriticalChance};
    }
  } else if (effect.consumeStatus) {
    const mark = target.statuses.find(
      (status) => status.id === effect.consumeStatus,
    );
    stacks = mark?.stacks ?? 0;
    if (stacks > 0) {
      if (!actionContext.consumedTargets.has(effect.consumeStatus)) actionContext.consumedTargets.set(effect.consumeStatus,new Set());
      actionContext.consumedTargets.get(effect.consumeStatus).add(target.id);
    }
    target.statuses = target.statuses.filter(
      (status) => status.id !== effect.consumeStatus,
    );
  }
  const multiplier = damageMultiplier(effect, {
    spent,
    stacks,
    hpRatio: attacker.hp / attacker.stats.maxHp,
    buffs: buffTypeCount(battle.content,target),
  });
  let reduction = teamDamageGuard(battle,target.team)+northernAgonyGuard(target,effect)+lunarTeamGearGuard(battle,target)+godCoverReduction(battle,target,effect)+modifier(battle,target,"directDamageReduction")+agonyReduction(target)+modifier(battle, target, "damageReduction")-bypassedBarrierReduction(battle.content,target,attacker)+gearGuardReduction(target)+teamPhysicalGuard(battle,target.team,effect.damageType)+(effect.damageType==="magical"?(target.teamMagicDamageReduction??0)+(target.shieldGuardMagicReduction??0):0)+shieldedTeamGuard(battle,target.team);
  if (target.passive?.type === "damage_reduction" &&
    (!target.passive.requiresStatus || activeStatuses(target).some(status => status.id === target.passive.requiresStatus)))
    reduction += target.passive.amount;
  // Cover guards only apply when the hit was actually redirected from an ally.
  const coverGuard = target.id !== originalTarget.id
    ? Math.min(0.7, (exclusivePassive(target, "cover_damage_reduction")?.ratio ?? 0) + (target.passive?.type === "cover_guard" ? target.passive.ratio : 0))
    : 0;
  if(attacker.team!==target.team&&(target.soulBreak??target.boss?.soulBreak)&&!actionContext.soulSealProcessed){
    const rule=target.soulBreak??target.boss.soulBreak,guard=target.statuses.find(status=>status.id===rule.guardStatus);
    if(guard){
      actionContext.soulSealProcessed=true;
      const spent=actionContext.teamResourceSpent?.sword_soul??0;
      const soulHit=damageElements(effect).includes('sword_soul');
      const remove=spent>0?spent+2:(soulHit?2:1);
      guard.stacks=Math.max(0,(guard.stacks??1)-remove);
      if(guard.stacks<=0){
        target.statuses=target.statuses.filter(status=>status!==guard);
        applyStatus(battle,target,rule.exposedStatus,rule.duration,attacker.id);
        emitEvent(battle,{type:'boss_soul_break',sourceId:attacker.id,targetId:target.id,statusId:rule.exposedStatus,layersRemoved:remove});
        write(battle,`${target.name}: Phong Ấn Hồn Kiếm vỡ! Nhận thêm 25% sát thương trong ${rule.duration} lượt chính.`);
      }else{
        write(battle,`${target.name}: Phong Ấn Hồn Kiếm còn ${guard.stacks} lớp.`);
      }
    }
  }
  // Element and damage type share one weakness multiplier, never additive bonuses.
  const weakness = elementWeakness || typeWeakness;
  const weaknessReason = [
    elementWeakness ? matchedElements.map(e=>ELEMENT_NAMES[e]).join(" / ") : null,
    typeWeakness ? DAMAGE_TYPE_NAMES[effect.damageType] : null,
  ]
    .filter(Boolean)
    .join(" / ");
  // Hit growth is a base-damage stage, separate from strongest-only skill amplification.
  const hitGrowthMultiplier = actionContext.hitGrowthMultiplier ?? 1;
  const shieldStrike=target.shield>0&&!reaction&&!actionContext.automatic?exclusivePassive(attacker,'shield_hit_repeat',actionContext.skillId):null;
  const actionMultiplier=(actionContext.multiplier??1)*(1+(shieldStrike?.ratio??0));
  const flatSkillBonus=flatMagicSkillHitBonus(battle,attacker,effect,actionContext);
  const lunarMultiplier=lunarBaseDamageMultiplier(battle,attacker,effect);
  const passive=attacker.passive;
  const guaranteedCritical=passive?.type==='element_weakness_critical'&&matchedElements.includes(passive.element);
  const critical=resolveCritical(battle,attacker,effect,actionContext,weakness,suppressNorthernCrit(battle,attacker,target),guaranteedCritical);
  if (critical.critical) critical.multiplier*=northKe5CriticalMultiplier(target);
  const criticalPenetration=critical.critical&&effect.damageType==='physical'&&passive?.type==='critical_breaker'?passive.penetration:0;
  const defense=defenseStat*(1-clamp((effect.penetration??0)+extraPenetration+criticalPenetration,0,1));
  const hpAmplification=effect.targetHpAmplification;
  const targetHpDamageBonus=hpAmplification&&target.hp>target.stats.maxHp*hpAmplification.above?hpAmplification.ratio:0;
  const stageMultiplier=performanceDamageMultiplier(battle,attacker,effect,actionContext)*lunarOutgoingAmp(battle,attacker,effect,actionContext)*moonlightMagicAmplification(battle,attacker,effect);
  // Offense snapshot for retaliation excludes DEF/RES, elemental resistance,
  // reduction, cover reduction, incoming gear and shield. Weakness and attacker bonuses remain.
  const counterRawBase=!reaction&&target.passive?.type==='received_damage_counter'&&attacker.team!==target.team?
    Math.max(0,power*multiplier+flatSkillBonus+speedDamageBonus(attacker,effect.damageType,stat(battle,attacker,'speed',actionContext.automatic),effect.speedMultiplier??0))*lunarMultiplier*hitGrowthMultiplier*weaknessMultiplier*gearOutgoingMultiplier(battle,attacker,target,actionContext,matchedElements)*(1+trialOffenseBonus(battle,attacker))*bossFireMultiplier(attacker,effect)*(attacker.boss?.phases[attacker.bossState.phase-1].damageMultiplier??1)*Math.max(.1,1+skillDamageBonus(battle.content,attacker,target,actionContext.automatic,effect.damageType,damageElements(effect),actionContext.skill,actionContext.reactionKind)+alteredDefenseBonus(battle.content,attacker,target)+(actionContext.sharedDamageBonus??0)+(effect.spentResourceDamageBonus??0)+exposureBonus+skillWeaknessDamageBonus+targetHpDamageBonus+shieldedDamageBonus(battle,attacker)+debuffDamageBonus(attacker.passive,debuffTypeCount(battle.content,target))+buffDamageBonus(attacker.passive,buffTypeCount(battle.content,target))+intrinsic.damage+lowHpDamageBonus(attacker.passive,attacker.hp/attacker.stats.maxHp)+(actionContext.mortgageDamageBonus??0))*actionMultiplier*(attacker.passive?.type==='hp_difference_damage'?1+Math.min(attacker.passive.cap,Math.abs(attacker.hp/attacker.stats.maxHp-target.hp/target.stats.maxHp)):1):0;
  const counterRaw=counterRawBase*stageMultiplier*encounterOffenseMultiplier(battle,attacker,target,actionContext)*critical.multiplier;
  const directVulnerability = incomingDamageMultiplier(modifier(battle, target, "directDamageTakenBonus"))
    * damageTakenUseMultiplier(battle, target, actionContext);
  let amount = Math.max(
    1,
    Math.floor(
      Math.max(
        1,
        (power * multiplier + flatSkillBonus +
          speedDamageBonus(
            attacker,
            effect.damageType,
            stat(battle, attacker, "speed", actionContext.automatic),
            effect.speedMultiplier ?? 0,
          )) * lunarMultiplier  -
          defense * 0.55,
      ) * hitGrowthMultiplier * stageMultiplier *
        elementalResistance(target,effect) *
        weaknessMultiplier * gearOutgoingMultiplier(battle,attacker,target,actionContext,matchedElements) * gearIncomingMultiplier(battle,target,effect,gearIO) *
        (1+trialOffenseBonus(battle,attacker))*bossFireMultiplier(attacker, effect) * (attacker.boss?.phases[attacker.bossState.phase-1].damageMultiplier ?? 1) *
        Math.max(
          0.1,
          1 +
            (activeCombatMode(attacker)?.damageAmplification??0) +
            skillDamageBonus(battle.content,attacker,target,actionContext.automatic,effect.damageType,damageElements(effect),actionContext.skill,actionContext.reactionKind) + alteredDefenseBonus(battle.content,attacker,target) + (actionContext.sharedDamageBonus??0) + (effect.spentResourceDamageBonus??0) + exposureBonus + skillWeaknessDamageBonus + targetHpDamageBonus + shieldedDamageBonus(battle,attacker) + debuffDamageBonus(attacker.passive,debuffTypeCount(battle.content,target)) + buffDamageBonus(attacker.passive,buffTypeCount(battle.content,target)) + intrinsic.damage + lowHpDamageBonus(attacker.passive,attacker.hp/attacker.stats.maxHp)+(actionContext.mortgageDamageBonus??0),
        ) *
        actionMultiplier *
        (attacker.passive?.type === "hp_difference_damage" ? 1 + Math.min(attacker.passive.cap, Math.abs(attacker.hp / attacker.stats.maxHp - target.hp / target.stats.maxHp)) : 1) *
        (1 - coverGuard) *

        incomingDamageMultiplier(modifier(battle, target, "damageTakenBonus")) * directVulnerability * lunarIncomingMultiplier(battle,target,effect) *
        (1 - clamp(reduction, 0, 0.75)),
    ),
  );
  amount=Math.max(1,Math.floor(amount*northernMoonResistance(target,effect)*encounterHitMultiplier(battle,attacker,target,actionContext)*incomingDamageByKind(battle,target,effect)*northKe4Incoming(battle,target,effect,true)));
  const skillId=actionContext.skillId??actionContext.skill?.id;
  const shieldedRoar=northKe5ShieldedRoar(skillId,target);
  amount=fixedDamage===undefined
    ?Math.floor(amount*critical.multiplier*northKe5WingDamage(attacker)*(shieldedRoar?2:1))
    :Math.floor(fixedDamage*effectDamageVulnerability(battle,target,effect)*directVulnerability);
  amount=Math.floor(amount*nirvanaDamageMultiplier(attacker,target));
  amount=Math.floor(amount*northKe7Incoming(battle,target));
  if(target.exposedRound===battle.round)amount=Math.floor(amount*1.2);
  const cappedHit=applyPvpDamageCap(battle,attacker,target,amount,actionContext,area,modeIO);amount=cappedHit.amount;
  if (!reaction && attacker.team!==target.team && target.shield>0) actionContext.shieldedAllyHits.add(target.id);
  const maxHpRoute=routesToMaxHp(target,damageElements(effect));
  const hitShieldSourceId=target.shieldSourceId;
  const shield=maxHpRoute?0:target.shield;
  const shieldMultiplier=shield>0&&attacker.team!==target.team?teamShieldDamageMultiplier(battle,target.team):1;
  const split = northernShieldSplit(attacker,shield,amount,shieldMultiplier);
  const baseAbsorbed = split.absorbed;
  const absorbed=Math.min(target.shield,baseAbsorbed+gearShieldExtra(attacker,baseAbsorbed));
  target.shield-=absorbed;
  if(absorbed>0&&target.shield===0&&target.shieldBreak&&attacker.team!==target.team){
    applyStatus(battle,target,target.shieldBreak.status,2,attacker.id);
    emitEvent(battle,{type:'boss_shield_break',sourceId:attacker.id,targetId:target.id,statusId:target.shieldBreak.status});
    write(battle,`${target.name}: Giáp Quỷ vỡ! DEF/RES giảm và nhận thêm sát thương.`);
  }
  amount = split.hpDamage; // Extra shield damage never changes the original HP spill.
  observeTrialHit(battle,attacker,effect,amount+baseAbsorbed);
  const life=applyLifeDamage(battle,target,amount,{element:effect.element,elements:damageElements(effect),healthFloor:bossHealthFloor(target)},{write,emit:emitEvent});
  const lostHp=life.hpLost,vitalityDamage=life.hpLost+life.maxHpLost;
  heatDamage(battle,target,vitalityDamage);
  observeNorthernHit(battle,attacker,target,effect,vitalityDamage+absorbed,{applyStatus,write});
  godObserveHit(battle,attacker,target,effect,vitalityDamage+baseAbsorbed);
  observeNorthKe4Hit(battle,attacker,target,effect,{power:amount+baseAbsorbed,actual:vitalityDamage+absorbed,absorbed},actionContext,northKe4IO);
  const hpAfter=target.hp;
  recordMoonlightDamage(battle,attacker,target,effect,vitalityDamage+absorbed,moonlightIO);
  if(attacker.team!==target.team&&vitalityDamage+absorbed>0){
    advanceAllyClock(battle,attacker,target);
    if(!living(target)){actionContext.directDefeats??=new Set();actionContext.directDefeats.add(target.id);}
    for(const owner of battle.actors){const p=owner.passive;if(living(owner)&&owner.team===target.team&&p?.type==='blessed_team_resource'&&activeStatuses(target).some(s=>s.id===p.blessingStatus&&(s.remaining==null||s.remaining>0))){actionContext.blessedResourceOwners??=new Set();actionContext.blessedResourceOwners.add(owner.id);}}
  }
  if(vitalityDamage+absorbed>0)drainHitMp(battle,attacker,target,effect,actionContext,{restore:gainResource,maxMp:battleMaxMp,emit:emitEvent,write});
  if(effect.lifeStealRatio&&lostHp>0)actionContext.lifeStealHp=(actionContext.lifeStealHp??0)+lostHp*effect.lifeStealRatio;
  if(attacker.team!==target.team&&vitalityDamage+absorbed>0){
    if(counterRaw>0){actionContext.receivedCounterDamage??=new Map();actionContext.receivedCounterDamage.set(target.id,(actionContext.receivedCounterDamage.get(target.id)??0)+counterRaw);}
  }
  if(attacker.team!==target.team&&vitalityDamage+absorbed>0){
    actionContext.dealtDirectDamage=true;
    if(critical.critical)actionContext.dealtCriticalDamage=true;
  }
  if(attacker.team!==target.team && vitalityDamage+absorbed>0) actionContext.gearImpacts.push({target,lostHp,absorbed,...copyDamageFlags(effect),damageType:effect.damageType,element:effect.element,elements:damageElements(effect),elementWeakness,weakness});
  if (vitalityDamage + absorbed > 0) {for(const element of damageElements(effect))reserveExposure(target, element, actionContext);}
  if(!reaction && attacker.team!==target.team && vitalityDamage+absorbed>0) actionContext.damagedAllyHits.add(target.id);
  if(attacker.team!==target.team&&vitalityDamage+absorbed>0&&target.passive?.type==='valmont_hit_counter')
    (actionContext.valmontHitTargets??=new Set()).add(target.id);
  // Reserve before nested reactions; settle after the whole attack so a later
  // weak target/hit can upgrade 3 MP to 5 MP. Shield damage and kills count.
  if (attacker.team !== target.team && vitalityDamage + absorbed > 0) {
    for (const source of battle.actors) {
      const passive = source.passive;
      if (!living(source) || source.id === attacker.id || source.team !== attacker.team
        || passive?.type !== "buffed_ally_mp"
        || !attacker.statuses.some(status => status.sourceId === source.id && passive.statusIds.includes(status.id))) continue;
      const existing = actionContext.supportMpSources?.get(source.id);
      if (existing) existing.weakness ||= weakness;
      else if (procAvailable(battle, source, "buffed_ally_mp")) {
        markProc(battle, source, "buffed_ally_mp");
        (actionContext.supportMpSources ??= new Map()).set(source.id, { weakness });
      }
    }
  }
  emitEvent(battle, {
    type: "damage",
    targetId: target.id,
    sourceId: attacker.id,
    ...(actionContext.moonlightCommanderId?{commanderId:actionContext.moonlightCommanderId}:{}),
    ...(absorbed>0&&hitShieldSourceId?{shieldSourceId:hitShieldSourceId}:{}),
    amount: vitalityDamage,
    ...(battle.tournament?{tournamentDirect:true}:{}),
    ...(cappedHit.info?{pvpDamage:cappedHit.info}:{}),
    ...(life.maxHpLost?{maxHpDamage:life.maxHpLost}:{}),
    absorbed,
    ...damageFlags(effect), damageFlags:damageFlags(effect), ...(effect.damageKind?{damageKind:effect.damageKind}:{}),
    element: effect.element, ...(effect.additionalElements?{elements:damageElements(effect)}:{}),
    weakness,
    weaknessMultiplier,
    ...(critical.critical?{critical:true,criticalMultiplier:critical.multiplier}:{}),
    damageType: effect.damageType,
    abilityId: actionContext.skillId ?? actionContext.skill?.id,
    area, reaction, hitIndex: actionContext.hitIndex ?? 0, ...(effect.to==='primary'?{primaryOnly:true}:{}),
    primary: target.id === actionContext.primaryTargetId,
    ...(actionContext.automatic ? { automatic: true } : {}),
  });
  write(
    battle,
    `${attacker.name}${actionContext.moonlightCommanderId?" (hiệu lệnh của "+getActor(battle,actionContext.moonlightCommanderId)?.name+")":""} → ${target.name}: ${vitalityDamage} sát thương${critical.critical?", Bạo Kích":""}${life.maxHpLost ? ", trừ HP tối đa" : ""}${actionContext.hybrid ? ` ${DAMAGE_TYPE_NAMES[effect.damageType]}` : ""}${absorbed ? `, khiên chặn ${absorbed}` : ""}${weakness ? `, yếu ${weaknessReason} (+${Math.round((weaknessMultiplier - 1) * 100)}%)` : ""}.`,
  );
  nirvanaHit(battle,attacker,target,effect,amount+baseAbsorbed,nirvanaIO);
  if(attacker.team!==target.team&&vitalityDamage+absorbed>0)chargeElementAllies(battle,attacker,actionContext,damageElements(effect));
  if(attacker.team!==target.team&&vitalityDamage+absorbed>0)chargeMagicSkillAllies(battle,attacker,effect,actionContext);
  if(attacker.team!==target.team&&vitalityDamage+absorbed>0)chargeReceivedElement(battle,attacker,target,effect,actionContext);
  maybeEnterContingency(battle,target,lostHp);
  if(living(target)&&weakness&&vitalityDamage+absorbed>0)observeBossWeakness(battle,attacker,target,actionContext,{write,emit:emitEvent});
  if (living(target) && weakness && vitalityDamage + absorbed > 0)
    suppressOnWeakness(
      battle,
      attacker,
      target,
      actionContext,
      write,
      (id, duration) =>
        applyStatus(battle, target, id, duration, attacker.id, {
          silent: true,
        }),
    );
  if (
    absorbed &&
    target.shield === 0 &&
    attacker.team !== target.team &&
    attacker.passive?.type === "shield_break_attack_buff"
  )
    actionContext.shieldBreakBuffs.add(attacker.passive.statusId);
  if(absorbed&&target.shield===0&&attacker.team!==target.team)exclusiveShieldBreak(battle,attacker,specialIO);
  if (absorbed && target.shield === 0 && living(target)) {
    const healer = getActor(battle, target.shieldSourceId);
    if (healer?.passive?.type === "shield_break_heal" && living(healer)) {
      const bonus = exclusivePassive(healer,"shield_break_heal_bonus");
      healHp(battle,target,stat(battle,healer,"magic") * healer.passive.multiplier * (1 + (bonus?.ratio ?? 0)),healer.id,"Dư âm thủy hộ",actionContext);
    }
    const refill=healer?.passive,rose=healer&&exclusivePassive(healer,'shield_break_restore_hp');
    if(refill?.type==='shield_break_mp'&&living(healer)&&procAvailable(battle,target,'shield_mp:'+healer.id)&&(target.mp<battleMaxMp(battle.content,target)||rose&&(target.hp<target.stats.maxHp||lifeDebt(target)>0))){
      markProc(battle,target,'shield_mp:'+healer.id);announcePassive(battle,healer,target.id);write(battle,healer.name+' kích hoạt '+refill.name+' cho '+target.name+'.');
      if(target.mp<battleMaxMp(battle.content,target))gainResource(battle,target,'mp',Math.ceil(scalingValue(refill,key=>stat(battle,healer,key))*refill.multiplier),healer.id);
      if(rose&&(target.hp<target.stats.maxHp||lifeDebt(target)>0))healHp(battle,target,scalingValue(rose,key=>stat(battle,healer,key))*rose.multiplier,healer.id);
    }
    if (target.passive?.type === "shield_break_status") {
      announcePassive(battle,target,target.id,target.passive.name??"Vỡ khiên");
      write(battle, `${target.name} vỡ khiên!`);
      for (const status of target.passive.statuses)
        applyStatus(battle, target, status.id, status.duration, attacker.id,{bypassControlImmunity:true});
    }
  }
  if(absorbed&&target.shield===0&&attacker.team!==target.team)gearShieldBroken(battle,target,attacker,{...gearIO,shield:(b,t,flat,sourceId)=>applyEffect(b,getActor(b,sourceId),[t],{type:'shield',flat},0,false)});
  if(vitalityDamage+absorbed>0) settleDamageTakenUses(battle,attacker,target,actionContext);
  if(vitalityDamage+absorbed>0) { gearAfterDirectHit(battle,target,{lostHp,absorbed,hpAfter},gearIO); if(weakness) gearObserveWeakness(battle,attacker,gearIO); }
  if (living(target) && (vitalityDamage || absorbed)) {
    for (const status of statusDefinitions(battle, target)) {
      if (status.onDamagedResource)
        gainResource(battle, target, status.onDamagedResource, 1);
    }
  }
  // Refresh an existing mark at most once per main round per target. New marks don't consume that quota.
  if (living(target) && effect.damageType === "magical" && vitalityDamage + absorbed > 0) {
    for (const mark of target.statuses) {
      const refresh = battle.content.statuses[mark.id].magicRefresh;
      const source = getActor(battle,mark.sourceId);
      if (refresh && source?.team === attacker.team && attacker.team !== target.team && !actionContext.newlyMarkedTargets.has(target.id + ":" + mark.id) && (!refresh.oncePerRound || mark.refreshedRound !== battle.round)) {
        mark.remaining = refresh.duration;
        mark.refreshedRound = battle.round;
        write(battle, `${target.name}: làm mới ${battle.content.statuses[mark.id].name} (${refresh.duration} lượt).`);
      }
    }
    if (effect.onHitStatus) {
      const applied = applyStatus(battle,target,effect.onHitStatus.status,effect.onHitStatus.duration,attacker.id,{stacks:target.id===actionContext.primaryTargetId?(effect.onHitStatus.primaryStacks??effect.onHitStatus.stacks??1):(effect.onHitStatus.stacks??1),chanceScaling:effect.onHitStatus.chanceScaling,charges:effect.onHitStatus.charges,appliedModifiers:effect.onHitStatus.appliedModifiers});
      recordCreatedExposure(battle.content,actionContext,applied);
      if (applied && !actionContext.preMarkedTargets?.has(target.id + ":" + applied.id)) actionContext.newlyMarkedTargets.add(target.id + ":" + applied.id);
    }
  } else if (living(target) && effect.damageType !== "magical" && vitalityDamage + absorbed > 0 && effect.onHitStatus) {
    recordCreatedExposure(battle.content,actionContext,applyStatus(battle,target,effect.onHitStatus.status,effect.onHitStatus.duration,attacker.id,{stacks:target.id===actionContext.primaryTargetId?(effect.onHitStatus.primaryStacks??effect.onHitStatus.stacks??1):(effect.onHitStatus.stacks??1),chanceScaling:effect.onHitStatus.chanceScaling,charges:effect.onHitStatus.charges,appliedModifiers:effect.onHitStatus.appliedModifiers}));
  }
  const exclusiveDispel=specialPassives(attacker,'skill_on_hit_dispel').find(p=>p.abilityIds.includes(actionContext.skillId));
  const dispelCount=effect.onHitDispelCount??exclusiveDispel?.count;
  if(living(target)&&vitalityDamage+absorbed>0&&dispelCount)dispelBuffs(battle,attacker,target,dispelCount);
  if(living(target)&&attacker.team!==target.team&&vitalityDamage+absorbed>0)
    northKe5AfterHit(battle,attacker,target,skillId,shieldedRoar,northKe5IO);
  if (living(target) && attacker.team!==target.team && vitalityDamage+absorbed>0 && attacker.passive?.type==="attack_status") {
    const {statusId,duration}=attacker.passive;
    const upgrade=exclusivePassive(attacker,'attack_status_upgrade');
    const options={chanceScaling:attacker.passive.chanceScaling};
    if(upgrade)options.appliedModifiers=Object.fromEntries(Object.entries(battle.content.statuses[statusId].modifiers??{}).map(([key,n])=>[key,n*upgrade.ratio]));
    if (applyStatus(battle,target,statusId,duration*(upgrade?.ratio??1),attacker.id,options)) announcePassive(battle,attacker,target.id);
  }
  if (!living(target)) {
    if (tryVengefulRevive(battle,target)) return;
    target.statuses = target.statuses.filter(
      (status) => !battle.content.statuses[status.id].turnStartAbility,
    );
    onActorDefeated(battle,attacker,target);
    checkCombatMode(battle,target,"owner_ko",modeIO);
    closeFormula(battle,target,modeIO,"owner_ko");
    write(battle, `${target.name} gục xuống.`);
  } else if (
    !reaction &&
    !area &&
    effect.damageType === "magical" &&
    vitalityDamage + absorbed > 0
  )
    triggerMagicFollowups(battle, attacker, target);
}

function applyStatus(
  battle,
  target,
  statusId,
  duration,
  sourceId,
  { silent = false, stacks = 1, charges, durationClock, flatSkillBonus, appliedModifiers, linkedAppliedModifiers, baseStatModifiers, debtMaxHpRatio, chanceScaling, bypassControlImmunity=false, exclusiveReaction=false, bypassBuffRejection=false } = {},
) {
  const definition = battle.content.statuses[statusId];
  const source = getActor(battle, sourceId);
  if(definition.skipTurn&&!bypassControlImmunity&&stunImmune(battle.content,target)){write(battle,target.name+' miễn nhiễm Choáng.');emitEvent(battle,{type:'status_immune',sourceId,targetId:target.id,statusId});return null;}
  if(chanceScaling){const chance=statusApplicationChance(battle.content,source,chanceScaling,battle);if(battle.random()>=chance){write(battle,target.name+' không bị '+definition.name+'.');emitEvent(battle,{type:'status_resisted',sourceId,targetId:target.id,statusId,chance});return null;}}
  if(definition.kind==='buff'&&!bypassBuffRejection){
    const seal=target.statuses.find(s=>battle.content.statuses[s.id]?.buffRejection&&(s.charges??1)>0&&(s.remaining==null||s.remaining>0));
    if(seal){
      consumeStatusCharge(target,seal);
      write(battle,`${target.name}: Phong Ấn chặn ${definition.name}, tiêu 1 lần.`);
      emitEvent(battle,{type:'effect_blocked',targetId:target.id,sourceId,statusId});
      return null;
    }
  }
  duration??=definition.defaultDuration;
  if (definition.kind === "debuff" && !definition.encounterBound) {
    const ward = target.statuses.find((status) => {
      const immunity = battle.content.statuses[status.id].effectImmunity;
      return (
        immunity &&
        (status.charges ?? immunity.charges) > 0 &&
        (!immunity.hostileOnly || (source && source.team !== target.team))
      );
    });
    if (ward) {
      const wardOwner=getActor(battle,ward.sourceId);
      ward.charges =
        (ward.charges ??
          battle.content.statuses[ward.id].effectImmunity.charges) - 1;
      if (ward.charges === 0)
        target.statuses = target.statuses.filter((status) => status !== ward);
      write(
        battle,
        `${target.name} miễn nhiễm ${definition.name}, tiêu 1 lần ${battle.content.statuses[ward.id].name}.`,
      );
      emitEvent(battle, {
        type: "effect_blocked",
        targetId: target.id,
        sourceId,
        statusId,
      });
      exclusiveWardBlocked(battle,wardOwner,target,specialIO);
      return null;
    }
  }
  const previous = target.statuses.find((status) => status.id === statusId);
  const debtAdded=definition.healingDebt ? Math.min(
    Math.ceil(target.stats.maxHp*(debtMaxHpRatio??definition.healingDebt.maxHpRatio)),
    Math.max(0,Math.floor(target.stats.maxHp*definition.healingDebt.capMaxHpRatio)-lifeDebt(target))
  ) : 0;
  if(definition.healingDebt&&debtAdded<=0)return previous??null;
  const previousStacks = definition.exposedElement ? availableExposureStacks(previous) : previous?.stacks ?? 0;
  target.statuses = target.statuses.filter((status) => status.id !== statusId &&
    !(definition.exposedElement && battle.content.statuses[status.id].exposedElement));
  const regenUpgrade=definition.regen?exclusivePassive(source??{},'skill_heal_regen'):null;
  const applied = {
    id: statusId,
    ...(regenUpgrade?{regenHealMultiplier:regenUpgrade.healMultiplier,regenMpRatio:regenUpgrade.mpRatio}:{}),
    ...(bypassControlImmunity?{bypassControlImmunity:true}:{}),
    ...(definition.healingDebt?{debtHp:(previous?.debtHp??0)+debtAdded}:{}),
    ...(baseStatModifiers?{baseStatModifiers:{...baseStatModifiers}}:{}),
    ...(flatSkillBonus!==undefined?{flatSkillBonus}:{}),
    ...(appliedModifiers?{appliedModifiers:{...appliedModifiers}}:{}),
    ...(linkedAppliedModifiers?{linkedAppliedModifiers:structuredClone(linkedAppliedModifiers)}:{}),
    ...(definition.untilMoonlightWaningEnd?markWaningBuff(battle,target):{}),
    remaining: duration ?? (definition.persistent ? null : duration),
    sourceId,
    stacks: Math.min(definition.maxStacks ?? 1, previousStacks + stacks),
    ...(previous?.refreshedRound !== undefined ? { refreshedRound: previous.refreshedRound } : {}),
  };
  if ((durationClock??definition.durationClock) === "round") applied.expiresAfterRound=battle.round+duration-1;
  if (definition.effectImmunity)
    applied.charges = definition.effectImmunity.charges;
  if (definition.damageUses) applied.charges=charges??definition.damageUses;
  if(definition.buffRejection||definition.consumeOnPaidSkill)applied.charges=charges??definition.buffRejection?.charges??definition.charges??1;
  if(definition.mpCostIncrease)applied.mpCostIncrease=definition.mpCostIncrease;
  if (definition.damageOverTime) {
    applied.potency = periodicPotency(definition,source,key=>stat(battle,source,key));
  }
  target.statuses.push(applied);
  // Count each successful application once, including a stun or a refresh, after wards and immunity.
  const growth=source?.passive?.debuffGrowth;
  if(growth&&definition.kind==='debuff'&&source.team!==target.team&&living(source)&&living(target)){
    const {resource}=growth;
    const before=source.resourceValues[resource];
    gainResource(battle,source,resource,1,source.id);
    const value=source.resourceValues[resource];
    if(value>before)emitEvent(battle,{type:'resource',sourceId,targetId:sourceId,resource,amount:value-before,value});
  }
  if(definition.kind==='debuff'&&debuffBatch(battle))witnessedDebuff(battle,target,{...specialIO,announce:announcePassive,maxMp:battleMaxMp});
  if(definition.healingDebt){
    emitEvent(battle,{type:'life_debt_applied',sourceId,targetId:target.id,amount:debtAdded,remaining:lifeDebt(target)});
    write(battle,`${target.name} nhận ${debtAdded} Thế Chấp, tổng ${lifeDebt(target)} HP.`);
  }
  clampBattleMp(battle.content,target);
  gearBuffApplied(battle,source,target,definition,gearIO);
  if(!silent&&!exclusiveReaction)exclusiveEnemyStatusApplied(battle,target,definition,specialIO);
  if (!silent) emitEvent(battle,{type:"status",sourceId,targetId:target.id,statusId,element:source?.element,beneficial:definition.kind!=="debuff"});
  if (!silent) write(battle, `${target.name}: ${definition.name}.`);
  if (definition.kind==='debuff' && source && source.team!==target.team && living(target) && (target.hp<target.stats.maxHp||lifeDebt(target)>0)) {
    for (const healer of battle.actors.filter(item=>living(item) && item.team===target.team && item.passive?.type==='debuff_received_heal')) {
      if ((target.hp>=target.stats.maxHp && lifeDebt(target)<=0) || !procAvailable(battle,target,'debuff_heal:'+healer.id)) continue;
      const amount=supportAmount({multiplier:healer.passive.multiplier},stat(battle,healer,'magic'));
      if (amount<=0) continue;
      markProc(battle,target,'debuff_heal:'+healer.id);
      announcePassive(battle,healer,target.id);
      write(battle,healer.name+' kích hoạt '+healer.passive.name+' cho '+target.name+'.');
      healHp(battle,target,amount,healer.id,healer.passive.name,{});
    }
  }
  return applied;
}

function releaseHeat(battle,source,targets,ratio,skillId){
  if(!targets.length)return;
  const context={...attackContext(battle,source),skillId,automatic:true,primaryTargetId:targets[0].id};
  write(battle,'Cinderella · '+battle.content.abilities[skillId].name);
  emitEvent(battle,{type:'ability_cast',sourceId:source.id,abilityId:skillId,targetId:targets[0].id,automaticCast:true,attack:true,area:targets.length>1});
  for(const victim of targets){
    if(!living(source)||!living(victim))continue;
    hit(battle,source,victim,{type:'damage',damageType:'physical',element:'fire',multiplier:0,unavoidable:true},0,
      {area:targets.length>1,reaction:true,actionContext:context,fixedDamage:Math.floor(victim.stats.maxHp*ratio)});
  }
  finishAttackContext(battle,source,context);
}

function detonateNorthKe5Blast(battle,source,target) {
  const context={...attackContext(battle,source),skillId:'north5.blast_detonation',automatic:true,primaryTargetId:target.id};
  const effect={type:'damage',damageType:'magical',damageKind:'effect',element:'plain',multiplier:0,unavoidable:true};
  for (const victim of [target,...adjacentAllies(battle,target)]) {
    const fixedDamage=Math.floor(victim.stats.maxHp*(victim===target ? .35 : .15));
    hit(battle,source,victim,effect,0,{area:true,reaction:true,actionContext:context,fixedDamage});
  }
  finishAttackContext(battle,source,context);
}

function retireDefeatedSummons(battle){
  const fallen=battle.actors.filter(actor=>actor.removeOnDefeat&&!living(actor));
  if(!fallen.length)return;
  const removed=new Set(fallen.map(actor=>actor.id));
  battle.sourceActors.push(...fallen);
  battle.actors=battle.actors.filter(actor=>!removed.has(actor.id));
}

function spawnSummonedEnemy(battle,owner,effect){
  if(!living(owner)||battle.outcome)return 0;
  const definition=battle.content.enemies[effect.enemyId];if(!definition)return 0;
  const tag=effect.addTag??effect.enemyId;
  const active=battle.actors.filter(actor=>actor.summonedBy===owner.id&&actor.addTag===tag&&living(actor)).length;
  const count=Math.max(0,Math.min(effect.count,effect.maxAdds-active));if(!count)return 0;
  const encounter=battle.content.encounters[battle.encounterId];
  const level=battle.enemyLevel??1;
  const scaled=levelScaledEnemyStats(definition,level,battle.content,1,encounter);
  for(let index=0;index<count;index++){
    battle.summonSerial=(battle.summonSerial??0)+1;
    const id='summon_'+owner.id+'_'+tag+'_'+battle.summonSerial;
    const add={...structuredClone(definition),definitionId:definition.id,id,team:owner.team,hp:scaled.maxHp,mp:scaled.maxMp,stats:scaled,shield:0,shieldSourceId:null,statuses:[],cooldowns:{},reactionRound:0,followUpRound:0,resourceValues:Object.fromEntries(Object.keys(definition.resources??{}).map(key=>[key,0])),summonedBy:owner.id,addTag:tag};
    add.level=level;
    initializeBoss(add);
    if(isNorthFoam(add))add.northFoamReadyRound=battle.round+1;
    if(effect.removeOnDefeat){
      const team=battle.actors.filter(actor=>actor.team===owner.team);
      team.forEach((actor,index)=>{actor.formationSlot??=index;});
      // Phase changes can summon replacements before checkOutcome retires the defeated adds.
      const occupied = new Set(team
        .filter(actor => !actor.removeOnDefeat || living(actor))
        .map(actor => actor.formationSlot));
      let formationSlot=0;while(occupied.has(formationSlot))formationSlot++;
      Object.assign(add,{removeOnDefeat:true,formationSlot});
    }
    battle.actors.push(add);if(add.northKe5!=='thicket'&&!add.heatRelay&&!isNorthFoam(add)&&Array.isArray(battle.queue))battle.queue.push(id);
    for(const initial of add.initialStatuses??[])applyStatus(battle,add,initial.status,initial.duration,add.id,{stacks:initial.stacks??1,silent:true});
    emitEvent(battle,{type:'summon_enemy',sourceId:owner.id,targetId:add.id,enemyId:definition.id,addTag:tag});
    write(battle,owner.name+' triệu hồi '+definition.name+'.');
  }
  return count;
}

function applyEffect(battle,actor,targets,effect,spent,area,context){
  if(context?.skill?.selectedAllyBuffBonus){
    effect=selectedAllyStatusEffect(context.skill,effect,getActor(battle,context.primaryTargetId),battle.content);
    if(!effect)return;
  }
  const batch=context??debuffBatch(battle);
  const ctx=batch?.exposures?batch:attackContext(battle,actor);
  return withDebuffBatch(battle,ctx,()=>applyEffectBody(battle,actor,targets,effect,spent,area,ctx));
}
function applyEffectBody(
  battle,
  actor,
  targets,
  effect,
  spent,
  area,
  actionContext = attackContext(battle, actor),
) {
  effect=moonlightEmpoweredBuff(battle,actor,effect);
  if(effect.type==='extend_debuffs'){extendHostileDebuffs(battle,actor,effect.turns,{...specialIO,announce:announcePassive,maxMp:battleMaxMp});return;}
  if(effect.type==='performance_stage'){applyPerformanceStage(battle,actor,effect,{order:orderActorIds,write,emit:emitEvent});return;}
  if(effect.type==='bind_turns'){bindTurns(battle,actor,targets[0],effect,{status:applyStatus,write,emit:emitEvent});return;}
  if(effect.type==='command_moonlight'){
    if(!canCommandMoonlight(battle,actor,effect.blessingId))return;
    const request={...(effect.hits!==undefined?{hits:effect.hits}:{}),...(effect.rankDamageFactor!==undefined?{rankDamageFactor:effect.rankDamageFactor}:{}),...(effect.multiplier!==undefined?{multiplier:effect.multiplier}:{}),...(effect.primaryMultiplier!==undefined?{primaryMultiplier:effect.primaryMultiplier,primaryTargetId:actionContext.primaryTargetId}:{})};
    if(effect.targetMode==='selected'){
      const target=targets.find(t=>t.id===actionContext.primaryTargetId),active=battle.moonlight?.[actor.team]?.active;
      if(!target||!living(target)||target.team===actor.team||(moonlightDefinitionForTarget(battle,actor.team)?.targetMode==='anchored_enemies'&&!active?.targets.includes(target.id))||!canCommandMoonlight(battle,actor,effect.blessingId))return;
      Object.assign(request,{targetMode:'selected',primaryTargetId:target.id});
    }
    if(effect.spendResource){
      const n=Math.min(effect.spendResource.max,actor.resourceValues[effect.spendResource.id]??0);if(n<=0)return;
      gainResource(battle,actor,effect.spendResource.id,-n);request.hits=n;
      write(battle,actor.name+': tiêu '+n+' '+actor.resources[effect.spendResource.id].name+'.');
    }
    commandMoonlight(battle,actor,effect.blessingId,moonlightIO,request);return;
  }
  if(effect.type==='selected_ally_exposure'){
    const ally=chosenAlly(battle,actor,actionContext.allyTargetId);
    if(eligibleSecondaryAlly(actor,ally,actionContext.skill))for(const target of targets){
      if(living(target))applyStatus(battle,target,'exposure_'+ally.element,undefined,actor.id,{stacks:effect.stacks});
    }
    return;
  }
  if(effect.type==='bound_exposure'){applyBoundExposure(battle,actor,targets,effect,actionContext,{status:applyStatus});return;}
  if(effect.hitsWhenTeamSpent)effect=spentTeamHits(effect,actionContext.teamResourceSpent?.[effect.hitsWhenTeamSpent.id]??0);
  if(effect.divideAmongTargets)effect={...effect,multiplier:effect.multiplier/Math.max(1,targets.filter(t=>living(t)).length)};
  if(effect.type==='team_resource'){const amount=effect.amount*(effect.perHitTarget?Math.min(effect.maxTargets,new Set(actionContext.gearImpacts.map(h=>h.target.id)).size):1);if(living(actor)&&amount>0){changeTeamResource(battle,actor,effect.resource,amount,teamIO);actionContext.explicitTeamCreated??=new Set();actionContext.explicitTeamCreated.add(effect.resource);}return;}
  if(effect.type==='revive'){if(living(actor))reviveTeam(battle,actor,effect,actionContext);return;}
  if(effect.teamResourceScaling)effect=scaledTeamEffect(battle.content,effect,actionContext.teamResourceValues[effect.teamResourceScaling.id]??0);
  if(effect.spentTeamResourceScaling)effect=scaledSpentTeamEffect(effect,actionContext.teamResourceSpent?.[effect.spentTeamResourceScaling.id]??0);
  if(effect.type==='restore_team'){restoreTeamAtResource(battle,actor,effect,actionContext,{...specialIO,clamp:clampBattleMp,maxMp:battleMaxMp});return;}
  if(effect.paidMpScaling)effect=paidMpDamageEffect(actionContext.skill,actor,effect,actionContext.paidMp??0);
  if (effect.formulaScaling) effect=formulaDamage(effect,actionContext.formula);
  if (effect.type === "damage" && actionContext.skill?.target === "random_enemies" && effect.to !== "self") {
    if(battle.pvpRules&&!actionContext.pvpDamage)actionContext.pvpTargetSnapshot=targets.map(t=>t.id);
    for (let index=0;index<(effect.hits??1) && living(actor);index++) {
      const pool=targetsFor(battle,actor,actionContext.skill);
      if (!pool.length) break;
      const roll=battle.random();
      if (!Number.isFinite(roll) || roll<0 || roll>=1) throw new Error("Nguồn chọn mục tiêu không hợp lệ.");
      const target=pool[Math.floor(roll*pool.length)];
      emitEvent(battle,{type:"random_target",sourceId:actor.id,targetId:target.id,hitIndex:index,totalHits:effect.hits??1});
      actionContext.hitIndex=index;
      hit(battle,actor,target,effect,spent,{area:true,reaction:actionContext.reaction===true,actionContext});
    }
    return;
  }
  if(battle.pvpRules&&effect.type==='damage'&&!actionContext.pvpDamage)actionContext.pvpTargetSnapshot=targets.filter(t=>t.team!==actor.team).map(t=>t.id);
  const selectedAlly=effect.selectAlly?priorityTaggedAlly(battle,actor,effect.selectAlly):null;
  const recipients = (effect.to==='all_enemies'?battle.actors.filter(t=>t.team!==actor.team&&living(t)):effect.to==='selected_ally'?[chosenAlly(battle,actor,actionContext.allyTargetId)].filter(Boolean):effect.selectAlly ? (selectedAlly?[selectedAlly]:[]) : effect.to === "self" ? [actor] : effect.to==='primary'?targets.filter(t=>t.id===actionContext.primaryTargetId):effect.to==='all_allies'?battle.actors.filter(t=>t.team===actor.team&&living(t)):targets).filter(t=>!effect.recipientElements||effect.recipientElements.includes(t.element));
  const supportSnapshot=effect.snapshotScaling?scalingValue(effect,key=>stat(battle,actor,key)):undefined;
  for (const target of recipients) {
    if (!living(target)||actor.team!==target.team&&(!northKe4Targetable(battle,target)||!northKe5Targetable(target))) continue;
    if(effect.requiresDamageHit&&!actionContext.gearImpacts.some(hit=>hit.target.id===target.id))continue;
    if(effect.type==='summon_enemy'){spawnSummonedEnemy(battle,actor,effect);continue;}
    if(effect.type==='reduce_cooldowns')reduceCooldowns(battle,actor.id,target,effect.amount,effect.excludeAbilityIds);
    if(effect.type==='increase_cooldowns'){
      const minimum=effect.minCooldown??1;
      let increased=0;
      for(const id of target.abilities??[]){
        const ability=battle.content.abilities[id];
        if(!ability||ability.activation==='passive'||(ability.cooldown??0)<minimum||id.startsWith('$'))continue;
        target.cooldowns??={};
        target.cooldowns[id]=(target.cooldowns[id]??0)+effect.amount;
        increased+=1;
      }
      if(increased){emitEvent(battle,{type:'cooldowns_increased',sourceId:actor.id,targetId:target.id,amount:effect.amount,count:increased});write(battle,target.name+': '+increased+' kỹ năng bị tăng '+effect.amount+' vòng hồi chiêu.');}
    }
    if (effect.type === "damage") {
      for (
        let i = 0;
        i < (effect.hits ?? 1) && living(target) && living(actor);
        i += 1
      ) {
        actionContext.hitIndex=i;
        hit(battle, actor, target, primaryDamageEffect(effect,target.id===actionContext.primaryTargetId), spent, { area:area||effect.to==='all_enemies', reaction:actionContext.reaction===true, actionContext });
      }
    }
    if (effect.type === "damage" && effect.randomSecondaryMultiplier && !actionContext.randomSecondaryDone && living(actor)) {
      actionContext.randomSecondaryDone=true;
      const primaryId=actionContext.primaryTargetId??target.id;
      const others=battle.actors.filter(item=>item.team!==actor.team&&living(item)&&item.id!==primaryId);
      if(others.length){
        const roll=battle.random();
        const secondary=others[Math.floor(roll*others.length)];
        emitEvent(battle,{type:'random_target',sourceId:actor.id,targetId:secondary.id,hitIndex:actionContext.hitIndex??0,secondary:true});
        hit(battle,actor,secondary,{...effect,multiplier:effect.randomSecondaryMultiplier,hits:1,randomSecondaryMultiplier:undefined},spent,{area:false,reaction:actionContext.reaction===true,actionContext});
      }
    }
    if (effect.type === "formula_field") openFormula(battle,target,actionContext.skill,effect,modeIO);
    if (effect.type === "edit_formula") {
      const field=activeFormula(battle,target);
      field.entries=editedFormulaEntries(field,actionContext.formulaEdit,actor,actionContext.skill);
      write(battle,actor.name+': hiệu chỉnh → '+field.entries.map(entry=>({lead:'Dẫn',break:'Phá',strike:'Kích'}[entry.tag])).join(' · ')+'.');
      emitEvent(battle,{type:'formula_edit',sourceId:actor.id,entries:structuredClone(field.entries)});
    }
    if (effect.type === "end_formula") closeFormula(battle,target,modeIO,"theorem");
    if (effect.type === "turn_order_field") applyTurnOrderField(battle,target,effect,modeIO,actionContext.skillId);
    if(effect.type==='end_mode'&&target.activeMode===effect.mode)leaveCombatMode(battle,target,'skill_end',modeIO);
    if(effect.type==='enter_mode'){
      const requirement = effect.entryTargetStatus;
      if (requirement && (actionContext.castTargetStacks?.get(requirement.id) ?? 0) < requirement.min) continue;
      if (target.activeMode && requirement) {
        if (effect.refreshActiveMode && target.activeMode === effect.mode) refreshRoundCombatMode(battle, target, modeIO);
        continue;
      }
      const payment=effect.entryResource;
      if(payment){
        if(target.activeMode||(target.resourceValues?.[payment.id]??0)<payment.amount)continue;
        gainResource(battle,target,payment.id,-payment.amount,actor.id);
      }
      enterCombatMode(battle,target,effect.mode,modeIO,effect.modeAppliedModifiers,effect.followUpBonus);
    }
    if (effect.type === "prepare_mode") prepareCombatMode(battle,target,effect.mode,modeIO);
    if (effect.type === "summon_companion") prepareCompanion(battle,target,effect.companion,modeIO);
    if(effect.type==='steal_base_stat')stealBaseStat(battle,actor,target,effect,{status:applyStatus,emit:emitEvent,write});
    if(effect.type==='extend_buffs'){extendBeneficial(battle,actor,target,effect.turns,{emit:emitEvent,write});continue;}
    if (effect.type === "heal") {
      const rawRequested=effect.targetMaxHpRatio!==undefined?Math.round(target.stats.maxHp*effect.targetMaxHpRatio):effect.spentLifeDebtRatio!==undefined?Math.round((actionContext.spentLifeDebt??0)*effect.spentLifeDebtRatio):supportAmount(effect,supportSnapshot??scalingValue(effect,key=>stat(battle,actor,key)),target.hp / target.stats.maxHp <= EMERGENCY_HP_THRESHOLD)+exclusiveHealBonus(battle,actor,target,actionContext.skill,specialIO);
      const healingBoost=actionContext.skill&&!actionContext.skill.id.startsWith('$')?exclusivePassive(actor,'skill_heal_regen')?.healMultiplier??1:1;
      const requested=Math.round(rawRequested*healingBoost*(actionContext.reaction||actionContext.automatic?1:gearSupportMultiplier(actor,'heal',actionContext.skill)));
      const healing=resolveHpHealing(battle,target,requested,actor.id,"",actionContext);
      if(!healing)continue;
      // MP goes to the healed ally, based on the heal Amaryllis authored for that target.
      grantHealMp(battle, actor, target, requested);
      gearSkillHealed(battle,actor,target,healing,actionContext,gearIO);
    }
    if (effect.type === "shield") {
      if(isInAgony(target)){write(battle,target.name+': Oán Hận chặn nhận khiên.');continue;}
      const amount = receivedSupport(battle.content,target,Math.round((actionContext.reaction||actionContext.automatic?1:gearSupportMultiplier(actor,'shield',actionContext.skill))*supportAmount(
        effect.primaryMultiplier!==undefined?{...effect,multiplier:target.id===actionContext.primaryTargetId?effect.primaryMultiplier:effect.multiplier}:effect,
        supportSnapshot??scalingValue(effect,key=>stat(battle,actor,key)),
      )),"shieldReceivedReduction");
      // Shields do not stack; a weaker shield cannot overwrite a stronger one.
      if (amount > target.shield) {
        const added=amount-target.shield;
        target.shield = amount;
        chargeSupportModes(battle,actor,actionContext);
        target.shieldSourceId = actor.id;
        if (effect.durationRounds!==undefined) target.shieldExpiresAfterRound=battle.round+effect.durationRounds-1;
        else delete target.shieldExpiresAfterRound;
        target.statuses = target.statuses.filter(
          (status) => !battle.content.statuses[status.id].expiresOnShieldGain,
        );
        emitEvent(battle, {
          type: "shield",
          targetId: target.id,
          sourceId: actor.id,
          amount,added,
        });
      }
      write(battle, `${target.name} có ${target.shield} khiên.`);
    }
    if (effect.type === "resource")
      gainResource(
        battle,
        target,
        effect.resource,
        effect.resource === "mp"
          ? mpRestoreAmount(effect, battleMaxMp(battle.content,target))
          : effect.amount,
        actor.id,
      );
    if (effect.type === "status") {
      const statusEffect=recipientStatusEffect(providerBuff(effect,target,battle.content),target,battle.content);
      const count = (effect.stacks ?? 1) + (effect.extraStacksIfPresent && actionContext.preMarkedTargets?.has(target.id + ":" + effect.status) ? effect.extraStacksIfPresent : 0);
      const extension = exclusivePassive(actor,"skill_status_duration",actionContext.skillId);
      const duration = statusEffect.duration === undefined ? undefined : statusEffect.duration + (extension?.statusId === effect.status ? extension.extraDuration : 0);
      const study = actor.passive?.type === 'target_study' ? actor.passive : null;
      if (study?.markStatus === effect.status) {
        const before = target.statuses.find(status => status.id === effect.status)?.stacks ?? 0;
        const applied = applyStatus(battle, target, effect.status, duration, actor.id, {stacks:count});
        const added = (applied?.stacks ?? 0) - before;
        if (added > 0 && living(actor)) applyStatus(battle, actor, study.buffStatus, undefined, actor.id, {stacks:added});
        continue;
      }
      if (battle.content.statuses[effect.status].exposedElement) recordCreatedExposure(battle.content,actionContext,applyStatus(battle, target, effect.status, duration, actor.id, {stacks:count}));
      else for (let i = 0; i < count; i++) {
        const applied = applyStatus(battle, target, effect.status, duration, actor.id, {charges:statusEffect.charges,durationClock:effect.durationClock,...(effect.baseStatModifiers?{baseStatModifiers:effect.baseStatModifiers}:{}),...(effect.flatSkillScaling?{flatSkillBonus:stat(battle,actor,effect.flatSkillScaling.stat)*effect.flatSkillScaling.multiplier}:{}),appliedModifiers:statusEffect.appliedModifiers,linkedAppliedModifiers:effect.linkedAppliedModifiers,debtMaxHpRatio:effect.debtMaxHpRatio,chanceScaling:effect.chanceScaling});
        if (!applied || applied.stacks >= (battle.content.statuses[effect.status].maxStacks ?? 1)) break;
      }
    }
    if (effect.type === "grant_extra_turn") {
      const cooldown=exclusivePassive(actor,'extra_turn_cooldown_reduction',actionContext.skillId);
      if(battle.phase==='main'&&cooldown&&living(target)&&cooldown.amount>(target.pendingExtraTurnCooldown?.amount??0)){
        target.pendingExtraTurnCooldown={amount:cooldown.amount,sourceId:actor.id};
      }
      if (battle.phase === "extra") write(battle, `${target.name}: bỏ qua cấp Lượt Thêm trong Vòng Phụ.`);
      else if (battle.extraTurnGrants.has(target.id)) write(battle, `${target.name}: đã có Lượt Thêm trong vòng này.`);
      else {
        battle.extraTurnGrants.add(target.id);
        battle.extraPhaseRequired = true;
        write(battle, `${target.name} nhận Lượt Thêm cho Vòng Phụ ${battle.round}.`);
        emitEvent(battle, {type:"extra_turn_granted",sourceId:actor.id,targetId:target.id,round:battle.round});
      }
    }
    if (effect.type === "toggle_status") {
      if (target.statuses.some((status) => status.id === effect.status)) {
        target.statuses = target.statuses.filter(
          (status) => status.id !== effect.status,
        );
        write(
          battle,
          `${target.name} kết thúc ${battle.content.statuses[effect.status].name}.`,
        );
      } else {
        const applied = applyStatus(
          battle,
          target,
          effect.status,
          effect.duration,
          actor.id,
          {charges:effect.charges,appliedModifiers:effect.appliedModifiers,linkedAppliedModifiers:effect.linkedAppliedModifiers},
        );
        if (applied && effect.linkedStatuses)
          applied.linkedStatuses = [...effect.linkedStatuses];
      }
    }
    if (effect.type === "dispel") {
      dispelBuffs(battle,actor,target,effect.count,effect.all);
    }
    if (effect.type === "cleanse") {
      const removed=takeDebuffs(battle.content,target,effect.count);
      if(removed.length)emitEvent(battle,{type:'cleanse',sourceId:actor.id,targetId:target.id,amount:removed.length,statusIds:removed.map(s=>s.id)});
      write(battle,effect.count!==undefined?target.name+': giải '+removed.length+' hiệu ứng bất lợi.':`${target.name} được giải hiệu ứng bất lợi.`);
    }
    clampBattleMp(battle.content,target);
  }
}

export function basicAbility(actor) {
  const magical = actor.basicDamageType === "magical";
  const mode=activeCombatMode(actor);
  const transformed=mode?.basicAttack;
  return {
    id: "$attack",
    name: magical ? "Phép cơ bản" : "Đánh thường",
    target: "enemy",
    presentation: actor.basicPresentation,
    ...(transformed?{cost:{resource:{id:mode.resource,amount:transformed.resourceCost}}}:{}),
    effects: !transformed&&actor.basicAttack
      ? structuredClone(actor.basicAttack)
      : [
          {
            type: "damage",
            damageType: magical ? "magical" : "physical",
            element: actor.element,
            multiplier: transformed?.multiplier??1,
          },
        ],
  };
}

export const DEFEND = {
  id: "$defend",
  name: "Phòng thủ",
  target: "self",
  effects: [
    { type: "status", status: "guard", duration: 1 },
    { type: "resource", resource: "mp", maxMpRatio: 0.05 },
  ],
};

export function executeAction(battle, command) {
  return resolveAction(battle, command);
}

function finishStatuses(
  battle,
  actor,
  oldStatuses,
  offensive,
  tickDuration = true,
) {
  actor.statuses = actor.statuses.filter((status) => {
    if (!oldStatuses.includes(status)) return true;
    if (battle.content.statuses[status.id].damageOverTime || status.expiresAfterRound!==undefined || battle.content.statuses[status.id].durationClock === "round") return true;
    if (offensive && battle.content.statuses[status.id].consumeOnAttack)
      return false;
    if (
      (battle.content.statuses[status.id].persistent &&
        status.remaining === null) ||
      (battle.content.statuses[status.id].durationClock === "main_turn" && battle.phase === "extra") ||
      !tickDuration
    )
      return true;
    status.remaining -= 1;
    if (
      status.remaining <= 0 &&
      battle.content.statuses[status.id].turnStartAbility
    )
      write(
        battle,
        `${actor.name}: ${battle.content.statuses[status.id].name} hết hiệu lực${actor.passive?.type === "field_growth" && actor.passive.statusId === status.id ? `, ${actor.passive.name} kết thúc` : ""}.`,
      );
    return status.remaining > 0;
  });
  clampBattleMp(battle.content,actor);
}

function resolveAction(battle,command,options){return withDebuffBatch(battle,{},()=>resolveActionBody(battle,command,options));}
function resolveActionBody(
  battle,
  { actorId, abilityId, targetId, allyTargetId, formulaEdit },
  { endTurn = true, resetEvents = true } = {},
) {
  if (battle.outcome) throw new Error("Trận đấu đã kết thúc.");
  const actor = activeActor(battle);
  if (!actor || actor.id !== actorId)
    throw new Error("Chưa đến lượt nhân vật này.");
  const skill = resolveBattleAbility(battle,actor,
    abilityId === "$attack"
      ? basicAbility(actor)
      : abilityId === "$defend"
        ? DEFEND
        : battle.content.abilities[abilityId]);
  if (
    !skill ||
    (!abilityId.startsWith("$") && !actor.abilities.includes(abilityId))
  )
    throw new Error("Nhân vật chưa có kỹ năng này.");
  if(skill.secondaryAllyTarget&&!eligibleSecondaryAlly(actor,chosenAlly(battle,actor,allyTargetId),skill))throw new Error("Hãy chọn một đồng đội hợp lệ.");
  const availability = abilityAvailability(battle, actor, skill);
  if (!availability.ok) throw new Error(availability.reason);
  if(isNorthFoam(actor)&&skill.id==='north8.foam_crash'&&battle.round<actor.northFoamReadyRound)throw new Error('Bong bóng còn đang tụ nước.');
  const legal = targetsFor(battle, actor, skill);
  const area = targetsAsGroup(skill);
  const targets = selectedTargets(battle,actor,skill,targetId);
  if (!targets.length) throw new Error("Mục tiêu không hợp lệ.");
  if (skill.effects.some(effect=>effect.primaryMultiplier!==undefined||effect.to==='primary') && !legal.some(target=>target.id===targetId)) throw new Error("Mục tiêu chính không hợp lệ.");
  if (skill.effects.some(effect=>effect.type==='edit_formula')) validateFormulaEdit(activeFormula(battle,actor),formulaEdit);
  const theorem=skill.effects.some(effect=>effect.formulaScaling) ? formulaSnapshot(battle,actor) : null;
  // Validate everything before mutating MP, resources or turn order.
  captureShieldAuras(battle);
  if (resetEvents) battle.events = [];
  recordEnemyTarget(battle, actor, skill, targetId);
  godActionStarted(battle,actor,skill,{write,emit:emitEvent,warn:announceTrialMechanic});
  const actionEventStart=battle.events.length;
  const supportScopeBefore=battle.supportChargeScope;battle.supportChargeScope={supportCharged:new Set()};
  const oldStatuses = [...actor.statuses];
  const mpBeforeAction=actor.mp;
  const initialResources={...actor.resourceValues};
  const castTargetStacks = skill.effects.some(effect => effect.entryTargetStatus || effect.consumeStatusAfterCast)
    ? new Map(targets[0].statuses.map(status => [status.id, status.stacks ?? 1]))
    : undefined;
  emitEvent(battle,{type:"ability_cast",sourceId:actor.id,abilityId:skill.id,label:skill.name,attack:skill.effects.some(effect=>effect.type==="damage"),presentation:skill.presentation,visualId:`cast-${battle.actionCount}-${actor.id}-${skill.id}`,perfect:theorem?.perfect??false,targetId,area,targetIds:targets.map(target=>target.id)});
  const mortgageBonusBeforeCost=mortgageDamageBonus(actor);
  const spentLifeDebt=skill.cost?.consumeAllLifeDebt?lifeDebt(actor):preferredLifeDebtCost(skill,actor);
  let totalPaidMp=mpCost(skill,actor,battle);
  actor.mp -= totalPaidMp;
  if(spentLifeDebt>0){payLifeDebt(actor,spentLifeDebt);emitEvent(battle,{type:'life_debt_spent',sourceId:actor.id,targetId:actor.id,amount:spentLifeDebt,remaining:lifeDebt(actor)});write(battle,actor.name+' tiêu '+spentLifeDebt+' Thế Chấp, còn '+lifeDebt(actor)+' HP.');}
  if(totalPaidMp>0){
    for(const status of [...actor.statuses])if(battle.content.statuses[status.id]?.consumeOnPaidSkill&&(status.charges??1)>0){
      consumeStatusCharge(actor,status);
      write(battle,actor.name+': Nhiễu Ma Lực tiêu 1 lần · trả '+totalPaidMp+' MP.');
    }
  }
  const teamCost=selectedTeamCost(battle,actor,skill);
  const paidTeam=teamCost?teamCostAmount(teamCost,teamResourceValue(battle,actor,teamCost.id)):0;
  if(teamCost)changeTeamResource(battle,actor,teamCost.id,-paidTeam,teamIO);
  const paidHp=hpCost(skill,actor);
  if(paidHp){actor.hp-=paidHp;emitEvent(battle,{type:"hp_spent",sourceId:actor.id,targetId:actor.id,amount:paidHp});write(battle,actor.name+" tiêu "+paidHp+" HP.");gearHpLoss(battle,actor,actor.hp,gearIO);maybeGrantLowHpImmortality(battle,actor,actor.hp,specialIO);}
  let spent = 0;
  const selectedResource = resourceCost(skill,actor);
  const deferredResource = selectedResource?.consumeAt === "after";
  if (selectedResource) {
    const cost = selectedResource;
    spent = cost.all ? actor.resourceValues[cost.id] : cost.amount;
    if (!deferredResource){actor.resourceValues[cost.id]-=spent;exclusiveResourceChanged(battle,actor,cost.id,-spent,specialIO);}
  }
  if (skill.cooldown) {
    const cooldown=skill.cooldown-northKe5CooldownReduction(battle,actor,skill.id);
    actor.cooldowns[skill.id]=cooldown>0?cooldown+1:0;
  }
  recordNorthernArt(actor,skill);
  write(battle, `${actor.name} dùng ${skill.name}.`);
  if (skill.cost?.preferResource) write(battle,actor.name+': tiêu '+(selectedResource ? spent+' '+actor.resources[selectedResource.id].name : totalPaidMp+' MP')+'.');
  const actionContext = attackContext(battle, actor);
  if(debuffBatch(battle)?.lampkeeperWitnesses)actionContext.lampkeeperWitnesses=debuffBatch(battle).lampkeeperWitnesses;
  setDebuffBatch(battle,actionContext);
  actionContext.spentLifeDebt=spentLifeDebt;
  actionContext.mortgageDamageBonus=mortgageBonusBeforeCost;
  actionContext.teamResourceSpent=teamCost?{[teamCost.id]:paidTeam}:{};
  actionContext.castMode=actor.activeMode;
  actionContext.skillId = skill.id;
  actionContext.skill = skill;
  actionContext.formula = theorem;
  actionContext.formulaEdit = formulaEdit;
  actionContext.primaryTargetId = targetId;
  actionContext.allyTargetId = allyTargetId;
  actionContext.initialResources=initialResources;
  actionContext.castTargetStacks=castTargetStacks;
  prepareExposureAttunement(actor,targets,actionContext);
  prepareGearHealing(battle,actor,targets,skill,actionContext);
  actionContext.baseStatBonuses = skillBaseStatBonuses(battle,actor,skill,targets);
  if (actor.passive?.type === 'detonation_base_growth' && actionContext.baseStatBonuses[actor.passive.stat]) actor.detonationBonus = actionContext.baseStatBonuses[actor.passive.stat];
  if (theorem?.baseMagic) actionContext.baseStatBonuses.magic=(actionContext.baseStatBonuses.magic??0)+theorem.baseMagic;
  if (theorem) emitEvent(battle,{type:'formula_burst',sourceId:actor.id,targetId,correct:theorem.correct,perfect:theorem.perfect,baseMagic:theorem.baseMagic});
  for (const [key,amount] of Object.entries(actionContext.baseStatBonuses)) {
    write(battle,actor.name+": "+actor.passive.name+" +"+amount+" "+(key==="magic"?"MAG":"ATK")+" căn bản cho chiêu này.");
    emitEvent(battle,{type:"skill_base_bonus",sourceId:actor.id,abilityId:skill.id,stat:key,amount});
  }
  actionContext.startStatusIds=new Set(oldStatuses.map(s=>s.id));
  actionContext.statRatioBonuses=specialSkillStatBonuses(actor,skill,{spentResource:selectedResource?.id,spent});
  for(const[key,n]of Object.entries(teamSpendStatBonuses(actor,skill,paidTeam)))actionContext.statRatioBonuses[key]=(actionContext.statRatioBonuses[key]??0)+n;
  if(actor.passive?.type==='spent_team_resource_stat'&&paidTeam){announcePassive(battle,actor);write(battle,actor.name+': '+actor.passive.name+' +'+Math.round(actor.passive.ratio*100)+'% ATK cho chiêu này.');}
  if(actor.passive?.type==='spent_team_resource_buff'&&paidTeam&&actor.passive.resource===teamCost?.id){
    announcePassive(battle,actor);applyStatus(battle,actor,actor.passive.statusId,actor.passive.duration,actor.id);
    write(battle,actor.name+': '+actor.passive.name+' kích hoạt sau khi tiêu Hồn Kiếm.');
  }
  actionContext.preMarkedTargets = new Set(battle.actors.flatMap(target => target.statuses.map(mark => target.id + ":" + mark.id)));
  const damageBonus = exclusivePassive(actor,"skill_damage",skill.id);
  if (damageBonus) actionContext.multiplier *= 1 + damageBonus.ratio;
  if (actor.passive?.type === "extra_mp_damage" && (skill.cost?.mp ?? 0) > 0 && skill.effects.some(effect => effect.type === "damage") && skill.activation !== "passive") {
    const cap = Math.ceil(skill.cost.mp * actor.passive.extraCostRatio);
    const extra = Math.min(actor.mp,cap);
    actor.mp -= extra;
    totalPaidMp+=extra;
    if(cap>0&&extra===cap)for(const[key,n]of Object.entries(specialSkillStatBonuses(actor,skill,{fullExtraPayment:true})))actionContext.statRatioBonuses[key]=(actionContext.statRatioBonuses[key]??0)+n;
    actionContext.multiplier *= 1 + (cap ? actor.passive.maxDamageBonus * extra / cap : 0);
    write(battle, `${actor.name}: ${actor.passive.name}, tiêu thêm ${extra}/${cap} MP.`);
  }
  actionContext.paidMp=totalPaidMp;
  exclusiveMpSpent(battle,actor,totalPaidMp,specialIO);
  const automaticSpent=payMpTeamResources(battle,actor,totalPaidMp,teamIO);
  for(const[id,n]of Object.entries(automaticSpent))actionContext.teamResourceSpent[id]=(actionContext.teamResourceSpent[id]??0)+n;
  actionContext.sharedPenetration=sharedPenetration(battle.content,automaticSpent);
  actionContext.sharedDamageBonus=spentSharedDamage(actor,automaticSpent);
  actionContext.hybrid =
    new Set(
      skill.effects
        .filter((effect) => effect.type === "damage")
        .map((effect) => effect.damageType),
    ).size > 1;
  const effectiveEffects=revelationEffects(battle,actor,skill,spent);
  actionContext.skill={...skill,effects:effectiveEffects};
  prepareGearShielding(battle,actor,actionContext,gearIO);
  northKe4BossCast(battle,actor,skill,northKe4IO);
  northKe5Cast(battle,actor,skill,northKe5IO);
  if(actor.heat&&actor.abilities.includes(skill.id))actor.heat.charged=true;
  for (const effect of effectiveEffects)
    applyEffect(battle, actor, targets, effect, spent, area, actionContext);
  for (const effect of effectiveEffects) {
    if (!effect.consumeStatusAfterCast) continue;
    const target = targets[0];
    const mark = target.statuses.find(status => status.id === effect.consumeStatus);
    if (!mark) continue;
    target.statuses = target.statuses.filter(status => status !== mark);
    emitEvent(battle,{type:'status_consumed',sourceId:actor.id,targetId:target.id,statusId:mark.id,amount:mark.stacks,remaining:0});
    write(battle, actor.name+' tiêu '+mark.stacks+' '+battle.content.statuses[mark.id].name+' trên '+target.name+'.');
  }
  gearGuardAfterShield(battle,actor,skill,actionContext,gearIO);
  recordRoundCategory(battle,actor,skill);
  for(const effect of skill.effects)if(effect.consumeSelfStatus)actor.statuses=actor.statuses.filter(status=>status.id!==effect.consumeSelfStatus);
  const resourcePassive=actor.passive;if(living(actor)&&resourcePassive?.type==='starting_resource_skill_chance'&&skill.id===resourcePassive.abilityId&&(actor.resourceValues[resourcePassive.resource]??0)<actor.resources[resourcePassive.resource].max){const chance=Math.min(resourcePassive.cap,Math.max(0,battleBaseStat(battle.content,actor,resourcePassive.stat))/resourcePassive.atStat*resourcePassive.cap);if(battle.random()<chance){announcePassive(battle,actor,actor.id);gainResource(battle,actor,resourcePassive.resource,resourcePassive.amount);}}
  for(const exclusive of exclusivePassives(actor).filter(p=>(!p.abilityIds||p.abilityIds.includes(skill.id))&&living(actor))) {
    if (exclusive.type === "after_skill_status") {
      const duration=battle.content.statuses[exclusive.statusId]?.persistent?undefined:exclusive.duration;
      for (const target of exclusive.to === "targets" ? targets.filter(living) : [actor]) applyStatus(battle,target,exclusive.statusId,duration,actor.id,{baseStatModifiers:exclusive.baseStatModifiers});
    }
    if (exclusive.type === "skill_resource_bonus" && (!exclusive.oncePerRound || procAvailable(battle,actor,"exclusive_resource"))) {
      const before = actor.resourceValues[exclusive.resource] ?? 0;
      gainResource(battle,actor,exclusive.resource,exclusive.amount);
      if (actor.resourceValues[exclusive.resource] > before) markProc(battle,actor,"exclusive_resource");
    }
    if (exclusive.type === "fresh_mark_bonus" && (!exclusive.oncePerRound || procAvailable(battle,actor,"exclusive_mark"))) {
      for (const target of targets.filter(living)) {
        if (!actionContext.preMarkedTargets.has(target.id + ":" + exclusive.statusId) && target.statuses.some(status => status.id === exclusive.statusId)) {
          const old = target.statuses.find(status => status.id === exclusive.statusId).stacks;
          let applied;
          for (let i=0;i<exclusive.amount;i++) {
            applied = applyStatus(battle,target,exclusive.statusId,exclusive.duration,actor.id);
            if (!applied || applied.stacks >= (battle.content.statuses[exclusive.statusId].maxStacks ?? 1)) break;
          }
          if (applied && applied.stacks > old) { markProc(battle,actor,"exclusive_mark"); break; }
        }
      }
    }
    if (exclusive.type === "consumed_targets_mp" && (actionContext.consumedTargets.get(exclusive.statusId)?.size ?? 0) >= exclusive.minTargets) gainResource(battle,actor,"mp",exclusive.amount);
    if (exclusive.type === "next_turn_heal") actor.pendingExclusiveHeal = { ratio: exclusive.ratio, sourceId: actor.id, name: exclusive.name };
  }
  finishExposureSkill(battle,actor,actionContext,{...specialIO,announce:announcePassive});
  exclusiveAfterSkill(battle,actor,skill,actionContext,specialIO);
  if (deferredResource) {
    const resourceId = selectedResource.id;
    const keep=specialResourceKeepChance(actor,skill.id,resourceId,key=>battleBaseStat(battle.content,actor,key));
    if(keep&&battle.random()<keep.chance){
      announcePassive(battle,actor,actor.id,keep.passive.name);
      write(battle,`${actor.name}: ${keep.passive.name} giữ lại ${actor.resources[resourceId].name}.`);
    }else{
      actor.resourceValues[resourceId] = Math.max(
        0,
        actor.resourceValues[resourceId] - spent,
      );
      exclusiveResourceChanged(battle,actor,resourceId,-spent,specialIO);
    }
  }
  const offensive = skill.effects.some((effect) => effect.type === "damage");
  // Once per attack action, after its damage and resource cost. New points belong to the next attack.
  if (offensive && living(actor)) {
    for (const status of statusDefinitions(battle, actor)) {
      const trigger = status.onAttackResource;
      const resource = actor.resources?.[trigger?.resource];
      if (
        !trigger ||
        !resource ||
        actor.resourceValues[trigger.resource] >= resource.max
      )
        continue;
      if (battle.random() < exclusiveAttackResourceChance(actor,status.id,trigger,key=>stat(battle,actor,key))) {
        const before = actor.resourceValues[trigger.resource];
        gainResource(battle, actor, trigger.resource, trigger.amount ?? 1);
        const gained = actor.resourceValues[trigger.resource] - before;
        if (gained > 0)
          write(
            battle,
            `${actor.name} tích ${gained} ${actor.resources[trigger.resource].name} từ ${status.name}: ${actor.resourceValues[trigger.resource]} / ${actor.resources[trigger.resource].max}.`,
          );
      }
    }
  }
  if(skill.id==='$defend'&&actor.passive?.type==='defend_adjacent_mp'&&living(actor)){
    const recipients=adjacentAllies(battle,actor);
    if(recipients.length){announcePassive(battle,actor);write(battle,actor.name+' kích hoạt '+actor.passive.name+'.');}
    const upgrade=exclusivePassive(actor,'defend_adjacent_support');
    for(const ally of recipients){
      gainResource(battle,ally,'mp',Math.ceil(battleMaxMp(battle.content,ally)*(upgrade?.ratio??actor.passive.ratio)),actor.id);
      if(upgrade)applyStatus(battle,ally,upgrade.statusId,upgrade.duration,actor.id);
    }
  }
  if(skill.id==='$defend'&&actor.passive?.type==='defend_element_mp'&&living(actor)){announcePassive(battle,actor);for(const ally of battle.actors.filter(a=>a.team===actor.team&&living(a)&&a.element===actor.passive.element))gainResource(battle,ally,'mp',Math.ceil(battleMaxMp(battle.content,ally)*actor.passive.ratio),actor.id);}
  if(skill.id==='$attack'&&actor.passive?.type==='basic_resource'&&living(actor)){gainResource(battle,actor,actor.passive.resource,actor.passive.amount,actor.id);exclusiveBasicResourceChance(battle,actor,key=>battleBaseStat(battle.content,actor,key),specialIO);}
  if(living(actor)&&actor.passive?.type==='skill_magic_charge'&&!skill.id.startsWith('$')&&skill.activation!=='passive')gainResource(battle,actor,actor.passive.resource,actor.passive.skillAmount,actor.id);
  if(skill.id==='$defend'){
    chargeSupportModes(battle,actor,actionContext);
    northKe5Defend(battle,actor,northKe5IO);
    heatDefend(battle,actor);
    holdBrake(battle,actor,write);
  }
  gearAfterAction(battle,actor,skill,gearIO,mpBeforeAction);
  if(skill.id==='$defend')switchDefenseStance(battle,actor,modeIO);
  if((offensive&&skill.survivingTargetRepeat)||skill.resourceFollowUp||skill.chanceFollowUp){
    if(offensive)finishAttackContext(battle,actor,actionContext);
    triggerResourceFollowUp(battle,actor,skill,actionContext);
    triggerSurvivingTargetRepeat(battle,actor,skill,actionContext);
    triggerChanceSkillFollowUp(battle,actor,skill,actionContext);
  }
  finishStatuses(battle, actor, oldStatuses, offensive, endTurn);
  if (offensive&&!skill.survivingTargetRepeat&&!skill.resourceFollowUp&&!skill.chanceFollowUp) finishAttackContext(battle, actor, actionContext);
  const soulsCreated=createdSwordSoulsThisAction(battle,actor,actionEventStart);
  if(soulsCreated>0)triggerSoulCreation(battle,actor,soulsCreated,teamIO);
  growTeamResources(battle,actor,skill,teamIO);
  triggerCreationSupport(battle,actor,skill,actionContext);
  triggerElementSupports(battle,actor,skill,actionContext);
  triggerElementSkillEchoes(battle,actor,skill,actionContext);
  triggerElementObservations(battle,actor,skill,actionContext);
  triggerShieldHitRepeat(battle,actor,skill,actionContext,targets);
  triggerOwnModeFollowup(battle,actor,skill,actionContext);
  triggerPowderFollowups(battle,actor,skill,actionContext);
  if(isNorthFoam(actor)&&skill.id==='north8.foam_crash'){
    actor.hp=0;
    write(battle,actor.name+' tan sau cú lao.');
  }
  battle.actionCount += 1;
  transitionBossPhases(battle, { write, restoreMp: gainResource, emit:emitEvent });
  recordFormulaAction(battle,actor,skill,modeIO);
  for(const owner of battle.actors)if(supportChargeEligible(owner,actor,skill))gainResource(battle,owner,owner.passive.resource,1,actor.id);
  triggerSupportFollowups(battle,actor,skill);
  triggerSupportSkillCounters(battle,actor,skill,actionContext);
  triggerShieldModeRouse(battle,actor,skill,actionContext);
  if(teamCost)triggerSpentResourceFollowups(battle,actor,teamCost);
  settleAllySkillFollowUps(battle);
  recordPaidMpForModes(battle,actor,totalPaidMp,modeIO);
  spendModeTurn(actor,battle.phase);
  for(const member of battle.actors)checkCombatMode(battle,member,'action_end',modeIO);
  if(supportScopeBefore)battle.supportChargeScope=supportScopeBefore;else delete battle.supportChargeScope;
  trialAfterAction(battle,actor,{write,emit:emitEvent});
  if (endTurn) {
    endTurnPassive(battle, actor);
    advance(battle);
  } else {settleMoonlight(battle,moonlightIO);checkOutcome(battle);}
  return battle;
}

function executeBossTurn(battle, actor) {
  battle.events = [];
  const oldStatuses = [...actor.statuses];
  beginBossRitualTurn(actor);
  const expeditionJob=northKe4BossJob(battle,actor)??northKe8BossJob(battle,actor);
  const available=id=>abilityAvailability(battle,actor,battle.content.abilities[id]).ok;
  const jobs = expeditionJob ? [{abilityId:expeditionJob}]
    : northKe5BossJobs(battle,actor,available)??bossTurnJobs(battle,actor,available);
  let heavyUsed = false;
  for (const [index, job] of jobs.entries()) {
    if (battle.outcome || !living(actor)) break;
    if(job.abilityId==='$wait'){battle.actionCount++;break;}
    let skill = battle.content.abilities[ritualJobAbility(actor,job)];
    const tail=actor.northKe4State?.tailId;
    if(skill.id==='north4.blade_sweep'&&tail&&!living(getActor(battle,tail)))skill=battle.content.abilities[actor.boss.phases[0].rotation[0][0]];
    if (
      !abilityAvailability(battle, actor, skill).ok ||
      (heavyUsed && skill.bossHeavy) ||
      (!job.readyRound && actor.bossState.pendingMoves.some(move=>move.abilityId===skill.id))
    )
      skill = battle.content.abilities[actor.boss.phases[0].rotation[0][0]];
    if (skill.bossHeavy) heavyUsed = true;
    const preferredIds = job.targetId ? [job.targetId] : undefined;
    const target = pickEnemyTarget(battle, actor, skill, preferredIds);
    if (!target) break;
    write(
      battle,
      `${actor.name} — Giai đoạn ${actor.bossState.phase}, hành động ${index + 1} / ${jobs.length}.`,
    );
    if (skill.windup && !job.readyRound) {
      const pending = {
        abilityId: skill.id,
        readyRound: battle.round + skill.windup.rounds,
        targetId: hasHostileAnchor(actor, skill) ? target.id : undefined,
      };
      prepareBossRitual(battle,actor,pending);
      actor.bossState.pendingMoves.push(pending);
      write(
        battle,
        `${actor.name} vận sức: ${skill.name}${hasHostileAnchor(actor, skill) ? ` nhắm ${target.name}` : ""}. ${skill.windup.message} Thi triển từ lượt boss ở vòng ${battle.round + skill.windup.rounds}.`,
      );
      battle.actionCount++;
    } else {
      beginRitualAction(actor,job,skill.id);
      resolveAction(
        battle,
        { actorId: actor.id, abilityId: skill.id, targetId: target.id },
        { endTurn: false, resetEvents: false },
      );
    }
  }
  finishStatuses(battle, actor, oldStatuses, false);
  finishBossRitualTurn(battle,actor);
  endTurnPassive(battle, actor);
  if (!battle.outcome) advance(battle);
}

export function forecastBattleAction(battle,command){
 const {content,random,rewardRandom,...state}=battle;
 const trial=structuredClone(state);trial.content=content;trial.pvpRules=battle.pvpRules;trial.random=()=>.5;trial.events=[];trial.log=[];
 resolveAction(trial,command,{endTurn:false});return trial;
}
export const forecastArenaAction=forecastBattleAction;
export function planAutoBattleTurn(battle, tactic){
 const actor=activeActor(battle);if(battle.arena||battle.chronicle||battle.outcome||actor?.team!=='party')return null;
 const guard=heatAuto(battle,actor);
 if(guard&&abilityAvailability(battle,actor,DEFEND).ok)return guard;
 return chooseBattleAction(battle,actor,{abilityAvailability,targetsFor,basicAbility,forecast:forecastBattleAction,refreshTrialAuras:syncTeamStatAuras},{auto:!battle.tournament,tactic});
}
export function planArenaEnemyTurn(battle){
 const actor=activeActor(battle);if((!battle.arena&&!battle.tournament)||battle.outcome||actor?.team!=='enemy')return null;
 return chooseBattleAction(battle,actor,{abilityAvailability,targetsFor,basicAbility,forecast:forecastArenaAction});
}
export function executeEnemyTurn(battle,plannedCommand) {
  const actor = activeActor(battle);
  if (!actor || actor.team !== "enemy") return;
  if (battle.training && actor.trainingDummy && actor.trainingBehavior !== "skills") {
    const skill = actor.trainingBehavior === "basic" ? basicAbility(actor) : battle.content.abilities["training.wait"];
    const target = pickEnemyTarget(battle, actor, skill);
    executeAction(battle, { actorId: actor.id, abilityId: skill.id, targetId: target?.id });
    return;
  }
  if(battle.arena||battle.tournament&&!battle.tournament.specialEncounter){
    const command=plannedCommand??planArenaEnemyTurn(battle);
    executeAction(battle,command);
    emitEvent(battle,{type:'arena_ai_decision',sourceId:actor.id,abilityId:command.abilityId,targetId:command.targetId,reason:command.aiReason,score:command.aiScore});
    if(battle.pvpRules?.debugDamage)write(battle,'[AI] '+actor.name+': '+command.aiReason+'.');return;
  }
  const godCommand = godEnemyCommand(battle, actor);
  if (godCommand) {
    const skill = godCommand.abilityId === "$defend" ? DEFEND : battle.content.abilities[godCommand.abilityId];
    const preferredIds = godCommand.targetId ? [godCommand.targetId] : undefined;
    const target = pickEnemyTarget(battle, actor, skill, preferredIds);
    executeAction(battle, { ...godCommand, targetId: target?.id });
    return;
  }
  if (actor.boss) return executeBossTurn(battle, actor);
  if(isNorthFoam(actor)){
    const skill=battle.content.abilities['north8.foam_crash'];
    const target=battle.round>=actor.northFoamReadyRound&&pickEnemyTarget(battle,actor,skill);
    return executeAction(battle,{actorId:actor.id,abilityId:target?skill.id:'$defend',targetId:target?target.id:actor.id});
  }
  const prepared=actor.preparedMove;
  if(prepared){
    if(battle.phase!=='main'||prepared.readyRound>battle.round){executeAction(battle,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});return;}
    delete actor.preparedMove;
    let skill=battle.content.abilities[prepared.abilityId];if(!abilityAvailability(battle,actor,skill).ok)skill=basicAbility(actor);
    const preferredIds = skill.id === prepared.abilityId && prepared.targetId ? [prepared.targetId] : undefined;
    const target = pickEnemyTarget(battle, actor, skill, preferredIds);
    executeAction(battle,{actorId:actor.id,abilityId:skill.id,targetId:target?.id});return;
  }
  const priority = actor.ai?.priorities?.map(rule => {
    const ability = battle.content.abilities[rule.abilityId];
    if (!ability || !abilityAvailability(battle, actor, ability).ok) return null;
    const targets = targetsFor(battle, actor, ability);
    let eligible = [];
    if (rule.when === "enemy_has_status") eligible = targets.filter(target => activeStatuses(target).some(status => status.id === rule.statusId));
    if (rule.when === "enemy_missing_status") eligible = targets.filter(target => !activeStatuses(target).some(status => status.id === rule.statusId));
    if (rule.when === "unshielded" && actor.shield === 0) eligible = targets;
    if (rule.when === "ally_hp_below") eligible = targets.filter(ally => ally.hp / ally.stats.maxHp < rule.ratio).sort((a,b) => a.hp/a.stats.maxHp-b.hp/b.stats.maxHp).slice(0, 1);
    if (rule.when === "ally_unshielded") eligible = targets.filter(ally => ally.shield === 0);
    if (rule.when === "missing_status") eligible = targets.filter(target => !target.statuses.some(status => status.id === rule.statusId));
    return eligible.length ? { ability, targetIds: eligible.map(target => target.id) } : null;
  }).find(Boolean);
  const skills = actor.abilities
    .map((id) => battle.content.abilities[id])
    .filter(
      (skill) =>
        abilityAvailability(battle, actor, skill).ok &&
        skill.effects.some((effect) => (effect.type === "damage" || effect.type === "grant_extra_turn")),
    );
  const rotation=actor.ai?.rotation;let rotated;
  if(rotation?.length){const id=rotation[(actor.aiRotationStep??0)%rotation.length];actor.aiRotationStep=(actor.aiRotationStep??0)+1;const candidate=battle.content.abilities[id];rotated=abilityAvailability(battle,actor,candidate).ok?candidate:basicAbility(actor);}
  const special = consumeNorthernArt(battle,actor,skill=>abilityAvailability(battle,actor,skill).ok);
  const skill = special??rotated??(priority
    ? priority.ability
    : skills.length && battle.random() < 0.7
      ? skills[Math.floor(battle.random() * skills.length)]
      : basicAbility(actor));
  const preferredIds = !special && !rotated ? priority?.targetIds : undefined;
  const target = pickEnemyTarget(battle, actor, skill, preferredIds);
  if(!target)return executeAction(battle,{actorId:actor.id,abilityId:'$defend',targetId:actor.id});
  if(skill.windup){
    battle.events=[];const oldStatuses=[...actor.statuses];actor.preparedMove={abilityId:skill.id,readyRound:battle.round+skill.windup.rounds,targetId:target?.id};
    if(battle.trial)announceTrialMechanic(battle,{write,emit:emitEvent},'warning',actor.name+' đang chuẩn bị',skill.name+' sẽ được thi triển ở vòng '+actor.preparedMove.readyRound+'.');
    emitEvent(battle,{type:'enemy_windup',sourceId:actor.id,abilityId:skill.id,label:skill.name,readyRound:actor.preparedMove.readyRound});
    write(battle,actor.name+' vận sức: '+skill.name+'. '+skill.windup.message);battle.actionCount++;
    finishStatuses(battle,actor,oldStatuses,false);endTurnPassive(battle,actor);advance(battle);return;
  }
  executeAction(battle,{actorId:actor.id,abilityId:skill.id,targetId:target?.id});
}
