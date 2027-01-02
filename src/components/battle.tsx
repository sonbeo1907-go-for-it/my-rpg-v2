"use client";
import {TrainingControls,TrainingFinished} from "./training-ground";
import {MoonlightBoard,MoonlightSeedMark} from './moonlight-board';
import {mirageForecast} from '../core/mirage-hazards.js';
import {combatModeCountdown,enemyTurnAction,hasExtraTurnGrant} from '../ui/combat-presentation.js';
import {GreatYokaiNotices} from './great-yokai';
import {bossActionCount} from '../core/encounter-rituals.js';
import {VoodooMark} from './voodoo-mark';
import {skillMasteryClass} from "../core/skill-rules.js";
import {lifeDebt} from '../core/life-debt.js';
import {TrialCombatNotice} from "./unrecorded-trials";
import {FarmPanel} from './farm';
import {ArenaPlayerBar} from './arena-experience';
import {SwordSoulBoard} from './sword-soul';
import {EvidenceBoard,GunpowderBoard,LocalCombatMode} from './vertosse';
import {isAlive,isInAgony} from "../core/actor-life.js";

import {resolveRankedAbility,resolveBattleAbility} from '../core/skill-resolver.js';
import {BattleResult} from "./battle-result";
import {isBattleFinished} from "../ui/battle-result-model.js";
import {commandAbilityIds} from '../core/combat-modes.js';
import { SummonScenes } from './summon-scenes';
import { FormulaBoards, FormulaForecast, FormulaSkillTag, FormulaScene, FormulaEditControl } from './formula-board';
import {midnightArt} from "./ashlyn-midnight";
import {morskayaArt} from "./morskaya-fx";
import { CombatEffects } from "./combat-effects";
import { AcademicEffects } from './academic-effects';
import { activeFormula, defaultFormulaEdit, validateFormulaEdit } from '../core/formula-field.js';
import { TurnOrder } from "./turn-order";
import { CosmicEffects } from "./cosmic-effects";
import { targetsAsGroup, randomTargetLabel, resourceCost } from "../core/conditional-combat.js";
import { encounterReturnPath } from "../core/quest-catalog.js";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {firstClearRewardLabel} from "../core/first-clear-labels.js";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useGame } from "../runtime/game-context";
import { basicAbility, DEFEND, abilityAvailability, targetsFor } from "../core/battle.js";
import { weaknessElements } from "../core/weakness.js";
import { activeStatuses } from "../core/status-state.js";
import { ELEMENT_NAMES, DAMAGE_TYPE_NAMES } from "../core/content.js";
import {northKe4Notices} from '../core/north-ke4-rules.js';
import {northKe5Notices,northKe5Targetable} from '../core/north-ke5-rules.js';
import {tideNotices} from '../core/bellhaven-tide.js';
import {heatNotices} from '../core/cinderella.js';
import {northKe8Notices} from '../core/north-ke8-rules.js';
import {northKe7Notices} from '../core/north-ke7-rules.js';
import {nirvanaNotices} from '../core/nirvana.js';
import { bossPhase, bossFireMultiplier } from "../core/boss-mechanics.js";
import { battleMaxMp,battleStat } from "../core/stat-values.js";
import { FOLLOW_UP_LABEL } from "../core/follow-up.js";
import {
  skillCost,
  TARGET_NAMES,
} from "../ui/skill-presentation.js";
import {
  resolveCombatTargets,
  compactSkillScaling,
  statusDetails,
  liveSkillChoices,
  compactNumber,
} from "../ui/combat-presentation.js";
import { ElementBadge, EmptyState, Icon, PageHeader, Modal, MirageSeals } from "./ui";
import { SkillBody } from "./skill-details";
import { CombatPopover } from "./combat-popover";
import {victoryRewardText} from '../core/quest-rewards.js';
import { victoryCoinReward } from "../core/economy.js";
import { useSettings } from "../runtime/settings-context";
import { dungeonDailyState } from "../core/dungeon-rules.js";
import {
  dungeonRewardText,
  enemyScaleSummary,
} from "../ui/dungeon-presentation.js";

function StatusBadge({ status, actor }: { status: any; actor: any }) {
  const { content, battle } = useGame();
  const definition = content.statuses[status.id];
  const info = statusDetails(status, actor, battle, content);
  return (
    <CombatPopover
      label={`Hiệu ứng ${definition.name}`}
      content={
        <>
          <span className="eyebrow">
            {definition.kind === "debuff"
              ? "HIỆU ỨNG BẤT LỢI"
              : "HIỆU ỨNG CÓ LỢI"}
          </span>
          <h3>{definition.name}</h3>
          <p>Nguồn: {info.source}</p>
          <p className="popover-duration">
            {info.duration}
            {status.stacks > 1 ? ` · ${status.stacks} tầng` : ""}
          </p>
          {info.lines.map((line: string, index: number) => (
            <p key={index}>{line}</p>
          ))}
        </>
      }
    >
      <button
        type="button"
        className={`status-badge ${definition.kind}`}
        aria-label={`Xem hiệu ứng ${definition.name}`}
        onClick={(event) => event.stopPropagation()}
      >
        {definition.name}
        {status.stacks > 1 || definition.exposedElement ? ` ×${status.stacks}` : ""} (
        {definition.healingDebt ? `${status.debtHp??0} HP` : definition.effectImmunity || definition.damageUses || definition.buffRejection || definition.consumeOnPaidSkill
          ? `${status.charges} lần`
          : status.remaining === null
            ? definition.consumeOnAttack
              ? "đòn kế"
              : "duy trì"
            : status.remaining}
        )
      </button>
    </CombatPopover>
  );
}
export function CombatantCard({
  actor,
  selected,
  affected,
  hovered,
  selectable,
  legal,
  onSelect,
}: {
  actor: any;
  selected: boolean;
  affected: boolean;
  hovered: boolean;
  selectable: boolean;
  legal: boolean;
  onSelect: () => void;
}) {
  const { battle, content } = useGame();
  const ownerId=battle.actionTurn?.ownerId??battle.delegatedTurn?.ownerId??battle.activeId;
  const acting = ownerId===actor.id && (!battle.outcome||battle.actionTurn);
  const modeClock = combatModeCountdown(actor, battle.round);
  const bubble=actor.shield>0 && battle.actors.some((a:any)=>a.id===actor.shieldSourceId&&a.definitionId==='morskaya');
  const voodoo=actor.statuses?.find((s:any)=>content.statuses[s.id]?.turnDelegation&&(s.remaining==null||s.remaining>0));
  return (
    <article
      className={`combatant ${actor.formationSpan===3?"yokai-colossus":""} ${!isAlive(actor) ? "fallen" : ""} ${acting ? "current-turn" : ""} ${actor.shield > 0 ? "has-shield" : ""} ${selected ? "is-target" : ""} ${affected ? "is-affected" : ""} ${hovered ? "turn-hovered" : ""}`}
      data-bubble-shield={bubble||undefined}
      data-actor-id={actor.id}
      data-team={actor.team}
      data-element={actor.element}
      data-agony={isInAgony(actor)}
      data-formation-span={actor.formationSpan??1}
      data-boss-art={actor.bossArt} data-god-part={battle.trial?.definition?.family==='imprisoned_god'&&actor.team==='enemy'?actor.definitionId:undefined}
    >
      {battle.trial?.definition?.family==='imprisoned_god'&&actor.team==='enemy'&&<div className={'god-part-portrait '+actor.definitionId} aria-hidden="true"/>}
      {bubble&&<i className="bellhaven-bubble" aria-hidden="true"/>}
      <MoonlightSeedMark battle={battle} actor={actor}/>
      {modeClock && (
        <span
          className="combat-mode-countdown"
          role="img"
          aria-label={`${modeClock.name} · còn ${modeClock.remaining} ${modeClock.unit}`}
          style={{"--mode-progress": `${modeClock.fraction * 100}%`} as CSSProperties}
        >
          <span aria-hidden="true">{modeClock.remaining}<small>{modeClock.roundBased ? "V" : "L"}</small></span>
        </span>
      )}
      <button
        className="target-hitbox"
        data-gamepad-target={actor.id}
        data-gamepad-legal={legal}
        aria-label={`Chọn mục tiêu: ${actor.name}`}
        aria-pressed={selected}
        disabled={!selectable || !isAlive(actor)}
        onClick={onSelect}
      />
      {actor.formationSpan===3&&<div className="yokai-colossus-art" aria-hidden="true"/>}
      {voodoo&&isAlive(actor)&&<VoodooMark turns={voodoo.remaining}/>}
      {selected && (
        <span className="target-corners" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
      {acting && <span className="acting-label">◆ Lượt hiện tại</span>}
      {battle.arena&&<span className={`arena-side-label ${actor.team}`}>{actor.team==='party'?'Đội của bạn':'Đội đối thủ'} · Ô {(actor.formationSlot??0)+1}</span>}
      <LocalCombatMode actor={actor}/>
      {actor.performanceStage&&battle.round<=actor.performanceStage.expiresAfterRound&&<p className="status-badge buff" aria-label="Sân Khấu đang hiệu lực">{actor.performanceStage.name} · Còn {actor.performanceStage.expiresAfterRound-battle.round+1} vòng</p>}
      <ElementBadge element={actor.element} />
      <h3>{actor.combatModes?.[actor.activeMode]?.displayName??actor.characterName??actor.name}</h3><small className="combat-level">Level {actor.level??1}</small>
      <small>{actor.role ?? (actor.boss ? "Siêu trùm" : "Đối thủ")}</small>
      {(actor.team === "enemy" || actor.statuses.some((status:any)=>content.statuses[status.id].exposedElement)) &&
        Boolean(
          weaknessElements(content,actor).length || actor.damageTypeWeaknesses?.length,
        ) && (
          <p className="weakness">
            Yếu:{" "}
            {[
              ...(weaknessElements(content,actor).map(
                (element: string) => (ELEMENT_NAMES as any)[element],
              ) ?? []),
              ...(actor.damageTypeWeaknesses?.map(
                (type: string) => `Mọi đòn ${(DAMAGE_TYPE_NAMES as any)[type]}`,
              ) ?? []),
            ].join(" / ")}{" "}
            (+50%)
          </p>
        )}
      {actor.team==='enemy'&&Object.values(actor.resistances??{}).some((value:any)=>value<1)&&<p className="enemy-resistances">Kháng: {Object.entries(actor.resistances).filter(([,value]:any)=>value<1).map(([element,value]:any)=>(ELEMENT_NAMES as any)[element]+' '+Math.round((1-value)*100)+'%').join(' / ')}</p>}
      {actor.group==='agony'&&<div className="agony-state" role="status">{isInAgony(actor)?<><strong>Oán Hận · đến hết vòng {actor.agonyState.expiresAfterRound}</strong><span>HP tối đa còn lại: {actor.stats.maxHp}</span><progress className="agony-bar" value={actor.stats.maxHp} max={actor.agonyState.initialMaxHp}/><small>Giảm 30% sát thương · Không nhận khiên hoặc hồi HP</small></>:<span>Người giữ đèn · {isAlive(actor)?'Chưa an nghỉ':'Đã an nghỉ'}{actor.agonyState?.cycles>0?' · HP tối đa đã mất: '+(actor.agonyState.initialMaxHp-actor.stats.maxHp):''}</span>}</div>}
      <div className="combat-bars">
        <label>
          <span>
            {actor.trainingInfiniteHp?'HP ∞ · Vô hạn':'HP '+actor.hp+' / '+actor.stats.maxHp}
          </span>
          <progress
            className="hp-bar"
            max={Math.max(1,actor.stats.maxHp)}
            value={actor.hp}
          />
        </label>
        {lifeDebt(actor)>0 && <label className="life-debt-meter" title="Hồi HP sẽ thanh toán Thế Chấp trước; phần dư mới hồi HP.">
          <span>Thế Chấp: {lifeDebt(actor)} HP</span>
          <progress aria-label="Sinh Mệnh Thế Chấp" max={Math.max(1,actor.stats.maxHp,lifeDebt(actor))} value={lifeDebt(actor)}/>
        </label>}
        <label>
          <span>
            MP {actor.mp} / {battleMaxMp(content,actor)}
          </span>
          <progress
            className="mp-bar"
            max={Math.max(1, battleMaxMp(content,actor))}
            value={actor.mp}
          />
        </label>
      </div>
      {actor.shield > 0 && (
        <p className="shield-value">
          {bubble?<i aria-hidden="true" className="bellhaven-pearl"/>:<Icon name="shield" />}
          Khiên: {actor.shield}
          {actor.shieldExpiresAfterRound !== undefined && <small> · đến cuối vòng {actor.shieldExpiresAfterRound}</small>}
        </p>
      )}
      {Object.entries(actor.resources ?? {}).filter(([id]) => {
        const passive=actor.passive;
        if(passive?.type!=='team_mp_charge_mode')return true;
        const mode=actor.combatModes[passive.modeId];
        const active=actor.activeMode===passive.modeId;
        return id===passive.chargeResource?!active:id===mode.resource?active:true;
      }).map(
        ([id, definition]: [string, any]) => (
          <p key={id} className="resource-value" data-show-after-silver-exit={id==='silver_mp'?true:undefined}>
            {definition.name}: {actor.resourceValues[id]} / {definition.max}
          </p>
        ),
      )}
      {actor.passive?.type==='detonation_base_growth' && <p className="resource-value">Tia sáng: +{actor.detonationBonus??0} / {actor.passive.cap} MAG</p>}
      <div className="status-list">
        {activeStatuses(actor).map((status: any) => (
          <StatusBadge key={status.id} status={status} actor={actor} />
        ))}
      </div>
    </article>
  );
}
function SkillInfo({
  skill,
  actor,
  target,
  reason,
}: {
  skill: any;
  actor: any;
  target: any;
  reason: string;
}) {
  const { content, battle } = useGame();
  const choices = liveSkillChoices(skill, actor, target, {...battle,content});
  const cost = resourceCost(skill,actor);
  return (
    <>
      <span className="eyebrow">THÔNG TIN KỸ NĂNG</span>
      <h3>{skill.name}</h3>
      <div className="popover-meta">
        <span>{skillCost(skill, actor, battle)}</span>
        <span>{(TARGET_NAMES as any)[skill.target]}</span>
      </div>
      {reason && <p className="unavailable-reason">{reason}</p>}
      <SkillBody skill={skill} actor={actor} content={content} choices={choices} combat/>
      <FormulaForecast battle={{...battle,content}} actor={actor} skill={skill}/>
      {cost && (
        <p>
          {actor.resources[cost.id].name}: {actor.resourceValues[cost.id] ?? 0}/
          {actor.resources[cost.id].max} ·{" "}
          {reason
            ? "Chưa đủ điều kiện thi triển."
            : `Sẽ tiêu ${choices.spent} khi dùng.`}
        </p>
      )}
      {skill.effects.some((effect: any) => effect.consumeStatus) && (
        <p>
          Mảnh trên {target?.name ?? "mục tiêu"}: {choices.stacks}.{" "}
          {skill.target === "all_enemies"
            ? "Mỗi đối thủ tính riêng số mảnh đang có."
            : ""}
        </p>
      )}
      <p className="popover-target">
        {skill.target === "adjacent_allies" ? "Hai ô kề: " + targetsFor({...battle,content},actor,skill).map((item:any)=>item.name).join(" · ") : skill.target === "random_enemies" ? randomTargetLabel(skill) : skill.target.startsWith("all_")
          ? (TARGET_NAMES as any)[skill.target] + (skill.effects.some((effect:any)=>effect.primaryMultiplier!==undefined||effect.to==='primary') ? ` · Chính: ${target?.name ?? ""}` : "")
          : `Mục tiêu: ${target?.name ?? actor.name}`}
      </p>

    </>
  );
}
function SkillCommand({
  skill,
  actor,
  target,
  selected,
  onSelect,
}: {
  skill: any;
  actor: any;
  target: any;
  selected: boolean;
  onSelect: () => void;
}) {
  const { content, battle, busy, battleUI } = useGame();
  const available = abilityAvailability({ ...battle, content }, actor, skill);
  const previewTargets = resolveCombatTargets(
    { ...battle, content },
    actor,
    skill,
    battleUI,
  );
  const previewTarget =
    battle.actors.find((item: any) => item.id === previewTargets.targetId) ??
    target;
  return (
    <CombatPopover
      label={`Kỹ năng ${skill.name}`}
      content={
        <SkillInfo
          skill={skill}
          actor={actor}
          target={previewTarget}
          reason={available.reason}
        />
      }
    >
      <button
        className={`skill-command ${selected ? "selected" : ""} ${skillMasteryClass(resolveRankedAbility(content,actor,skill).skillRank)}`}
        data-gamepad-skill={skill.id}
        aria-pressed={selected}
        aria-disabled={busy || !available.ok}
        onClick={() => {
          if (!busy && available.ok) onSelect();
        }}
      >
        <strong>{skill.name}<FormulaSkillTag battle={{...battle,content}} actor={actor} skill={skill}/></strong>
        <span className="command-scaling">
          {compactSkillScaling(skill, actor, previewTarget, content, battle)}
        </span>
      </button>
    </CombatPopover>
  );
}
function BossPhasePanel({ boss }: { boss: any }) {
  const { content, battle } = useGame();
  const phase = bossPhase(boss);
  if (!phase) return null;
  const suppression = boss.statuses.find(
    (status: any) => status.id === boss.boss.suppression?.statusId,
  );
  return (
    <section className="boss-phase-panel">
      <div>
        <span className="eyebrow">
          GIAI ĐOẠN {boss.bossState.phase} / {boss.boss.phases.length}
        </span>
        <h3>{boss.name} · {phase.name}</h3>
      </div>
      {boss.boss.suppression && <span>
        Kìm hãm {suppression?.stacks ?? 0}/{boss.boss.suppression.maxStacks}
        {suppression ? ` · ${suppression.remaining} lượt boss` : ""}
      </span>}
      <span>
        {boss.boss.suppression ? `Sát thương Hỏa ×${bossFireMultiplier(boss, {element:'fire'})}` : `Sát thương ×${phase.damageMultiplier??1}`} ·{" "}
        {bossActionCount({...battle,content},boss,phase.actionsPerTurn)} hành động/lượt
      </span>
      {boss.bossState.pendingMoves?.map((move: any, index: number) => (
        <strong className="telegraph" key={index}>
          Đang chuẩn bị: {content.abilities[move.abilityId].name} · Từ vòng {move.readyRound}{move.ritual?.cancelled?" · Đã ngắt":""}
        </strong>
      ))}
    </section>
  );
}
function BattleLog() {
  const { battle } = useGame();
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [battle?.log]);
  return (
    <section className="panel battle-log">
      <div className="section-heading">
        <h2>Nhật ký chiến đấu</h2>
        <span>Mới nhất ở cuối</span>
      </div>
      <ol ref={list}>
        {battle.log.map((line: string, index: number) => (
          <li key={index}>{line}</li>
        ))}
      </ol>
    </section>
  );
}

function ChronicleResultControls(){const {battle,content,busy,claimReward,startChronicleFight}=useGame();const router=useRouter();return <div className="stack-actions result-actions">{battle.outcome==='victory'?<>{!battle.rewardClaimed?<button className="gold" disabled={busy} onClick={claimReward}>Lưu tiến trình trận chiến</button>:<Link className="button gold" href={encounterReturnPath(content,battle.encounterId)}>Tiếp tục câu chuyện →</Link>}</>:<button className="gold" disabled={busy} onClick={async()=>{if(await startChronicleFight(battle.chronicle.locationId,battle.chronicle.instanceId))router.push('/battle');}}>Thử lại trận chiến</button>}<Link className="button" href={encounterReturnPath(content,battle.encounterId)}>Trở về địa điểm</Link></div>;}
function BattleResultControls() {
  const {
    battle,
    campaign,
    content,
    busy,
    claimReward,
    startBattle,
    startDungeon,
    startArena,
    runBattle,
  } = useGame();
  if(battle.arena){const result=battle.arena.result,mode=battle.arena.matchType??'normal',competitive=Boolean(battle.arena.matchId),settled=!competitive||Boolean(result);return <div className="stack-actions result-actions"><h2>Trận đấu kết thúc</h2>{battle.arena.forfeited&&<p>Rời trận · Xử thua.</p>}{competitive?<>{result?<><p><strong>+{result.honorAwarded} Danh Dự</strong> · Đã lưu{result.capped?' · Đã chạm trần Danh Dự ngày':''}</p>{mode==='ranked'&&<p>Điểm xếp hạng: {result.ratingBefore} → <strong>{result.ratingAfter}</strong></p>}</>:<><p>Đang chờ lưu kết quả. Không tìm trận mới cho đến khi lưu thành công.</p><button disabled={busy} onClick={()=>claimReward()}>Lưu lại kết quả</button></>}</>:<p>Không cấp thưởng hoặc EXP trong Luyện Tập.</p>}{battle.arena.mode==='match'?settled?<Link className="button gold" href={'/arena/match?mode='+mode+'&search=1'}>Tìm trận mới →</Link>:null:<button className="gold" disabled={busy} onClick={()=>startArena(battle.arena.teamId,battle.arena.seed)}>↻ Đánh lại cùng đội</button>}<Link className="button" href={battle.arena.mode==='match'?'/arena/match?mode='+mode:'/arena/practice'}>Trở về Đấu Trường</Link></div>;}

  const dungeon = battle.dungeon;
  const progress = dungeon ?? battle.storyWave;
  const betweenWaves =
    progress &&
    battle.outcome === "victory" &&
    progress.waveIndex + 1 < progress.totalWaves;
  const remaining = dungeon
    ? (dungeonDailyState(campaign, content, dungeon.typeId).remaining ?? 0)
    : 1;
  if (betweenWaves)
    return (
      <>
        <h2>
          Đã vượt {(progress.stageLabel ?? "Đợt").toLocaleLowerCase("vi")}{" "}
          {progress.waveIndex + 1}
        </h2>
        <p>
          Đội đang tiến sang màn tiếp theo, giữ nguyên thể trạng và hiệu ứng.
        </p>
        <button className="gold" disabled={busy} onClick={() => runBattle()}>
          Tiếp tục {(progress.stageLabel ?? "Đợt").toLocaleLowerCase("vi")}{" "}
          {progress.waveIndex + 2}
        </button>
      </>
    );
  return (
    <>
      <h2>
        {dungeon
          ? battle.outcome === "victory"
            ? "Hoàn thành thám hiểm"
            : "Chuyến đi đã kết thúc"
          : "Trận đấu kết thúc"}
      </h2>
      <p>Những người đồng hành đang chờ cuộc hành trình tiếp theo.</p>
      <div className="stack-actions result-actions">
        {battle.outcome === "victory" && !battle.rewardClaimed && (
          <button className="gold" onClick={claimReward}>
            Nhận thưởng chiến thắng
          </button>
        )}
        {!battle.trial&&<button
          className="gold"
          disabled={
            busy ||
            remaining <= 0 ||
            (battle.outcome === "victory" && !battle.rewardClaimed)
          }
          onClick={() =>
            dungeon
              ? startDungeon(dungeon.typeId, dungeon.difficultyId)
              : startBattle(battle.encounterId,battle.questDifficulty??undefined,content.encounters[battle.encounterId].superLevels?battle.enemyLevel:undefined)
          }
        >
          {dungeon ? "↻ Thám hiểm lại" : "↻ Đánh lại"}
        </button>}
        <Link
          className="button"
          href={
            dungeon
              ? `/dungeon/${dungeon.typeId}?selected=${dungeon.difficultyId}`
              : encounterReturnPath(content, battle.encounterId,battle.questDifficulty,battle.enemyLevel,battle.trial?.selection)
          }
        >
          {content.encounters[battle.encounterId]?.category==="casebook"?"Trở lại hồ sơ Blair":battle.trial?"Chọn lại điều kiện thử thách":dungeon ? "↑ Trở về chọn mức độ" : "↑ Trở về chọn trận"}
        </Link>
      </div>
      {dungeon && remaining <= 0 && (
        <p className="warning">Đã hết lượt nhận thưởng hôm nay.</p>
      )}
    </>
  );
}
export function BattlePage({tournamentResult}:{tournamentResult?:React.ReactNode}={}) {
  const { preferences } = useSettings();
  const [gamepadPhase, setGamepadPhase] = useState<"skill" | "target">("skill");
  const {
    content,
    battle,
    busy,
    runBattle,
    campaign,
    farm,toggleAutoBattle,stopFarming,abandonBattle,
    battleUI,
    updateBattleUI,
    animationSpeed,
    setAnimationSpeed,
    events,
    enemyOpening,
    notify,
  } = useGame();
  const router=useRouter();
  const [menuOpen,setMenuOpen]=useState(false),[confirmExit,setConfirmExit]=useState(false);
  const openBattleMenu=()=>{if(!busy){stopFarming();setConfirmExit(false);setMenuOpen(true);}};
  useEffect(()=>{
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('dialog[open], [role="dialog"]')&&battle&&!battle.outcome&&!busy){event.preventDefault();openBattleMenu();}};
    document.addEventListener('keydown',escape);return()=>document.removeEventListener('keydown',escape);
  },[battle?.sessionId,battle?.outcome,busy]);
  const [hovered, setHovered] = useState("");
  const [visualAction,setVisualAction]=useState<any>(null);
  const playingTurn=battle?.actionTurn;
  const visibleOutcome=playingTurn?null:battle?.outcome;
  const visualSource=battle?.actors.find((item:any)=>item.id===visualAction?.sourceId)
    ??battle?.sourceActors?.find((item:any)=>item.id===visualAction?.sourceId);
  const visualName=visualSource?.name??(visualAction?.sourceId?.startsWith('moonlight_')?'Nguyệt Quang Chúc Phúc':undefined);
  const [savedFormulaEdit,setSavedFormulaEdit]=useState<any>(null);
  useEffect(()=>setSavedFormulaEdit(null),[battle?.sessionId,battle?.activeId,battle?.round,battle?.phase,battleUI.skillId]);
  const actor = battle?.actors.find((item: any) => item.id === battle.activeId);
  const openingCue = enemyOpening?.sessionId === battle?.sessionId ? enemyOpening : null;
  const resolvedEnemyCue=battle&&!battle.arena&&!farm?.enabled
    ?enemyTurnAction(events,content,battle.actors):null;
  const enemyCue=openingCue??(!playingTurn||resolvedEnemyCue?.windup?resolvedEnemyCue:null);
  const activeOwner=battle?.actors.find((item:any)=>item.id===battle.delegatedTurn?.ownerId)??actor;
  const turnName=playingTurn?.ownerName??activeOwner?.name;
  const delegatedName=playingTurn
    ?playingTurn.actorId!==playingTurn.ownerId?playingTurn.actorName:undefined
    :actor&&actor.id!==activeOwner?.id?actor.name:undefined;
  const turnHeading=<><h2>Lượt của {turnName}</h2>{delegatedName&&<p className="combat-turn-delegate">{delegatedName} hành động thay</p>}</>;
  const commandActor = actor?.team === "party" ? actor : null;
  const skills = commandActor
    ? commandAbilityIds(commandActor).map((id:string)=>resolveBattleAbility({...battle,content},commandActor,id==="$attack"?basicAbility(commandActor):id==="$defend"?DEFEND:content.abilities[id]))
    : [];
  const skill =
    skills.find((item: any) => item.id === battleUI.skillId) ??
    skills[0] ??
    null;
  const targets = battle
    ? resolveCombatTargets(
        { ...battle, content },
        commandActor,
        skill,
        battleUI,
      )
    : null;
  const target = battle?.actors.find(
    (item: any) => item.id === targets?.targetId,
  );
  useEffect(() => {
    if (
      targets &&
      (targets.rememberedAlly !== battleUI.allyId ||
        targets.enemyId !== battleUI.enemyId)
    )
      updateBattleUI({
        allyId: targets.rememberedAlly,
        enemyId: targets.enemyId,
      });
  }, [
    targets?.rememberedAlly,
    targets?.enemyId,
    battleUI.allyId,
    battleUI.enemyId,
  ]);
  useEffect(() => {
    if (battle && !busy && !menuOpen && !battle.outcome && actor?.team === "enemy")
      void runBattle();
  }, [battle?.sessionId, battle?.activeId, battle?.round, busy,menuOpen]);
  useEffect(
    () => setGamepadPhase("skill"),
    [battle?.sessionId, battle?.activeId, battle?.round],
  );
  useEffect(() => {
    if (
      preferences.controlMode !== "gamepad" ||
      busy ||
      !commandActor ||
      battle?.outcome
    )
      return;
    const frame = requestAnimationFrame(() => {
      const element =
        gamepadPhase === "target"
          ? Array.from(
              document.querySelectorAll<HTMLButtonElement>(
                ".target-hitbox[data-gamepad-legal=true]",
              ),
            ).find(
              (button) => button.dataset.gamepadTarget === targets?.targetId,
            )
          : document.querySelector<HTMLButtonElement>(
              ".skill-command.selected",
            );
      element?.focus({ preventScroll: true });
      element?.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [
    gamepadPhase,
    busy,
    battle?.activeId,
    skill?.id,
    preferences.controlMode,
  ]);
  useEffect(() => {
    const input = (event: Event) => {
      if (
        preferences.controlMode !== "gamepad" ||
        !battle ||
        battle.outcome ||
        !commandActor
      )
        return;
      if(document.querySelector("dialog[open]"))return;
      const action = (event as CustomEvent).detail;
      if (busy) {
        if (["a", "up", "down", "left", "right", "lb", "rb"].includes(action))
          event.preventDefault();
        return;
      }
      const focused = document.activeElement as HTMLElement;
      const focusSkill = () =>
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLButtonElement>(".skill-command.selected")
            ?.focus(),
        );
      if (action === "b" && gamepadPhase === "target") {
        event.preventDefault();
        setGamepadPhase("skill");
        focusSkill();
        return;
      }
      if (action === "y") {
        event.preventDefault();
        const anchor =
          focused.closest(".combat-popover-anchor") ??
          document
            .querySelector(".skill-command.selected")
            ?.closest(".combat-popover-anchor");
        anchor?.dispatchEvent(new Event("rpg:help"));
        return;
      }
      if (gamepadPhase === "target") {
        if (["up", "down", "left", "right", "lb", "rb"].includes(action)) {
          event.preventDefault();
          const buttons = Array.from(
            document.querySelectorAll<HTMLButtonElement>(
              ".target-hitbox[data-gamepad-legal=true]:not(:disabled)",
            ),
          );
          const index = buttons.indexOf(focused as HTMLButtonElement);
          const direction = ["left", "up", "lb"].includes(action) ? -1 : 1;
          const next =
            buttons[
              (Math.max(0, index) + direction + buttons.length) % buttons.length
            ];
          next?.click();
          next?.focus();
          next?.scrollIntoView({ block: "nearest", inline: "nearest" });
        } else if (action === "a") {
          event.preventDefault();
          document
            .querySelector<HTMLButtonElement>(".execute:not(:disabled)")
            ?.click();
        }
        return;
      }
      if (
        ["up", "down", "lb", "rb"].includes(action) &&
        focused.matches(".skill-command")
      ) {
        event.preventDefault();
        const buttons = Array.from(
          document.querySelectorAll<HTMLButtonElement>(".skill-command"),
        );
        const index = buttons.indexOf(focused as HTMLButtonElement);
        const next =
          buttons[
            (index +
              (["up", "lb"].includes(action) ? -1 : 1) +
              buttons.length) %
              buttons.length
          ];
        next?.focus();
        next?.scrollIntoView({ block: "nearest" });
      } else if (
        action === "a" &&
        (focused.matches(".skill-command") || focused.matches(".execute"))
      ) {
        event.preventDefault();
        if (focused.getAttribute("aria-disabled") === "true") {
          focused
            .closest(".combat-popover-anchor")
            ?.dispatchEvent(new Event("rpg:help"));
          return;
        }
        if (focused.matches(".skill-command")) focused.click();
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        setGamepadPhase("target");
      }
    };
    window.addEventListener("rpg:gamepad", input);
    return () => window.removeEventListener("rpg:gamepad", input);
  }, [
    preferences.controlMode,
    battle,
    busy,
    commandActor,
    gamepadPhase,
    targets?.targetId,
  ]);
  if (!battle || !targets)
    return (
      <main className="page">
        <PageHeader title="Chiến trường" back="/quests" />
        <EmptyState>
          Chưa có trận đang diễn ra. Chọn một nhiệm vụ để xuất phát.
        </EmptyState>
        <Link className="button gold" href="/quests">
          Về chọn Quest
        </Link>
      </main>
    );
  function selectTarget(item: any) {
    if (busy || battle.outcome || !isAlive(item)) return;
    if (
      item.team === "enemy" &&
      skill?.target === "enemy" &&
      !targets!.legalIds.includes(item.id)
    ) {
      notify("Khiêu khích đang giới hạn mục tiêu của đòn đơn mục tiêu.");
      return;
    }
    if (
      item.team === "party" &&
      skill?.target === "self" &&
      item.id !== actor?.id
    ) {
      notify("Kỹ năng này chỉ tác động lên người sử dụng.");
      return;
    }
    updateBattleUI(
      item.team === "party" ? { allyId: item.id } : { enemyId: item.id },
    );
  }
  function renderActor(item: any) {
    return (
      <CombatantCard
        key={item.id}
        actor={item}
        selected={
          !playingTurn && !battle.outcome &&
          [targets!.allyId, targets!.enemyId].includes(item.id)
        }
        affected={
          !playingTurn && !battle.outcome &&
          targetsAsGroup(skill) &&
          targets!.affectedIds.includes(item.id)
        }
        hovered={hovered === item.id}
        selectable={!busy && !battle.outcome}
        legal={(targets?.legalIds.includes(item.id) ?? false)||(targets?.secondaryAllyIds.includes(item.id) ?? false)}
        onSelect={() => selectTarget(item)}
      />
    );
  }
  const available =
    commandActor && skill
      ? abilityAvailability({ ...battle, content }, commandActor, skill)
      : { ok: false, reason: "" };
  const ownFormula=commandActor?activeFormula({...battle,content},commandActor):null;
  let formulaEdit=defaultFormulaEdit(ownFormula);
  if(savedFormulaEdit){try{validateFormulaEdit(ownFormula,savedFormulaEdit);formulaEdit=savedFormulaEdit;}catch{}}
  const hasFormulaField=battle.actors.some((item:any)=>activeFormula({...battle,content},item));
  const roundLabel='Vòng '+((playingTurn?.phase??battle.phase)==='extra'?'Phụ':'Chính')+' '+(playingTurn?.round??battle.round);
  const arenaVersion=battle.arena?.rulesetVersion?` · Luật ${battle.arena.rulesetVersion}`:'';
  const targetLabel = skill?.target === "adjacent_allies" ? targetsFor({...battle,content},commandActor,skill).map((item:any)=>item.name).join(" · ") || "Không có đồng đội ở ô kề" : skill?.target === "random_enemies" ? randomTargetLabel(skill) : skill?.target.startsWith("all_")
    ? (TARGET_NAMES as any)[skill.target] + (skill.effects.some((effect:any)=>effect.primaryMultiplier!==undefined||effect.to==='primary') ? ` · Chính: ${target?.name ?? ""}` : "")
    : (target?.name ?? "");
  const secondaryAlly = skill?.secondaryAllyTarget ? battle.actors.find((item:any)=>item.id===targets.allyId&&targets.secondaryAllyIds.includes(item.id)) : null;
  const usesAllyElement = skill?.effects.some((effect:any)=>effect.type==='selected_ally_exposure');
  const secondaryEffectLabel = usesAllyElement ? 'Lấy hệ từ' : [...new Set((skill?.effects??[]).filter((effect:any)=>effect.to==='selected_ally').map((effect:any)=>effect.type==='shield'?'Khiên':content.statuses[effect.status]?.name).filter(Boolean))].join(' / ') || 'Hỗ trợ';
  const executionTargetLabel = skill?.secondaryAllyTarget ? `${usesAllyElement?'Địch':'Đánh'}: ${targetLabel} · ${secondaryEffectLabel}: ${secondaryAlly?.name??'Chưa chọn đồng đội'}` : targetLabel;
  if(battle.mirage && battle.outcome && !busy){
    const info=battle.mirage, won=battle.outcome==='victory';
    return <main className="page battle-page battle-results-page">
      <PageHeader title={info.complete?'Vượt qua Hầm Ngục Ảo Ảnh':won?'Vượt qua căn phòng':'Chuyến đi kết thúc'}
        subtitle={info.name+' · Phòng '+info.room+' · '+battle.round+' vòng'} back="/dungeon/mirage"/>
      <section className="panel">
        <h2>{content.encounters[battle.encounterId].name}</h2>
        {info.complete ? <div className="mirage-payout">
          <p>Đã vượt 5 tầng ở Lv.{info.level}. {Object.keys(info.rewards).length
            ? "Đã dùng 1 vé nhận thưởng. Tuần này còn "+info.tickets+" vé."
            : "Đã hết vé nhận thưởng tuần này."}</p>
          <MirageSeals amounts={info.rewards}/>
          {info.dust>0&&<strong className="mirage-dust"><Icon name="prism"/> {info.dust} Bụi Sao</strong>}
          <Link className="button" href="/shop?tab=mirage">Đổi Ấn Gương →</Link>
        </div> : <p>{won ? 'Nhận '+info.gain+' Mảnh Gương. Hãy chọn một di vật trước khi đi tiếp.'
          : 'Đội đã dừng chân ở tầng '+info.floor+'. Di vật và Mảnh Gương tan theo ảo ảnh.'}</p>}
        <Link className="button gold" href="/dungeon/mirage">{won&&!info.complete?'Chọn di vật →':'Trở về cửa ngục'}</Link>
      </section>
      <div className="ally-grid">{battle.actors.filter((a:any)=>a.team==='party').map(renderActor)}</div>
      {preferences.battleLogs&&<BattleLog/>}
    </main>;
  }
  if(battle.training&&battle.outcome&&!busy)return <TrainingFinished/>;
  if(battle.tournament&&isBattleFinished(battle)&&!busy)return <main className="page battle-page"><PageHeader title={battle.outcome==='victory'?'Tỷ thí kết thúc · Chiến thắng':'Tỷ thí kết thúc · Thất bại'} back="/chronicles/academy"/><section className="panel">{tournamentResult}</section><div className="ally-grid">{battle.actors.filter((a:any)=>a.team==='party').map(renderActor)}</div>{preferences.battleLogs&&<BattleLog/>}</main>;
  if(battle.arena&&isBattleFinished(battle)&&!busy)return <main className="page battle-page battle-results-page"><PageHeader title="Kết quả Đấu Trường" subtitle={battle.arena.opponentName} back="/arena"/><section className="panel arena-result"><h2>{battle.outcome==='victory'?'Chiến thắng':battle.outcome==='defeat'?'Thất bại':'Hòa'}</h2><p>{battle.round} vòng · {battle.arena.matchType==="ranked"?"Đấu Hạng với AI":battle.arena.mode==="match"?"Đấu Thường với AI":"Luyện Tập"}</p><BattleResultControls/></section><details className="result-team-review"><summary>Xem lại hai đội sau trận</summary>{['party','enemy'].map(team=><div className="ally-grid" key={team}>{battle.actors.filter((a:any)=>a.team===team).map(renderActor)}</div>)}</details>{preferences.battleLogs&&<BattleLog/>}</main>;
  if(isBattleFinished(battle)&&!busy&&!farm?.enabled)return <main className="page battle-page battle-results-page" data-dungeon-wave={battle.dungeon?battle.dungeon.waveIndex+1:undefined}><PageHeader title="Kết quả chiến đấu" subtitle={battle.dungeon?content.dungeons[battle.dungeon.typeId].name:content.encounters[battle.encounterId].name} back={battle.dungeon?`/dungeon/${battle.dungeon.typeId}?selected=${battle.dungeon.difficultyId}`:encounterReturnPath(content,battle.encounterId,battle.questDifficulty,battle.enemyLevel,battle.trial?.selection)}/><FarmPanel/><BattleResult>{battle.chronicle?<ChronicleResultControls/>:<BattleResultControls/>}</BattleResult><details className="result-team-review"><summary>Xem lại đội hình sau trận</summary><div className="ally-grid">{battle.actors.filter((a:any)=>a.team==='party').map(renderActor)}</div></details>{preferences.battleLogs&&<BattleLog/>}</main>;
  return (
    <main
      className="page battle-page"
      data-arena={Boolean(battle.arena)}
      data-speed={animationSpeed}
      data-combat-mode={battle.presentation?.background?battle.presentation.mode:battle.presentation?.scenes?.find((scene:any)=>scene.background)?.mode}
      data-gamepad-phase={gamepadPhase}
      data-dungeon-wave={
        battle.dungeon ? battle.dungeon.waveIndex + 1 : undefined
      }
    >
      <PageHeader
        onBack={openBattleMenu} backDisabled={busy}
        title={
          battle.mirage ? battle.mirage.name+' · Phòng '+battle.mirage.room : battle.dungeon
            ? `${content.dungeons[battle.dungeon.typeId].name} · ${content.dungeons[battle.dungeon.typeId].difficulties.find((item: any) => item.id === battle.dungeon.difficultyId).name}`
            : battle.tournament?(battle.tournament.specialEncounter?content.encounters[battle.encounterId].name:"Tỷ thí học viện"):battle.arena?"Đấu Trường":content.encounters[battle.encounterId].name
        }
        subtitle={
          battle.mirage ? content.encounters[battle.encounterId].name+' · '+roundLabel+(battle.mirage.forecast||battle.mirage.sovereign?' · '+mirageForecast(battle.mirage,battle.round):'') : battle.dungeon
            ? `${battle.dungeon.stageLabel ?? "Đợt"} ${battle.dungeon.waveIndex + 1}/${battle.dungeon.totalWaves}${battle.dungeon.revealRooms ? "" : ` · ${content.encounters[battle.encounterId].name}`} · ${roundLabel}`
            : `${battle.storyWave ? 'Đợt '+(battle.storyWave.waveIndex+1)+'/'+battle.storyWave.totalWaves+' · ' : ''}${roundLabel}${arenaVersion}`
        }
        back={
          battle.mirage ? '/dungeon/mirage' : battle.dungeon
            ? `/dungeon/${battle.dungeon.typeId}?selected=${battle.dungeon.difficultyId}`
            : battle.tournament?"/chronicles/academy":battle.arena?"/arena":encounterReturnPath(content, battle.encounterId,battle.questDifficulty,battle.enemyLevel,battle.trial?.selection)
        }
      >
        {battle.training&&<span data-training-controls><TrainingControls/></span>}
        {!battle.arena&&!battle.tournament&&!battle.chronicle&&!battle.outcome&&<button className="auto-battle-toggle" aria-pressed={Boolean(farm?.enabled)} disabled={busy&&!farm?.enabled} onClick={toggleAutoBattle}>Tự động: {farm?.enabled?'Bật':'Tắt'}</button>}
        {battle.arena&&<button className="button arena-exit" disabled={busy} onClick={openBattleMenu}>Rời trận · Xử thua</button>}
        <div className="combat-speed" role="group" aria-label="Tốc độ hiệu ứng">
          <button
            aria-pressed={animationSpeed === "normal"}
            onClick={() => setAnimationSpeed("normal")}
          >
            Bình thường
          </button>
          <button
            aria-pressed={animationSpeed === "fast"}
            onClick={() => setAnimationSpeed("fast")}
          >
            Nhanh
          </button>
        </div>
      </PageHeader>
      {menuOpen&&<Modal title={confirmExit?'Thoát trận?':'Menu trận đấu'} onClose={()=>{if(!busy){setMenuOpen(false);setConfirmExit(false);}}} className="battle-pause-menu">
        {confirmExit?<><p>{battle.mirage?'Thoát trận sẽ kết thúc cả chuyến đi và mất toàn bộ di vật.':battle.arena?'Rời Đấu Trường được tính là thua.':'Kết thúc trận đang dở và bỏ phần thưởng chưa nhận.'}</p><div className="stack-actions"><button className="danger" disabled={busy} onClick={async()=>{const destination=battle.mirage?'/dungeon/mirage':battle.training?'/chronicles/training':battle.tournament?'/chronicles/academy':battle.arena?'/arena':battle.dungeon?'/dungeon/'+battle.dungeon.typeId:encounterReturnPath(content,battle.encounterId,battle.questDifficulty,battle.enemyLevel,battle.trial?.selection);if(await abandonBattle()){setMenuOpen(false);router.push(destination);}}}>Xác nhận thoát trận</button><button disabled={busy} onClick={()=>setConfirmExit(false)}>Quay lại menu</button></div></>:<div className="stack-actions"><button className="gold" onClick={()=>setMenuOpen(false)}>Tiếp tục</button><button disabled={Boolean(battle.arena)} onClick={()=>router.push('/home')}>Tạm thoát</button><p className="muted">{battle.mirage?'Trận đấu được lưu sau mỗi hành động. Bạn có thể quay lại từ Hầm Ngục Ảo Ảnh.':battle.arena?'Đấu Trường không hỗ trợ tạm thoát. Rời trận được tính là thua.':'Về màn hình chờ. Trận được giữ khi phiên game này còn mở.'}</p><button className="danger" onClick={()=>setConfirmExit(true)}>Thoát trận</button></div>}
      </Modal>}
      <TrialCombatNotice/><FarmPanel/>
      {battle.storyWave && <section className="dungeon-wave-progress" aria-label="Tiến độ chương truyện"><div aria-live="polite"><strong>Đợt {battle.storyWave.waveIndex+1}/{battle.storyWave.totalWaves}</strong><span>Giữ HP, MP và trạng thái qua các đợt · Thắng toàn chương mới nhận thưởng</span></div></section>}
      {battle.dungeon && (
        <section
          className="dungeon-wave-progress"
          aria-label="Tiến độ hầm ngục"
        >
          <div aria-live="polite">
            <strong>
              {battle.dungeon.stageLabel ?? "Đợt"}{" "}
              {battle.dungeon.waveIndex + 1}/{battle.dungeon.totalWaves}
            </strong>
            <span>
              {enemyScaleSummary(battle.dungeon.enemyScale)} · Thưởng hoàn thành{" "}
              {dungeonRewardText(battle.dungeon.reward)}
            </span>
          </div>
          <ol>
            {Array.from({ length: battle.dungeon.totalWaves }, (_, index) => (
              <li
                key={index}
                className={
                  index < battle.dungeon.waveIndex
                    ? "cleared"
                    : index === battle.dungeon.waveIndex
                      ? "current"
                      : ""
                }
              >
                {index < battle.dungeon.waveIndex ? "✓" : index + 1}
              </li>
            ))}
          </ol>
        </section>
      )}
      <div className="boss-phase-list">{battle.actors
        .filter((item: any) => item.boss && isAlive(item))
        .map((boss: any) => (
          <BossPhasePanel key={boss.id} boss={boss} />
        ))}</div>
      <GreatYokaiNotices battle={{...battle,content}}/>
      {battle.northernArtNotice && <article className="yokai-notice" role="status">
        <Icon name="hourglass"/>
        <div className="yokai-notice-body">
          <small>Geogre · Oán Hận</small>
          <strong>{battle.northernArtNotice.ability} · Vòng này</strong>
          <p>{battle.northernArtNotice.advice} Chúc Phúc đang hoạt động sẽ chặn chiêu.</p>
        </div>
      </article>}
      <SummonScenes presentation={battle.presentation} actors={battle.actors} round={battle.round} sessionId={battle.sessionId}/>
      {battle.actors.some((a:any)=>a.definitionId==='morskaya')&&<link rel="preload" as="image" href={morskayaArt(campaign)}/>}
      {battle.actors.some((a:any)=>a.combatModes?.cinderella)&&<link rel="preload" as="image" href={midnightArt}/>}
      <CombatEffects events={events} content={content} sessionId={battle.sessionId} speed={playingTurn?.speed??animationSpeed} onCue={setVisualAction}/>
      <AcademicEffects events={events} sessionId={battle.sessionId} speed={animationSpeed}/>
      <CosmicEffects events={events} sessionId={battle.sessionId} speed={animationSpeed} arena={Boolean(battle.arena)}/>

      {battle.encounterSupport&&(battle.encounterSupport.cannon||battle.encounterSupport.supply)&&<div className="fortress-support-battle">Hỗ trợ pháo đài · ATK +{Math.round(battle.encounterSupport.modifiers.attack*100)}% · MAG +{Math.round(battle.encounterSupport.modifiers.magic*100)}% · RES +{Math.round(battle.encounterSupport.modifiers.resistance*100)}%</div>}<div className="battle-layout">
        <section className={`battlefield panel ${hasFormulaField?"has-academic-field":""} ${battle.encounterId==="north_hunt_11"?"north-forest":""}`}>
          {!battle.arena&&<FormulaScene battle={{...battle,content}} content={content}/>}
          {battle.actors.some((a:any)=>a.team==='enemy'&&isAlive(a)&&a.preparedMove)&&<section className="enemy-telegraphs" aria-live="polite">{battle.actors.filter((a:any)=>a.team==='enemy'&&isAlive(a)&&a.preparedMove).map((a:any)=><div key={a.id} data-enemy-telegraph={a.id}><Icon name="hourglass"/><div><strong>{a.name} đang chuẩn bị: {content.abilities[a.preparedMove.abilityId].name}</strong><p>{content.abilities[a.preparedMove.abilityId].windup.message} Thi triển từ lượt chính ở vòng {a.preparedMove.readyRound}.</p></div></div>)}</section>}
          <NorthExpeditionNotices battle={battle} content={content}/>
          {battle.arena&&<ArenaPlayerBar team="enemy"/>}
          {!battle.arena&&!farm?.enabled&&<div className="enemy-action-slot" role="status" aria-atomic="true">
            {enemyCue&&<div className="enemy-action-cue" data-enemy-action={openingCue?'opening':'resolved'}>
              <Icon name={enemyCue.windup?'hourglass':'sword'}/>
              <span><b>{enemyCue.sourceName}</b> {enemyCue.windup?'chuẩn bị':openingCue?'ra tay trước ·':'đã dùng'} <strong>{enemyCue.label}</strong></span>
            </div>}
          </div>}
          <div className={`enemy-grid ${battle.actors.some((a:any)=>a.team==='enemy'&&a.formationSpan===3)?'has-colossus':''}`}>
            {battle.actors
              .filter((item: any) => item.team === "enemy" && northKe5Targetable(item))
              .map(renderActor)}
          </div>
          <TurnOrder onHover={setHovered} />
          <FormulaBoards battle={{...battle,content}} content={content}/>
          <MoonlightBoard battle={{...battle,content}}/><MoonlightBoard battle={{...battle,content}} team="enemy"/>
          <SwordSoulBoard battle={{...battle,content}}/>{battle.arena&&<SwordSoulBoard battle={{...battle,content}} team="enemy"/>}<EvidenceBoard battle={{...battle,content}}/>{battle.arena&&<EvidenceBoard battle={{...battle,content}} team="enemy"/>}<GunpowderBoard battle={{...battle,content}}/>{battle.arena&&<GunpowderBoard battle={{...battle,content}} team="enemy"/>}
          <div className="ally-grid">
            {battle.actors
              .filter((item: any) => item.team === "party")
              .map(renderActor)}
          </div>
          {battle.arena&&<ArenaPlayerBar team="party"/>}
          {visibleOutcome && (
            <div className="battle-outcome">
              {battle.outcome === "victory"
                ? battle.rewardClaimed
                  ? `Chiến thắng · +${battle.dungeon ? dungeonRewardText(battle.dungeon.reward) : victoryRewardText(battle.victoryReward)} đã lưu`
                  : battle.dungeon &&
                      battle.dungeon.waveIndex + 1 < battle.dungeon.totalWaves
                    ? `Đã vượt ${(battle.dungeon.stageLabel ?? "Đợt").toLocaleLowerCase("vi")} ${battle.dungeon.waveIndex + 1} · Đang tiến vào ${(battle.dungeon.stageLabel ?? "đợt").toLocaleLowerCase("vi")} tiếp theo`
                    : battle.storyWave && battle.storyWave.waveIndex+1 < battle.storyWave.totalWaves
                      ? 'Đã vượt đợt '+(battle.storyWave.waveIndex+1)+' · Đang tiến vào đợt tiếp theo'
                      : "Chiến thắng · Chưa nhận thưởng"
                : battle.outcome === "defeat"
                  ? "Đội hình đã gục ngã"
                  : "Cuộc giao tranh tạm dừng"}
              {battle.xpAwards?.length>0&&<div className="battle-xp-awards"><strong>Kinh nghiệm đội hình</strong>{battle.xpAwards.map((r:any)=><span key={r.characterId}>{content.characters[r.characterId].name}: +{r.accepted} XP{r.points?` · Level ${r.fromLevel} → ${r.toLevel} · +${r.points} điểm`:""}{r.lost>0?` · ${r.lost} XP vượt giới hạn không được tích`:""}</span>)}<Link href="/characters?ownership=owned">Phân bổ điểm →</Link></div>}
              {battle.firstClearRewards?.some((r:any)=>['currency','exclusive_recipe','gear_recipe'].includes(r.type))&&<div className="recipe-unlocks"><strong>Thưởng lần đầu</strong>{battle.firstClearRewards.filter((r:any)=>['currency','exclusive_recipe','gear_recipe'].includes(r.type)).map((r:any,i:number)=><span key={i}>{firstClearRewardLabel(content,r)}</span>)}{battle.firstClearRewards.some((r:any)=>r.type==='exclusive_recipe'||r.type==='gear_recipe')&&<Link href={battle.firstClearRewards.some((r:any)=>r.type==='exclusive_recipe')?'/blacksmith?tab=exclusive':'/blacksmith?tab=effects'}>Đến Thợ Rèn →</Link>}</div>}
            </div>
          )}
        </section>
        <aside className="command-panel panel">
          <span className="eyebrow">HÀNH ĐỘNG</span>
          {visibleOutcome ? (
            farm?.enabled?<p>Đang tổng kết và chuẩn bị lượt farm tiếp theo…</p>:<BattleResultControls />
          ) : playingTurn||actor?.team==="enemy" ? (
            <>
              {turnHeading}
              <p className="combat-action-summary" role="status" aria-atomic="true" data-action-reaction={Boolean(playingTurn&&visualAction?.reaction)}>
                {playingTurn&&visualAction&&visualName
                  ? <><strong>{visualName}</strong> {visualAction.reaction?'chen vào · ':visualAction.automatic?'tự kích hoạt · ':'đang thi triển · '}{visualAction.label}{visualAction.reaction&&visualAction.skillName&&visualAction.skillName!==visualAction.label?' — '+visualAction.skillName:''}</>
                  : enemyCue&&(enemyCue.windup||openingCue) ? <><strong>{enemyCue.sourceName}</strong> chuẩn bị · {enemyCue.label}</>
                  : playingTurn ? 'Đang kết toán hành động…' : 'Đối thủ đang chuẩn bị…'}
              </p>
            </>
          ) : (
            <>
              {turnHeading}
              <p className="command-hint">
                Chọn kỹ năng và bấm trực tiếp vào thẻ mục tiêu. Rê chuột hoặc
                chạm giữ kỹ năng để xem chi tiết.
              </p>
              <div className="abilities">
                {skills.map((item: any) => (
                  <SkillCommand
                    key={item.id}
                    skill={item}
                    actor={actor}
                    target={target}
                    selected={item.id === skill?.id}
                    onSelect={() => updateBattleUI({ skillId: item.id })}
                  />
                ))}
              </div>
              {skill && (
                <>
                  {skill.effects.some((effect:any)=>effect.type==='edit_formula') && ownFormula?.entries.length>0 && <FormulaEditControl owner={actor} skill={skill} battle={{...battle,content}} content={content} value={formulaEdit} onChange={setSavedFormulaEdit} busy={busy}/>}
                  <FormulaForecast battle={{...battle,content}} actor={actor} skill={skill}/>
                  <div className="target-summary" aria-live="polite">
                    <span>MỤC TIÊU THỰC THI</span>
                    <strong data-dual-target-summary={skill.secondaryAllyTarget||undefined}>{executionTargetLabel}</strong>
                    {skill.cycleBaseId&&<small>{({inactive:"Chúc Phúc chưa hoạt động",waning:"Trăng Tàn",full:"Trăng Tròn",waxing:"Trăng Lên"} as any)[skill.cyclePhase]}</small>}
                    {skill.effects.some((effect:any)=>effect.type==="grant_extra_turn") && <small>{battle.phase==="extra" ? "Vòng Phụ: hiệu ứng cấp Lượt Thêm bị bỏ qua; vẫn tiêu MP và hồi chiêu." : hasExtraTurnGrant(battle.extraTurnGrants,targets.targetId) ? "Mục tiêu đã có Lượt Thêm trong vòng này; không cộng thêm lượt." : "Lượt Thêm sẽ thực hiện sau lượt chính, theo SPD ở đầu Vòng Phụ."}</small>}
                    {skill.target === "adjacent_allies" && <small>Hai ô kề cố định · nối vòng ô 1 ↔ 4. Ô trống và người đã gục bị bỏ qua.</small>}
                    {skill.target === "enemy_splash" && <small>{targets.affectedIds.length} mục tiêu · chính và hai ô kề, không nối vòng.</small>}
                    {skill.target === "random_enemies" && <small>{targets.affectedIds.length} đối thủ có thể bị chọn · mỗi đòn chọn lại, có thể trúng lặp.</small>}
                    {skill.target.startsWith("all_") && (
                      <small>
                        {targets.affectedIds.length} mục tiêu · không cần chọn
                        từng thẻ
                      </small>
                    )}
                  </div>
                  <button
                    className="gold execute"
                    aria-label={`Thực hiện: ${skill.name} → ${executionTargetLabel}`}
                    disabled={busy || Boolean(farm?.enabled) || !available.ok || !targets.targetId || Boolean(skill.secondaryAllyTarget&&!secondaryAlly)}
                    onClick={() =>
                      runBattle({
                        actorId: actor.id,
                        abilityId: skill.id,
                        targetId: targets.targetId,
                        ...(skill.secondaryAllyTarget?{allyTargetId:targets.allyId}:{}),
                        ...(skill.effects.some((effect:any)=>effect.type==='edit_formula') ? {formulaEdit} : {}),
                      })
                    }
                  >
                    <strong>{skill.name}</strong>
                    <span>→ {targetLabel}</span>
                  </button>
                </>
              )}
            </>
          )}
        </aside>
      </div>
      {preferences.battleLogs&&<BattleLog />}
    </main>
  );
}

function NorthExpeditionNotices({battle, content}: {battle:any; content:any}) {
 const notices: {id:string;name:string;lines:string[];flight?:{hp:number;maxHp:number};meter?:{hp:number;maxHp:number;label:string}}[]=[...northKe4Notices(battle),...northKe5Notices(battle, content),...nirvanaNotices(battle),...northKe7Notices(battle),...northKe8Notices(battle),...heatNotices(battle),...tideNotices(battle)];
 if(!notices.length)return null;
 return <section className="enemy-telegraphs" aria-live="polite">{notices.map(({id,name,lines,flight,meter})=>
   <div key={id} data-enemy-telegraph={id}><Icon name="hourglass"/><div><strong>{name}</strong>
     {lines.map(line=><p key={line}>{line}</p>)}
     {flight&&<progress className="enemy-flight-meter" aria-label={`Sức bay của ${name}`} value={flight.hp} max={flight.maxHp}/> }
     {meter&&<label className="nirvana-meter">{meter.hp.toLocaleString('vi-VN')} / {meter.maxHp.toLocaleString('vi-VN')}<progress className="enemy-flight-meter" aria-label={meter.label} value={meter.hp} max={meter.maxHp}/></label>}
   </div></div>
 )}</section>;
}
