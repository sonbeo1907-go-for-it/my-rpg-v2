"use client";
import { promotionalBanner } from "../core/rate-up.js";
import { getContent } from "./content";
import {northernArtNotice} from "../core/north-combat.js";
import {battleDiscoveries,mergeBestiary} from "../core/bestiary.js";
import {createTrainingBattle} from '../core/training-ground.js';
import {selectedHomeScene} from '../core/home-scenes.js';
import {moonlightSnapshot} from '../core/battle.js';
import {createCompetitiveArena} from '../core/arena-ranked.js';
import {reserveArenaMatch,settleArenaMatch} from '../core/arena-progression.js';
import {validateDraftFormation,arrangeDraftAI} from '../core/arena-draft.js';
import {createArenaBattle} from '../core/arena.js';
import {forfeitArenaBattle} from '../core/arena-identity.js';
import {saveArenaSession,takeAbandonedArena} from './arena-session.js';
import {ARENA_PACING,arenaSkillName,arenaActionSummary} from '../ui/arena-experience.js';
import {assertFortressLoadoutUnchanged} from '../core/fortress-session.js';
import {enterFortress,moveFortress,leaveFortress,beginFortressEvent,performFortressService,actFortressEvent} from '../core/fortress.js';
import { mirageUnlocked } from '../core/story-gates.js';
import { selectMirageRoom, leaveMirage } from '../core/mirage.js';
import { createMirageBattle, checkpointMirage } from '../core/mirage-combat.js';
import {beginChronicleEvent,actChronicle} from '../core/chronicles.js';
import {activeChronicleSnapshot,createChronicleBattle,restoreChronicleBattle,snapshotChronicleBattle,checkpointChronicleBattle,advanceChronicleWave,finishChronicleBattle} from '../core/chronicle-combat.js';
import {changeRevelation} from '../core/moonlight-revelation.js';
import {upgradeSkill} from '../core/skill-progression.js';
import {allocatePoints,limitBreak} from '../core/leveling.js';
import {activateEnhancement,reforgeEnhancement,chooseEnhancement} from '../core/character-enhancement.js';
import {sweepDungeon as sweepDungeonAction} from '../core/dungeon.js';
import {enemyTurnAction} from '../ui/combat-presentation.js';
import {combatFeedbackDuration} from "../ui/combat-timeline.js";
import {turnOrderEntries} from "../core/turn-delegation.js";
import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { createGameSave } from "../core/game-save.js";
import { settleDeveloperCoreOrder } from "../core/prisma-core-orders.js";
import {
  createBattle,
  activeActor,
  executeAction,
  executeEnemyTurn,
  planArenaEnemyTurn,
  planAutoBattleTurn,
} from "../core/battle.js";
import {prepareVictoryReward,victoryRewardText} from '../core/quest-rewards.js';
import {prepareCrimsonFarmRoll} from '../core/crimson-farm.js';
import { claimBattleReward, victoryCoinReward } from "../core/economy.js";
import { seededRandom } from "../core/random.js";
import {needsDailyVisit,visitDailyCommissions,claimDailyCommissions} from "../core/daily-commissions.js";
import {createFarmSession,recordFarmResult,stopFarmSession,validateFarmTarget} from '../core/farm-session.js';
import {dungeonDailyState,nextDungeonReset,dungeonDay} from "../core/dungeon-rules.js";
import { createGameMusic } from "../ui/game-music.js";
import { readSettings } from "../ui/preferences.js";
import { DEFAULT_AUTO_TACTIC, type AUTO_TACTICS } from "../core/auto-tactics.js";
import { createProfileStore } from "./profile-store.js";
import { desktopInvoke } from "./desktop";
import { createDungeonPreviewCache } from "./dungeon-preview.js";
import { dungeonRewardText } from "../ui/dungeon-presentation.js";
import { isQuestUnlocked } from "../core/quest-catalog.js";
import {
  createDungeonRun,
  advanceDungeonWave,
  claimDungeonReward,
  isFinalDungeonWave,
} from "../core/dungeon.js";

import {createStoryRun,advanceStoryWave,isFinalStoryWave} from '../core/story-waves.js';
const isFinalRun=(run:any)=>run.kind==='story'?isFinalStoryWave(run):isFinalDungeonWave(run);
const advanceRun=(content:any,run:any)=>run.kind==='story'?advanceStoryWave(content,run):advanceDungeonWave(content,run);
import { battlePresentation, isContinuingVictory } from "../core/combat-modes.js";
type DailyCoreReward = { saveId: string; amount: number; claimedDays: number; days: number };
type GameContextValue = {
  dailyCoreReward: DailyCoreReward | null;
  abandonBattle:()=>Promise<boolean>;
  enterMirageRoom:(lane:number)=>Promise<boolean>;
  startTraining:(config:any)=>boolean;
  finishTraining:()=>void;
  resetTraining:()=>boolean;
  farm:any;
  startFarming:(target:any,limit:number)=>boolean;
  stopFarming:()=>void;
  toggleAutoBattle:()=>void;
  startArena:(teamId:string,seed?:number)=>boolean;
  reserveCompetition:(match:any)=>Promise<boolean>;
  beginCompetition:(draft?:any,party?:string[])=>boolean;
  settleCompetition:()=>Promise<boolean>;
  abandonCompetition:()=>Promise<boolean>;
  fortressCommand:(kind:string,payload?:any)=>Promise<boolean>;
  visitChronicle:(locationId:string,observe?:boolean)=>Promise<boolean>;
  actChronicleScene:(locationId:string,instanceId:string,stepId:string,actionId:string)=>Promise<boolean>;
  startChronicleFight:(locationId:string,instanceId:string)=>Promise<boolean>;
  retreatChronicleFight:()=>Promise<boolean>;

  dailyNow: number;
  claimCommissions: (keys?: string[]) => Promise<boolean>;
  refreshCommissions: () => Promise<boolean>;
  content: any;
  campaign: any;
  battle: any;
  events: any[];
  enemyOpening: {sessionId: number; sourceId: string; sourceName: string; label: string; windup: boolean} | null;
  ready: boolean;
  entered: boolean;
  busy: boolean;
  notice: string;
  audio: any;
  battleUI: { allyId: string; enemyId: string; skillId: string };
  updateBattleUI: (
    changes: Partial<{ allyId: string; enemyId: string; skillId: string }>,
  ) => void;
  animationSpeed: "normal" | "fast";
  setAnimationSpeed: (speed: "normal" | "fast") => void;
  profiles: any[];
  activeProfile: any;
  profileError: string;
  desktop: boolean;
  savePromotion: (config: {groupId:string, featured:string[]|null}) => Promise<void>;
  startSummonAudio: () => void;
  checkDeveloperAccess: (id: number, saveId: string) => Promise<boolean>;
  buyDeveloperCoreOffer: (offerId: string, id: number, saveId: string) => Promise<boolean>;
  saveDirectory: string;
  refreshProfiles: () => Promise<void>;
  enterProfile: (id: number) => Promise<boolean>;
  createProfile: (username: string) => Promise<boolean>;
  renameProfile: (username: string) => Promise<boolean>;
  restoreProfile: (id: number) => Promise<boolean>;
  leaveProfile: () => boolean;
  openSaveDirectory: () => Promise<void>;
  transact: (
    operation: (current: any) => any,
    message?: string,
  ) => Promise<boolean>;
  startBattle: (id: string,difficultyId?:string,superLevel?:number,trial?:any) => boolean;
  progressionLocked:boolean;
  tournamentAudio:(group:string|null)=>void;
  updateMoonlightRevelation:(id:string,enabled:boolean)=>Promise<boolean>;
  upgradeCharacterSkill:(id:string,line:string,expectedRank:number)=>Promise<boolean>;
  updateAllocations:(id:string,allocations:Record<string,number>)=>Promise<boolean>;
  breakCharacterLimit:(id:string)=>Promise<boolean>;
  activateCharacterEnhancement:(id:string)=>Promise<boolean>;
  reforgeCharacterEnhancement:(id:string,lockedSlots:number[])=>Promise<boolean>;
  chooseCharacterEnhancement:(id:string,accept:boolean)=>Promise<boolean>;
  sweepDungeon:(id:string,difficultyId:string)=>Promise<boolean>;
  sweepResult:any;
  dismissSweepResult:()=>void;
  startDungeon: (id: string, difficultyId: string) => boolean;
  prepareDungeonPreview: (id: string, difficultyId: string, now?: Date) => any;
  runBattle: (command?: any) => Promise<void>;
  claimReward: () => Promise<void>;
  notify: (message: string) => void;
  toggleAudio: () => void;
  setVolume: (volume: number) => void;
  setAutoTactic: (tactic: keyof typeof AUTO_TACTICS) => void;
  setAudioEnabled: (enabled: boolean) => void;
  pendingBattleId: string | null;
  pendingDungeon: { typeId: string; difficultyId: string } | null;
  cancelNewBattle: () => void;
  confirmNewBattle: () => boolean;
};
export const GameContext = createContext<GameContextValue | null>(null);
export const useGame = () => {
  const value = useContext(GameContext);
  if (!value) throw new Error("Thiếu GameProvider");
  return value;
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Share the static catalog across routes without serializing it in each exported page.
const content = getContent();

export function GameProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const book = useSearchParams().get("book");
  const [campaign, setCampaign] = useState<any>(null);
  const [dailyNow,setDailyNow]=useState(()=>Date.now());
  const dailyAttempt=useRef("");
  useEffect(()=>{
    let timer:ReturnType<typeof setTimeout>;
    const tick=()=>{const now=new Date();setDailyNow(now.getTime());clearTimeout(timer);timer=setTimeout(tick,Math.min(60_000,nextDungeonReset(now).getTime()-now.getTime()+100));};
    const visible=()=>{if(!document.hidden){dailyAttempt.current="";tick();}};tick();window.addEventListener("focus",visible);document.addEventListener("visibilitychange",visible);
    return()=>{clearTimeout(timer);window.removeEventListener("focus",visible);document.removeEventListener("visibilitychange",visible);};
  },[]);
  const [liveContent, setLiveContent] = useState(content);
  const campaignRef = useRef<any>(null);
  const sweepRewardAttempt = useRef<any>(null);
  const store = useRef<ReturnType<typeof createProfileStore> | null>(null);
  const initializing = useRef<Promise<any> | null>(null);
  const activeProfileId = useRef<number | null>(null);
  const checkDeveloperAccess = useCallback(async (id: number, saveId: string) => {
    if (activeProfileId.current !== id) return false;
    try {
      return await store.current?.developerAccess(id, saveId) ?? false;
    } catch {
      return false;
    }
  }, []);
  const saveLock = useRef(false);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [profileError, setProfileError] = useState("");
  const [desktop, setDesktop] = useState(false);
  const [saveDirectory, setSaveDirectory] = useState("");
  const [activeProfile, setActiveProfile] = useState<any>(null);
  const runtime = useRef<any>(null);
  const discoveries=useRef<any[]>([]),discoveryAttempt=useRef("");
  const dungeonRun = useRef<any>(null);
  const scouting = useRef<ReturnType<typeof createDungeonPreviewCache> | null>(
    null,
  );
  function scoutingCache() {
    scouting.current ??= createDungeonPreviewCache(content, sessionStorage);
    return scouting.current;
  }
  const farmRef=useRef<any>(null);
  const [farm,setFarm]=useState<any>(null);
  const [sweepResult,setSweepResult]=useState<any>(null);
  const lock = useRef(false);
  const [battle, setBattle] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [enemyOpening,setEnemyOpening] = useState<GameContextValue["enemyOpening"]>(null);
  const [ready, setReady] = useState(false);
  const [entered, setEntered] = useState(false);
  const [busy, setBusy] = useState(false);
  const pendingQuestDifficulty=useRef<string|undefined>(undefined);
  const pendingSuperLevel=useRef<number|undefined>(undefined);
  const [pendingBattleId, setPendingBattleId] = useState<string | null>(null);
  const [pendingDungeon, setPendingDungeon] = useState<{
    typeId: string;
    difficultyId: string;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const noticeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((message: string) => {
    if (noticeTimeout.current) clearTimeout(noticeTimeout.current);
    setNotice(message);
    noticeTimeout.current = message ? setTimeout(() => setNotice(""), 3500) : null;
  }, []);
  useEffect(() => () => { if (noticeTimeout.current) clearTimeout(noticeTimeout.current); }, []);

  const [dailyCoreReward, setDailyCoreReward] = useState<DailyCoreReward | null>(null);
  useEffect(() => {
    if (!dailyCoreReward) return;
    const timer = setTimeout(() => setDailyCoreReward(null), 4500);
    return () => clearTimeout(timer);
  }, [dailyCoreReward]);

  function announceDailyCoreReward(before: any, after: any) {
    const previous = before?.coreCommerce?.pass;
    const pass = after.coreCommerce?.pass;
    if (previous && pass?.orderId === previous.orderId && pass.claimedDays > previous.claimedDays) {
      setDailyCoreReward({ saveId: after.save_id, amount: pass.dailyCores, claimedDays: pass.claimedDays, days: pass.days });
    }
  }
  const [battleUI, setBattleUI] = useState({
    allyId: "",
    enemyId: "",
    skillId: "$attack",
  });
  const [animationSpeed, setSpeed] = useState<"normal" | "fast">("normal");
  const speedRef = useRef<"normal" | "fast">("normal");
  const autoTactic = useRef<keyof typeof AUTO_TACTICS>(DEFAULT_AUTO_TACTIC);
  const battleSerial = useRef(0);
  const eventIdentity=useRef(new WeakMap<object,number>());
  const eventSerial=useRef(0);
  const lastTurn = useRef("");
  const music = useRef<any>(null);
  const [audio, setAudio] = useState<any>({ enabled: true, volume: 0.35 });
  const syncProfiles = () => setProfiles([...(store.current?.entries ?? [])]);
  const persist = async (next: any) => {
    if (!store.current || activeProfileId.current === null)
      throw new Error("Hãy chọn hồ sơ trước khi lưu.");
    const previous = campaignRef.current;
    const bestiary=mergeBestiary(next.bestiary,discoveries.current,content);
    const saved = await store.current.save(activeProfileId.current, {...next,bestiary});
    announceDailyCoreReward(previous, saved.campaign);
    // Publish discovery only after the profile write commits successfully.
    next.bestiary=bestiary;
    setActiveProfile(saved);
    syncProfiles();
  };
  const publish = (actionTurn: any = null) => {
    const current = runtime.current;
    discoveries.current=mergeBestiary(discoveries.current,battleDiscoveries(current,content),content);
    if(current?.arena){try{saveArenaSession(localStorage,activeProfileId.current,current);}catch{}}
    const turn = current
      ? `${battleSerial.current}-${current.round}-${current.phase}-${current.cursor}-${activeActor(current)?.id}`
      : "";
    if (turn !== lastTurn.current) {
      lastTurn.current = turn;
      setBattleUI((previous) => ({ ...previous, skillId: activeActor(current)?.combatModes?.[activeActor(current)?.activeMode]?.allowedAbilities[0] ?? "$attack" }));
    }
    if (current?.outcome === "victory" && !isContinuingVictory(current)) {
      if (music.current?.state().group !== "victory") music.current?.start("victory");
    } else if (current?.outcome && !isContinuingVictory(current)) music.current?.stop();
    else if(current?.arena) music.current?.updateArena(current,battleSerial.current);
    else music.current?.setBattleOverride(current ? battlePresentation(current.actors)?.music : null);
    // Engine holds RNG functions/content references. Only publish serializable view data to React.
    setBattle(
      current
        ? {
            presentation: current.arena?null:battlePresentation(current.actors),
            teamResources:structuredClone(current.teamResources??{}),
            moonlight:moonlightSnapshot(current),
            linkedBossState:structuredClone(current.linkedBossState??null),
            tide:structuredClone(current.tide??null),
            encounterId: current.encounterId,
            northernArtNotice: northernArtNotice(current),
            training:structuredClone(current.training??null),
            contributions:structuredClone(current.contributions??null),
            actionCount:current.actionCount,
            actionTurn,
            arena:structuredClone(current.arena??null),
            chronicle:structuredClone(current.chronicle??null),
            mirage:structuredClone(current.mirage??null),
            trial:structuredClone(current.trial??null),
            questDifficulty:current.questDifficulty,enemyLevel:current.enemyLevel,xpAwards:structuredClone(current.xpAwards??[]),
            sessionId: battleSerial.current,
            actors: structuredClone(current.actors),
            sourceActors: structuredClone(current.sourceActors ?? []),
            dungeon: structuredClone(current.dungeon ?? null),
            storyWave: structuredClone(current.storyWave ?? null),
            turnOrderField: structuredClone(current.turnOrderField),
            mainTurnOrder: [...current.mainTurnOrder],
            queue: [...current.queue],
            delegatedTurn: structuredClone(current.delegatedTurn??null),
            cursor: current.cursor,
            round: current.round,
            phase: current.phase,
            extraTurnGrants: [...current.extraTurnGrants],
            outcome: current.outcome,
            rewardClaimed: current.rewardClaimed,
            victoryReward: current.victoryReward,
            firstClearRewards: current.firstClearRewards,
            log: [...current.log],
            activeId: activeActor(current)?.id,
          }
        : null,
    );
    setEvents(
      current
        ? current.events.map((event: any, index: number) => ({
            ...event,
            key: (()=>{let id=eventIdentity.current.get(event);if(id===undefined){id=++eventSerial.current;eventIdentity.current.set(event,id);}return `${battleSerial.current}-${id}`;})(),
          }))
        : [],
    );
  };
  function updateFarm(next:any){farmRef.current=next;setFarm(next);}
  function stopFarming(reason='Đã dừng theo yêu cầu'){updateFarm(stopFarmSession(farmRef.current,reason));}
  function settleFarm(current:any,before:any,after:any){updateFarm(recordFarmResult(farmRef.current,battleSerial.current,current,before,after));}
  function startFarming(target:any,limit:number){
    if(lock.current||saveLock.current||farmRef.current?.enabled)return false;
    if(runtime.current&&(!runtime.current.outcome||runtime.current.outcome==='victory'&&!runtime.current.rewardClaimed)){notify('Hãy kết thúc trận đang dở và nhận thưởng trước khi farm.');return false;}
    try{
      validateFarmTarget(content,target);const next=createFarmSession(target,limit,0);
      const ok=target.kind==='dungeon'?startDungeon(target.id,target.difficultyId):startBattle(target.id,false,target.difficultyId,target.superLevel,crypto.getRandomValues(new Uint32Array(1))[0]);
      if(!ok)return false;next.sessionId=battleSerial.current;updateFarm(next);notify('');return true;
    }catch(error){notify((error as Error).message);return false;}
  }
  function toggleAutoBattle(){
    const b=runtime.current;if(farmRef.current?.enabled){stopFarming('Đã tắt tự động');return;}
    if(!b||b.arena||b.chronicle||b.outcome||lock.current||saveLock.current)return;
    updateFarm(createFarmSession({kind:'battle'},1,battleSerial.current));
  }
  useEffect(()=>{
    if(!farmRef.current?.enabled)return;
    if(path!=='/battle'){if(farmRef.current.enteredBattle)stopFarming('Đã rời màn hình chiến đấu');return;}
    farmRef.current.enteredBattle=true;
    if(busy||lock.current||saveLock.current)return;
    const timer=setTimeout(()=>{
      const state=farmRef.current,b=runtime.current;if(!state?.enabled||!b||lock.current||saveLock.current)return;
      if(b.arena||b.chronicle){stopFarming('Nội dung này không hỗ trợ tự động');return;}
      if(b.outcome){
        if(b.outcome!=='victory'){settleFarm(b,campaignRef.current,campaignRef.current);return;}
        if(!b.rewardClaimed){stopFarming('Dừng vì chưa lưu được phần thưởng · Nhận thưởng để thử lại');return;}
        if(state.completed>=state.limit){stopFarming('Đã hoàn thành số lượt đã chọn');return;}
        if(state.target.kind==='battle'){stopFarming('Trận tự động đã kết thúc');return;}
        const t=state.target;
        if(t.kind==='dungeon'&&(dungeonDailyState(campaignRef.current,content,t.id,new Date()).remaining??0)<=0){stopFarming('Đã hết lượt hầm ngục hiện có');return;}
        const ok=t.kind==='dungeon'?startDungeon(t.id,t.difficultyId,true):startBattle(t.id,true,t.difficultyId,t.superLevel,crypto.getRandomValues(new Uint32Array(1))[0]);
        if(!ok){stopFarming('Không thể bắt đầu lượt farm tiếp theo');return;}
        updateFarm({...farmRef.current,sessionId:battleSerial.current,reason:'Đang chiến đấu'});notify('');return;
      }
      try{const cmd=activeActor(b)?.team==='party'?planAutoBattleTurn(b,autoTactic.current):undefined;if(activeActor(b)?.team==='party'&&!cmd)throw Error('AI không có hành động hợp lệ.');void runBattle(cmd);}
      catch(error){stopFarming('Dừng vì lỗi AI: '+(error as Error).message);notify((error as Error).message);}
    },160);
    return ()=>clearTimeout(timer);
  },[path,busy,battle?.sessionId,battle?.activeId,battle?.round,battle?.phase,battle?.outcome,battle?.rewardClaimed,farm?.enabled,farm?.completed]);
  // Campaign receipt is the durable source of truth; battle actors never enter the save.
  async function settleCompetition(){
    const current=runtime.current,pending=campaignRef.current?.arenaProgress?.pending;
    if(!pending)return true;
    if(!current?.arena?.matchId||current.arena.matchId!==pending.id||!current.outcome||saveLock.current)return false;
    const profileId=activeProfileId.current;if(profileId===null||!store.current)return false;
    saveLock.current=true;setBusy(true);
    current.arena.completedAt??=new Date().toISOString();
    try{
      const next=settleArenaMatch(campaignRef.current,content,pending.id,current.outcome,{forfeited:Boolean(current.arena.forfeited),now:new Date(current.arena.completedAt)});
      const saved=await store.current.save(profileId,next);
      if(activeProfileId.current===profileId){campaignRef.current=next;setCampaign(next);setActiveProfile(saved);syncProfiles();current.arena.result=next.arenaProgress.lastResult;current.rewardClaimed=true;publish();}
      return true;
    }catch{notify('Chưa lưu được kết quả Đấu Trường. Hãy bấm Lưu lại kết quả trước khi tìm trận mới.');return false;}
    finally{saveLock.current=false;if(!lock.current)setBusy(false);}
  }
  async function recoverCompetition(profile:any){
    const pending=profile?.campaign?.arenaProgress?.pending;if(!pending)return profile;
    const next=settleArenaMatch(profile.campaign,content,pending.id,'defeat',{forfeited:true});
    return await store.current!.save(profile.id,next);
  }
  async function abandonCompetition(){
    const pending=campaignRef.current?.arenaProgress?.pending;if(!pending)return true;
    if(runtime.current?.arena?.matchId===pending.id){if(forfeitArenaBattle(runtime.current))publish();return settleCompetition();}
    if(saveLock.current||lock.current)return false;
    saveLock.current=true;setBusy(true);
    try{const next=settleArenaMatch(campaignRef.current,content,pending.id,'defeat',{forfeited:true});await persist(next);campaignRef.current=next;setCampaign(next);notify('Bạn đã rời bước chọn đội · Xử thua.');return true;}
    catch{notify('Chưa lưu được kết quả rời trận. Hãy thử lại.');return false;}finally{saveLock.current=false;setBusy(false);}
  }
  async function reserveCompetition(match:any){
    if(inAdventure()||lock.current||saveLock.current||activeProfileId.current===null){notify('Hãy kết thúc trận đang dở trước.');return false;}
    return transact(c=>reserveArenaMatch(c,content,match),'');
  }
  function beginCompetition(draft?:any,party?:string[]){
    if(lock.current||saveLock.current||activeProfileId.current===null)return false;
    const pending=campaignRef.current?.arenaProgress?.pending;if(!pending)return false;
    try{
      const playerParty=pending.mode==='ranked'?validateDraftFormation(draft,party,content):undefined;
      if(pending.mode==='ranked'&&(draft.seed!==pending.seed||draft.rankId!==pending.rankAtEntry||draft.preBanCursor!==draft.preBanOrder.length))throw Error('Đợt chọn đội không khớp trận.');
      const candidate:any=createCompetitiveArena(content,campaignRef.current,pending,{playerParty,opponentParty:pending.mode==='ranked'?arrangeDraftAI(content,draft):undefined});
      runtime.current=candidate;dungeonRun.current=null;candidate.rewardClaimed=false;
      try{saveArenaSession(localStorage,activeProfileId.current,candidate);}catch{}battleSerial.current++;setBattleUI({allyId:'',enemyId:'',skillId:'$attack'});publish();notify('');return true;
    }catch(error){notify((error as Error).message);return false;}
  }
  function recoverAbandonedArena(profile:any){
    if(!profile||runtime.current?.chronicle||runtime.current?.mirage)return;
    const record=takeAbandonedArena(localStorage,profile.id);
    if(!record||record.matchId||record.party.some((id:string)=>!content.characters[id]))return;
    try{const saved={...profile.campaign,party:record.party};
      const restored=createArenaBattle(content,saved,record.teamId,record.seed,{playerName:record.playerName});
      restored.round=Number.isSafeInteger(record.round)&&record.round>0?Math.min(record.round,restored.arena!.maxRounds):1;
      forfeitArenaBattle(restored);(restored.arena as any).recovered=true;runtime.current=restored;battleSerial.current++;publish();
      notify('Trận Đấu Trường trước chưa kết thúc khi bạn thoát game · Xử thua.');
    }catch{notify('Trận Đấu Trường đã rời được tính là thất bại.');}
  }
  function forfeitArena(){
    if(forfeitArenaBattle(runtime.current)){publish();void settleCompetition();music.current?.stop();notify('Bạn đã rời trận Đấu Trường · Xử thua.');}
  }
  useEffect(()=>{
    const current=runtime.current;
    if(current?.arena){
      if(path==='/battle')current.arena.enteredBattle=true;
      else if(current.arena.enteredBattle&&!current.outcome)forfeitArena();
    }
    if(campaignRef.current?.arenaProgress?.pending&&runtime.current?.arena?.matchId!==campaignRef.current.arenaProgress.pending.id&&path!=='/arena/match')void abandonCompetition();
  },[path,battle?.sessionId,campaign?.arenaProgress?.pending?.id]);
  useEffect(()=>{
    const leave=()=>forfeitArena();window.addEventListener('pagehide',leave);
    return ()=>window.removeEventListener('pagehide',leave);
  },[]);
  useEffect(() => {
    let alive = true;
    if (!initializing.current) {
      initializing.current = (async () => {
        const repository = createProfileStore({
          content,
          storage: localStorage,
          nativeInvoke: desktopInvoke(),
        });
        store.current = repository;
        await repository.initialize();
        return repository;
      })();
    }
    initializing.current
      .then(async (repository) => {
        if (!alive) return;
        const promotion = await repository.readPromotion().catch(() => null);
        if (!alive) return;
        if (promotion && promotionalBanner(content, promotion)) setLiveContent({...content, promotion});
        setDesktop(repository.native);
        setSaveDirectory(repository.directory);
        syncProfiles();
        let chosen: any = null;
        try {
          if (sessionStorage.getItem("northern-prisma.entered") === "1") {
            const previous = Number(
              sessionStorage.getItem("northern-prisma.active-profile"),
            );
            chosen =
              repository.entries.find(
                (p: any) => p.id === previous && !p.error,
              ) ?? repository.entries.find((p: any) => !p.error);
          }
        } catch {}
        if(chosen){
          const loadedProfile = await repository.load(chosen.id);
          chosen = loadedProfile.error ? null : loadedProfile;
          syncProfiles();
        }
        if(chosen?.campaign?.arenaProgress?.pending)chosen=await recoverCompetition(chosen);
        let loaded = chosen?.campaign ?? createGameSave(content);
        if(chosen && needsDailyVisit(loaded)){
          try {
            chosen = await repository.save(chosen.id, visitDailyCommissions(loaded));
            if (alive) announceDailyCoreReward(loaded, chosen.campaign);
            loaded = chosen.campaign;
            syncProfiles();
          }
          catch(error){dailyAttempt.current=chosen.id+":"+dungeonDay();notify("Chưa ghi nhận được đăng nhập ngày: "+(error as Error).message);}
        }
        if(!alive)return;
        campaignRef.current = loaded;
        setCampaign(loaded);
        restoreChronicleRuntime(loaded);
        activeProfileId.current = chosen?.id ?? null;
        setActiveProfile(chosen);
        recoverAbandonedArena(chosen);
        setEntered(Boolean(chosen));
        setReady(true);
      })
      .catch((error) => {
        if (!alive) return;
        setProfileError(String(error.message ?? error));
        const fresh = createGameSave(content);
        campaignRef.current = fresh;
        setCampaign(fresh);
        setReady(true);
      });
    try {
      if (localStorage.getItem("northern-prisma.combat.speed") === "fast") {
        speedRef.current = "fast";
        setSpeed("fast");
      }
    } catch {}
    const preferences = readSettings();
    autoTactic.current = preferences.autoTactic as keyof typeof AUTO_TACTICS;
    const player = createGameMusic({
      content,
      enabled: preferences.musicEnabled,
      volume: preferences.musicVolume,
      onChange: (...args: any[]) => setAudio(args[0]),
    });
    music.current = player;
    return () => {
      alive = false;
      player.stop();
      music.current = null;
    };
  }, [content]);
  useEffect(() => {
    music.current?.setHomeMusic(selectedHomeScene(campaign).music);
  }, [campaign?.homeScene, campaign?.claimedFirstClearRewards]);
  // A successful draw replaces the campaign while the awakening still uses /recruitment.
  useEffect(() => {
    const route = path === "/chronicles/blair" && book === "bellhaven" ? "/chronicles/blair/bellhaven" : path;
    music.current?.setRoute(entered ? route : "/");
    const sync = () => music.current?.setVisible(!document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [path, entered, book]);
  async function transact(
    operation: (current: any) => any,
    message = "Đã lưu thay đổi.",
  ) {
    if (lock.current || saveLock.current || activeProfileId.current === null)
      return false;
    saveLock.current = true;
    setBusy(true);
    try {
      if(campaignRef.current?.arenaProgress?.pending)throw Error('Hãy hoàn tất trận Đấu Trường trước khi thay đổi hồ sơ.');
      const next = await operation(campaignRef.current);
      assertFortressLoadoutUnchanged(campaignRef.current,next,content);
      await persist(next);
      campaignRef.current = next;
      setCampaign(next);
      notify(message);
      return true;
    } catch (error) {
      notify((error as Error).message);
      return false;
    } finally {
      saveLock.current = false;
      if (!lock.current) setBusy(false);
    }
  }
  useEffect(()=>{
    if(!ready||!entered||busy||saveLock.current||lock.current||!campaign||campaign.arenaProgress?.pending)return;
    const merged=mergeBestiary(campaign.bestiary,discoveries.current,content),key=JSON.stringify(merged);
    if(key===JSON.stringify(campaign.bestiary??[])||discoveryAttempt.current===key)return;
    discoveryAttempt.current=key;
    void transact(current=>({...current,bestiary:mergeBestiary(current.bestiary,discoveries.current,content)}),'');
  },[battle,campaign,busy,ready,entered]);
  async function refreshCommissions(){
    if(!campaignRef.current||!needsDailyVisit(campaignRef.current))return true;
    return transact(current=>visitDailyCommissions(current),"");
  }
  useEffect(()=>{
    if(!ready||!entered||busy||campaignRef.current?.arenaProgress?.pending||activeProfileId.current===null||!campaignRef.current||!needsDailyVisit(campaignRef.current,new Date(dailyNow)))return;
    const key=activeProfileId.current+":"+dungeonDay(new Date(dailyNow));if(dailyAttempt.current===key)return;dailyAttempt.current=key;void refreshCommissions();
  },[ready,entered,busy,activeProfile?.id,dailyNow,campaign?.arenaProgress?.pending?.id]);

  function restoreChronicleRuntime(current:any){
    const snapshot=activeChronicleSnapshot(current);
    const resumeMirage=!snapshot && current.mirage?.run?.snapshot && mirageUnlocked(current);
    if(snapshot||resumeMirage){runtime.current=resumeMirage?createMirageBattle(content,current):restoreChronicleBattle(content,snapshot);dungeonRun.current=null;battleSerial.current++;publish();music.current?.start(content.encounters[runtime.current.encounterId].bgm??'normal');}
  }
  async function fortressCommand(kind:string,payload:any={}){
    if(inAdventure()){notify('Hãy tiếp tục hoặc rút khỏi trận đang diễn ra.');return false;}
    const operations:any={enter:(c:any)=>enterFortress(c,content),move:(c:any)=>moveFortress(c,content,payload),exit:(c:any)=>leaveFortress(c,content,payload),begin:(c:any)=>beginFortressEvent(c,content,payload),service:(c:any)=>performFortressService(c,content,payload),act:(c:any)=>actFortressEvent(c,content,payload)};
    if(!operations[kind])return false;
    return transact(operations[kind],'');
  }
  async function visitChronicle(locationId:string,observe=false){
    if(inAdventure()){notify('Hãy tiếp tục hoặc rút khỏi trận đang diễn ra.');return false;}
    return transact(c=>beginChronicleEvent(c,content,locationId,{observe}),'');
  }
  async function actChronicleScene(locationId:string,instanceId:string,stepId:string,actionId:string){
    return transact(c=>actChronicle(c,content,{locationId,instanceId,stepId,actionId}),'');
  }
  async function startChronicleFight(locationId:string,instanceId:string){
    if(lock.current||saveLock.current||activeProfileId.current===null)return false;
    if(inAdventure()&&runtime.current?.chronicle?.instanceId!==instanceId){notify('Đang có trận chiến khác.');return false;}
    saveLock.current=true;setBusy(true);
    try{
      const nextBattle=createChronicleBattle(content,campaignRef.current,locationId,instanceId),next=checkpointChronicleBattle(campaignRef.current,content,nextBattle);
      await persist(next);campaignRef.current=next;setCampaign(next);runtime.current=nextBattle;dungeonRun.current=null;battleSerial.current++;setBattleUI({allyId:'',enemyId:'',skillId:'$attack'});publish();music.current?.start(content.encounters[nextBattle.encounterId].bgm??'normal');return true;
    }catch(error){notify((error as Error).message);return false;}finally{saveLock.current=false;setBusy(false);}
  }
  async function retreatChronicleFight(){
    if(lock.current||saveLock.current||!runtime.current?.chronicle)return false;
    saveLock.current=true;setBusy(true);
    try{const b=restoreChronicleBattle(content,snapshotChronicleBattle(runtime.current));b.outcome='defeat';const next=checkpointChronicleBattle(campaignRef.current,content,b);await persist(next);campaignRef.current=next;setCampaign(next);clearRuntime();return true;}
    catch(error){notify((error as Error).message);return false;}finally{saveLock.current=false;setBusy(false);}
  }
  async function enterMirageRoom(lane:number){
    const current=campaignRef.current;
    if(!mirageUnlocked(current))return false;
    if(current.mirage.run?.snapshot){
      if(runtime.current?.mirage&&!runtime.current.outcome)return true;
      if(inAdventure()||current.chronicles?.activeSession)return false;
      restoreChronicleRuntime(current);
      return true;
    }
    if(inAdventure() || campaignRef.current?.chronicles?.activeSession){
      notify('Hãy kết thúc trận hoặc phiên pháo đài đang diễn ra trước.');
      return false;
    }
    let fight:any=null;
    const saved=await transact(current=>{
      const next=selectMirageRoom(current,lane);
      if(next.mirage.run.phase!=='battle')return next;
      fight=createMirageBattle(content,next);
      return checkpointMirage(next,fight);
    },'');
    if(!saved || !fight)return false;
    farmRef.current=null;
    setFarm(null);
    dungeonRun.current=null;
    runtime.current=fight;
    battleSerial.current++;
    setBattleUI({allyId:'',enemyId:'',skillId:'$attack'});
    publish();
    music.current?.start(content.encounters[fight.encounterId].bgm??'normal');
    return true;
  }
  async function performCombatStep(operation:(b:any)=>void){
    if(!runtime.current.chronicle && !runtime.current.mirage){operation(runtime.current);return;}
    const trial=restoreChronicleBattle(content,snapshotChronicleBattle(runtime.current));operation(trial);
    const next=trial.mirage ? checkpointMirage(campaignRef.current,trial)
      : checkpointChronicleBattle(campaignRef.current,content,trial);
    await persist(next);
    campaignRef.current=next;
    setCampaign(next);
    runtime.current=trial;
  }
  async function claimChronicleFight(){
    if(!runtime.current?.chronicle||runtime.current.outcome!=='victory'||runtime.current.rewardClaimed||saveLock.current)return;
    saveLock.current=true;setBusy(true);
    try{const next=finishChronicleBattle(campaignRef.current,content,runtime.current);await persist(next);campaignRef.current=next;setCampaign(next);runtime.current.rewardClaimed=true;runtime.current.victoryReward={};publish();notify('Trận chiến đã được lưu. Tiếp tục câu chuyện tại địa điểm.');}
    catch(error){notify('Chưa lưu được tiến trình: '+(error as Error).message);publish();}finally{saveLock.current=false;if(!lock.current)setBusy(false);}
  }

  async function claimReward() {
    if(runtime.current?.training || runtime.current?.mirage)return;
    if(runtime.current?.arena){await settleCompetition();return;}
    if(runtime.current?.chronicle){await claimChronicleFight();return;}
    if (
      !runtime.current ||
      runtime.current.outcome !== "victory" ||
      runtime.current.rewardClaimed
    )
      return;
    if (runtime.current.continuesOnVictory || saveLock.current) return;
    saveLock.current = true;
    setBusy(true);
    try {
      const run = dungeonRun.current;
      const currentBattle = runtime.current;
      const beforeRewards=campaignRef.current;
      // Compute rewards on a shallow transaction copy; live claimed flags move only after disk commit.
      const now = new Date();
      if (!currentBattle.dungeon) {
        prepareVictoryReward(currentBattle,content,currentBattle.rewardRandom??Math.random,campaignRef.current);
        prepareCrimsonFarmRoll(beforeRewards,currentBattle,content.encounters[currentBattle.encounterId],now);
      }
      const claimBattle = { ...currentBattle };
      const claimRun = run ? { ...run, battle: claimBattle } : null;
      const next = currentBattle.dungeon
        ? claimDungeonReward(campaignRef.current, claimRun, content)
        : claimBattleReward(campaignRef.current, claimBattle, content, undefined, now);
      await persist(next);
      currentBattle.victoryReward=claimBattle.victoryReward;
      currentBattle.rewardClaimed = claimBattle.rewardClaimed;
      currentBattle.firstClearRewards = claimBattle.firstClearRewards;
      currentBattle.xpAwards=claimBattle.xpAwards;
      settleFarm(currentBattle,beforeRewards,next);
      if (run) run.claimed = run.kind==='story' ? claimBattle.rewardClaimed : claimRun.claimed;
      campaignRef.current = next;
      setCampaign(next);
      publish();
      notify(
        `Chiến thắng! +${runtime.current.dungeon ? dungeonRewardText(run.reward) : victoryRewardText(runtime.current.victoryReward)}. Thưởng và tiến trình đã được lưu.`,
      );
    } catch (error) {
      notify(
        `Chưa lưu được thưởng: ${(error as Error).message}. Bấm Nhận thưởng để thử lại.`,
      );
      publish();
    } finally {
      saveLock.current = false;
      if (!lock.current) setBusy(false);
    }
  }
  async function runBattle(command?: any) {
    if (
      lock.current ||
      saveLock.current ||
      !runtime.current ||
      (runtime.current.outcome &&
        !(
          dungeonRun.current &&
          runtime.current.outcome === "victory" &&
          !isFinalRun(dungeonRun.current)
        ))
    )
      return;
    lock.current = true;
    setBusy(true);
    const running=runtime.current;
    const automated=Boolean(farmRef.current?.enabled);
    const canContinue=()=>runtime.current===running&&!running.outcome;
    const activity=(source:any,phase:string,skillName='')=>{
      if(!running.arena)return;
      const previous=running.arena.activity[source.team]??{};
      running.arena.activity[source.team]={...previous,phase,sourceId:source.id,sourceName:source.name,skillName};publish();
    };
    const announce=async(source:any,cmd:any)=>{
      const name=arenaSkillName(running.content,source,cmd);
      activity(source,'casting',name);running.log.push(source.name+' đang dùng '+name+'…');publish();
      await sleep(ARENA_PACING.announce);return name;
    };
    const resolved=(source:any,name:string)=>{
      running.arena.activity[source.team]={phase:'resolved',sourceId:source.id,sourceName:source.name,skillName:name,summary:arenaActionSummary(source,name,running.events)};
    };
    const delay = (speed=speedRef.current) => document.hidden?80:
      combatFeedbackDuration(runtime.current?.events??[],content,speed,window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    function captureActionTurn(){
      const current=runtime.current;
      const order=turnOrderEntries(current).map(({actor,ownerId,key,delegated}:any)=>({
        id:actor.id,name:actor.name,characterName:actor.characterName,team:actor.team,turnKey:key,delegated,
        turnOwner:current.actors.find((member:any)=>member.id===ownerId)?.name,
      }));
      const entry=order[0];
      return entry?{
        round:current.round,phase:current.phase,speed:speedRef.current,
        ownerId:entry.turnKey,ownerName:entry.turnOwner??entry.name,actorId:entry.id,actorName:entry.name,order,
      }:null;
    }
    async function showAction(turn: ReturnType<typeof captureActionTurn>){
      publish(turn);
      await sleep(delay(turn?.speed));
      if(turn)setBattle((view:any)=>view?.actionTurn===turn?{...view,actionTurn:null}:view);
    }
    try {
      if (command) {
        const source=activeActor(running),name=running.arena?await announce(source,command):'';
        if(!canContinue())return;
        const turn=captureActionTurn();
        await performCombatStep(b=>executeAction(b,command));
        if(running.arena)resolved(source,name);
        await showAction(turn);
      }
      while (true) {
        if(automated&&!farmRef.current?.enabled&&!runtime.current.outcome)return;
        while (
          !runtime.current.outcome &&
          activeActor(runtime.current)?.team === "enemy"
        ) {
          if(automated&&!farmRef.current?.enabled)return;
          const source=activeActor(runtime.current);let planned:any=null,name='';
          if(running.arena){
            activity(source,'thinking');await sleep(ARENA_PACING.think);
            if(!canContinue())return;
            planned=planArenaEnemyTurn(running);if(!planned)return;
            name=await announce(source,planned);if(!canContinue())return;
          }
          const opening=!running.arena&&!automated&&!document.hidden&&runtime.current.actionCount===0;
          const turn=captureActionTurn();
          await performCombatStep(b=>executeEnemyTurn(b,planned));
          if(opening){
            const current=runtime.current;
            const cue=enemyTurnAction(current.events,content,current.actors,source.id);
            if(cue&&!document.hidden){
              // Keep the pre-hit board visible while announcing the actual, already-resolved choice.
              setEnemyOpening({...cue,sessionId:battleSerial.current});
              await sleep(speedRef.current==='fast'?550:1000);
              setEnemyOpening(null);
            }
          }
          if(running.arena)resolved(source,name);
          await showAction(turn);
        }
        if(runtime.current.chronicle&&runtime.current.outcome==='victory'&&runtime.current.continuesOnVictory){
          const trial=advanceChronicleWave(content,campaignRef.current,restoreChronicleBattle(content,snapshotChronicleBattle(runtime.current))),next=checkpointChronicleBattle(campaignRef.current,content,trial);
          await persist(next);campaignRef.current=next;setCampaign(next);runtime.current=trial;battleSerial.current++;publish();await sleep(delay());continue;
        }
        if (
          dungeonRun.current &&
          runtime.current.outcome === "victory" &&
          !isFinalRun(dungeonRun.current)
        ) {
          runtime.current = advanceRun(content, dungeonRun.current);
          music.current?.start(
            content.encounters[runtime.current.encounterId].bgm ?? "normal",
            { preserveOverride: true },
          );
          battleSerial.current += 1;
          if(farmRef.current?.sessionId===battleSerial.current-1)updateFarm({...farmRef.current,sessionId:battleSerial.current});
          setBattleUI({ allyId: "", enemyId: "", skillId: "$attack" });
          publish();
          await sleep(delay());
          continue;
        }
        break;
      }
      if(runtime.current.training&&runtime.current.outcome)stopFarming('Buổi tập kết thúc.');
      if (runtime.current.outcome === "victory") {
        if (music.current?.state().group !== "victory") music.current?.start("victory");
        await claimReward();
      } else if (runtime.current.outcome) music.current?.stop();
      if(runtime.current.arena&&runtime.current.outcome)await settleCompetition();
    } catch (error) {
      if(farmRef.current?.enabled)stopFarming('Dừng vì lỗi chiến đấu: '+(error as Error).message);
      notify((error as Error).message);
    } finally {
      setEnemyOpening(null);
      lock.current = false;
      setBusy(saveLock.current);
    }
  }
  function startArena(teamId:string,seed=1){
    if(campaignRef.current?.arenaProgress?.pending){notify('Hãy hoàn tất trận Đấu Trường trước.');return false;}
    if(lock.current||saveLock.current||activeProfileId.current===null)return false;
    if(campaignRef.current?.chronicles?.activeSession){notify('Hãy rời phiên pháo đài trước khi vào Đấu Trường.');return false;}
    if(runtime.current&&(!runtime.current.outcome||runtime.current.outcome==='victory'&&!runtime.current.rewardClaimed)){notify('Hãy kết thúc trận và nhận thưởng trước khi vào Đấu Trường.');return false;}
    try{
      const candidate=createArenaBattle(content,campaignRef.current,teamId,seed,{playerName:activeProfile?.username??'Người lữ hành'});
      saveArenaSession(localStorage,activeProfileId.current,candidate);
      runtime.current=candidate;
      runtime.current.rewardClaimed=true;dungeonRun.current=null;
      battleSerial.current++;setBattleUI({allyId:'',enemyId:'',skillId:'$attack'});publish();notify('');return true;
    }catch(error){notify((error as Error).message);return false;}
  }
  const pendingTrial=useRef<any>(undefined);
  function startBattle(id: string, confirmed = false,difficultyId?:string,superLevel?:number,farmSeed?:number,trial?:any) {
    if(campaignRef.current?.arenaProgress?.pending){notify('Hãy hoàn tất trận Đấu Trường trước.');return false;}
    if(campaignRef.current?.chronicles?.activeSession){notify('Hãy rời phiên pháo đài qua cổng trước khi bắt đầu nội dung khác.');return false;}
    if(content.encounters[id]?.category==='chronicle'){notify('Hãy bắt đầu từ địa điểm trong Biên Niên Ký.');return false;}
    if((runtime.current?.chronicle || runtime.current?.mirage) && !runtime.current.outcome){notify('Hãy tiếp tục hoặc rút khỏi trận đang diễn ra.');return false;}
    if (lock.current || saveLock.current || activeProfileId.current === null)
      return false;
    if (!isQuestUnlocked(content.encounters[id], campaignRef.current)) {
      notify("Nhiệm vụ chưa mở khóa. Điều kiện mở khóa sẽ được bổ sung sau.");
      return false;
    }
    if (
      runtime.current?.outcome === "victory" &&
      !runtime.current.rewardClaimed &&
      !(dungeonRun.current && !isFinalRun(dungeonRun.current))
    ) {
      notify("Hãy nhận thưởng trận trước để tiếp tục.");
      return false;
    }
    if (
      runtime.current &&
      (!runtime.current.outcome ||
        (dungeonRun.current &&
          runtime.current.outcome === "victory" &&
          !isFinalRun(dungeonRun.current))) &&
      !confirmed
    ) {
      setPendingDungeon(null);
      pendingTrial.current=trial;
      pendingQuestDifficulty.current=difficultyId;pendingSuperLevel.current=superLevel;
      setPendingBattleId(id);
      return false;
    }
    try {
      const random = seededRandom(farmSeed ?? crypto.getRandomValues(new Uint32Array(1))[0]);
      const storyRun=content.encounters[id].waves ? createStoryRun(content,campaignRef.current,id,random,{questDifficulty:difficultyId}) : null;
      runtime.current = storyRun?.battle ?? createBattle(content,campaignRef.current,id,random,{questDifficulty:difficultyId,trial,...(content.encounters[id].superLevels&&superLevel!==undefined?{enemyLevel:superLevel}:{})});
      if(runtime.current.trial)stopFarming("Biên Niên Ký không dùng farm lặp lại.");
      dungeonRun.current = storyRun;
      battleSerial.current += 1;
      setBattleUI({ allyId: "", enemyId: "", skillId: "$attack" });
      publish();
      music.current?.start(content.encounters[id].bgm ?? "normal");
      notify("Trận đấu bắt đầu.");
      return true;
    } catch (error) {
      notify((error as Error).message);
      return false;
    }
  }
  function startDungeon(id: string, difficultyId: string, confirmed = false) {
    if(campaignRef.current?.arenaProgress?.pending){notify('Hãy hoàn tất trận Đấu Trường trước.');return false;}
    if(campaignRef.current?.chronicles?.activeSession){notify('Hãy rời phiên pháo đài qua cổng trước khi bắt đầu nội dung khác.');return false;}
    if((runtime.current?.chronicle || runtime.current?.mirage) && !runtime.current.outcome){notify('Hãy tiếp tục hoặc rút khỏi trận đang diễn ra.');return false;}
    if (lock.current || saveLock.current || activeProfileId.current === null)
      return false;
    if (
      runtime.current?.outcome === "victory" &&
      !runtime.current.rewardClaimed &&
      !(dungeonRun.current && !isFinalRun(dungeonRun.current))
    ) {
      notify("Hãy nhận thưởng trận trước để tiếp tục.");
      return false;
    }
    if (
      runtime.current &&
      (!runtime.current.outcome ||
        (dungeonRun.current &&
          runtime.current.outcome === "victory" &&
          !isFinalRun(dungeonRun.current))) &&
      !confirmed
    ) {
      setPendingBattleId(null);
      setPendingDungeon({ typeId: id, difficultyId });
      return false;
    }
    try {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0];
      const next = createDungeonRun(
        content,
        campaignRef.current,
        id,
        difficultyId,
        {
          random: seededRandom(seed),
          preview: content.dungeons[id]?.revealRooms
            ? scoutingCache().read(activeProfileId.current, id, difficultyId)
            : null,
        },
      );
      dungeonRun.current = next;
      runtime.current = next.battle;
      battleSerial.current += 1;
      setBattleUI({ allyId: "", enemyId: "", skillId: "$attack" });
      publish();
      music.current?.start(content.encounters[next.waveIds[0]].bgm ?? "normal");
      notify("Bắt đầu thám hiểm. Thưởng được nhận khi vượt hết chuỗi.");
      return true;
    } catch (error) {
      notify((error as Error).message);
      return false;
    }
  }
  async function abandonBattle(){
    if(lock.current||saveLock.current||!runtime.current)return false;
    stopFarming();
    if(runtime.current.arena){
      forfeitArenaBattle(runtime.current);publish();
      if(!await settleCompetition())return false;
    }else if(runtime.current.chronicle)return retreatChronicleFight();
    else if(runtime.current.mirage && !runtime.current.outcome){
      if(!await transact(leaveMirage,'Đã rời Hầm Ngục Ảo Ảnh.'))return false;
    }
    clearRuntime();return true;
  }
  function clearRuntime() {
    forfeitArena();
    farmRef.current=null;setFarm(null);setSweepResult(null);
    runtime.current = null;
    dungeonRun.current = null;
    setPendingBattleId(null);
    setPendingDungeon(null);
    setBattleUI({ allyId: "", enemyId: "", skillId: "$attack" });
    battleSerial.current += 1;
    lastTurn.current = "";
    publish();
    music.current?.stop();
  }
  async function profileAction(operation: () => Promise<boolean>) {
    if (lock.current || saveLock.current) return false;
    saveLock.current = true;
    setBusy(true);
    try {
      return await operation();
    } catch (error) {
      notify(String((error as Error).message ?? error));
      return false;
    } finally {
      syncProfiles();
      saveLock.current = false;
      setBusy(false);
    }
  }
  function activate(profile: any) {
    clearRuntime();
    setDailyCoreReward(null);
    discoveries.current=[];discoveryAttempt.current="";
    activeProfileId.current = profile.id;
    campaignRef.current = profile.campaign;
    setCampaign(profile.campaign);
    restoreChronicleRuntime(profile.campaign);
    recoverAbandonedArena(profile);
    setActiveProfile(profile);
    setEntered(true);
    setProfileError("");
    notify("");
    try {
      sessionStorage.setItem(
        "northern-prisma.active-profile",
        String(profile.id),
      );
      sessionStorage.setItem("northern-prisma.entered", "1");
    } catch {}
  }
  function canLeave() {
    if (lock.current || saveLock.current) return false;
    if(campaignRef.current?.arenaProgress?.pending){void abandonCompetition();notify('Đang lưu kết quả rời trận. Vui lòng đổi hồ sơ sau khi lưu xong.');return false;}
    if (
      runtime.current?.outcome === "victory" &&
      !runtime.current.rewardClaimed &&
      !(dungeonRun.current && !isFinalRun(dungeonRun.current))
    ) {
      notify("Hãy nhận thưởng trước khi đổi hồ sơ.");
      return false;
    }
    return true;
  }
  const inAdventure=()=>Boolean(campaignRef.current?.arenaProgress?.pending)||Boolean(runtime.current&&(!runtime.current.outcome||runtime.current.outcome==="victory"&&(!runtime.current.rewardClaimed||dungeonRun.current&&!isFinalRun(dungeonRun.current))));
  function startTraining(config:any){
    if(lock.current||saveLock.current||activeProfileId.current===null)return false;
    const current=runtime.current;
    if(current&&!current.training&&(!current.outcome||current.outcome==='victory'&&!current.rewardClaimed)){notify('Hãy kết thúc trận trước và nhận thưởng.');return false;}
    try{
      const candidate=createTrainingBattle(content,campaignRef.current,config,crypto.getRandomValues(new Uint32Array(1))[0]);
      farmRef.current=null;setFarm(null);dungeonRun.current=null;runtime.current=candidate;battleSerial.current++;
      setBattleUI({allyId:'',enemyId:'',skillId:'$attack'});publish();music.current?.start('normal');notify('');return true;
    }catch(error){notify((error as Error).message);return false;}
  }
  function finishTraining(){if(lock.current||saveLock.current||!runtime.current?.training)return;stopFarming();runtime.current.outcome='training_complete';runtime.current.rewardClaimed=true;publish();}
  function resetTraining(){return runtime.current?.training?startTraining(runtime.current.training.config):false;}
  const value: GameContextValue = {
    abandonBattle,enterMirageRoom,startTraining,finishTraining,resetTraining,
    tournamentAudio:group=>{music.current?.setTournament(group);},
    farm,startFarming,stopFarming:()=>stopFarming(),toggleAutoBattle,
    sweepResult,dismissSweepResult:()=>setSweepResult(null),
    fortressCommand,visitChronicle,actChronicleScene,startChronicleFight,retreatChronicleFight,
    progressionLocked:inAdventure()||Boolean(campaign?.chronicles?.activeSession),
    updateMoonlightRevelation:(id,enabled)=>transact(c=>changeRevelation(c,content,id,enabled,{battleActive:inAdventure()}),"Đã lưu Nguyệt Quang Hé Lộ."),
    upgradeCharacterSkill:(id,line,expectedRank)=>transact(c=>upgradeSkill(c,content,id,line,{battleActive:inAdventure()||Boolean(campaignRef.current.chronicles?.activeSession),expectedRank}),"Đã nâng cấp kỹ năng và lưu tiến trình."),
    updateAllocations:(id,allocations)=>transact(c=>allocatePoints(c,content,id,allocations,{battleActive:inAdventure()||Boolean(campaignRef.current.chronicles?.activeSession)}),"Đã lưu điểm phân bổ."),
    breakCharacterLimit:id=>transact(c=>limitBreak(c,content,id,{battleActive:inAdventure()||Boolean(campaignRef.current.chronicles?.activeSession)}),"Đã Đột Phá giới hạn."),
    activateCharacterEnhancement:id=>transact(c=>activateEnhancement(c,content,id,{battleActive:inAdventure()}),'Đã kích hoạt Sức Mạnh Tăng Cường.'),
    reforgeCharacterEnhancement:(id,lockedSlots)=>transact(c=>reforgeEnhancement(c,content,id,lockedSlots,{battleActive:inAdventure()}),'Đã lưu kết quả tái rèn đang chờ.'),
    chooseCharacterEnhancement:(id,accept)=>transact(c=>chooseEnhancement(c,id,accept,{battleActive:inAdventure()}),accept?'Đã áp dụng chỉ số mới.':'Đã giữ chỉ số hiện tại.'),
    sweepDungeon:async(id,difficultyId)=>{
      let receipt:any=null;
      if(sweepRewardAttempt.current?.campaign!==campaignRef.current)sweepRewardAttempt.current={campaign:campaignRef.current};
      const ok=await transact(c=>sweepDungeonAction(c,content,id,difficultyId,()=>{},new Date(),{battleActive:inAdventure()||Boolean(campaignRef.current.chronicles?.activeSession),rewardAttempt:sweepRewardAttempt.current,onResult:(result:any)=>{receipt=result;}}),"Đã Quét hầm ngục. Phần thưởng và EXP đã được lưu.");
      if(ok&&receipt){sweepRewardAttempt.current=null;setSweepResult({...receipt,sessionId:'sweep-'+Date.now()});}
      return ok;
    },
    dailyNow,refreshCommissions,
    claimCommissions: keys=>transact(current=>claimDailyCommissions(current,keys),"Đã nhận thưởng Ủy Thác Hằng Ngày."),
    startArena,reserveCompetition,beginCompetition,settleCompetition,abandonCompetition,
    content:path==='/battle'&&(runtime.current?.arena||runtime.current?.training)?runtime.current.content:liveContent,
    profiles,
    saveDirectory,
    activeProfile,
    profileError,
    desktop,
    checkDeveloperAccess,
    startSummonAudio: () => music.current?.setRoute("/recruitment/awakening"),
    async savePromotion(config) {
      const id = activeProfileId.current, saveId = campaignRef.current?.save_id;
      if (!store.current || id === null || !saveId || !await checkDeveloperAccess(id,saveId)
          || activeProfileId.current !== id || campaignRef.current?.save_id !== saveId)
        throw new Error("Save chưa được đăng ký Developer.");
      if (!promotionalBanner(content,config)) throw new Error("Hãy chọn ba nhân vật khác nhau.");
      await store.current.writePromotion(id, saveId, config);
      setLiveContent({...content, promotion:config});
      notify("Đã lưu cấu hình Chiêu Mộ Đặc Biệt.");
    },
    buyDeveloperCoreOffer(offerId, id, saveId) {
      return transact(async current => {
        if (activeProfileId.current !== id || current.save_id !== saveId ||
            !await store.current?.developerAccess(id, saveId)) {
          throw new Error("Hồ sơ này chưa được cấp quyền mua thử.");
        }
        return settleDeveloperCoreOrder(current, content, offerId);
      }, "Đã nhận gói mua thử miễn phí.");
    },
    async refreshProfiles() {
      await profileAction(async () => {
        if (!store.current) throw new Error("Kho lưu dữ liệu chưa sẵn sàng.");
        await store.current.initialize();
        setSaveDirectory(store.current.directory);
        syncProfiles();
        setProfileError("");
        return true;
      });
    },
    enterProfile: (id) =>
      profileAction(async () => {
        if (!store.current) throw new Error("Kho lưu dữ liệu chưa sẵn sàng.");
        const selected = await store.current.load(id);
        if (selected.error) throw new Error(selected.error);
        // Upgrade old save schemas durably before entering; retain the prior file as backup.
        const recovered=await recoverCompetition(selected);
        const saved = await store.current.save(id, needsDailyVisit(recovered.campaign)?visitDailyCommissions(recovered.campaign):recovered.campaign);
        activate(saved);
        announceDailyCoreReward(recovered.campaign, saved.campaign);
        return true;
      }),
    createProfile: (username) =>
      profileAction(async () => {
        if (!store.current || profileError)
          throw new Error(profileError || "Kho lưu dữ liệu chưa sẵn sàng.");
        const created = await store.current.create(username);
        const visited=await store.current.save(created.id,visitDailyCommissions(created.campaign));
        activate(visited);
        return true;
      }),
    renameProfile: (username) =>
      profileAction(async () => {
        if (!store.current || activeProfileId.current === null)
          throw new Error("Chưa chọn hồ sơ.");
        const renamed = await store.current.rename(
          activeProfileId.current,
          username,
        );
        setActiveProfile(renamed);
        notify("Đã đổi tên người chơi.");
        return true;
      }),
    restoreProfile: (id) =>
      profileAction(async () => {
        if (!store.current) throw new Error("Kho lưu dữ liệu chưa sẵn sàng.");
        await store.current.restore(id);
        notify("Đã khôi phục bản sao lưu. Chọn Tiếp tục để chơi.");
        return true;
      }),
    leaveProfile() {
      if (!canLeave()) return false;
      clearRuntime();
      setEntered(false);
      setDailyCoreReward(null);
      setActiveProfile(null);
      activeProfileId.current = null;
      try {
        sessionStorage.removeItem("northern-prisma.entered");
      } catch {}
      notify("");
      return true;
    },
    async openSaveDirectory() {
      try {
        if (!store.current) throw new Error("Kho lưu dữ liệu chưa sẵn sàng.");
        await store.current.openDirectory();
      } catch (error) {
        notify(String((error as Error).message ?? error));
      }
    },
    campaign,
    battle,
    events,
    enemyOpening,
    ready,
    entered,
    busy,
    pendingBattleId,
    pendingDungeon,
    cancelNewBattle: () => {
      setPendingBattleId(null);
      setPendingDungeon(null);
    },
    confirmNewBattle: () => {
      if (!pendingBattleId && !pendingDungeon) return false;
      const ok = pendingDungeon
        ? startDungeon(pendingDungeon.typeId, pendingDungeon.difficultyId, true)
        : startBattle(pendingBattleId!, true,pendingQuestDifficulty.current,pendingSuperLevel.current,undefined,pendingTrial.current);
      if (ok) {
        setPendingBattleId(null);
        setPendingDungeon(null);
      }
      return ok;
    },
    notice,
    dailyCoreReward,
    audio,
    battleUI,
    updateBattleUI: (changes) =>
      setBattleUI((previous) => ({ ...previous, ...changes })),
    animationSpeed,
    setAnimationSpeed: (speed) => {
      speedRef.current = speed;
      setSpeed(speed);
      try {
        localStorage.setItem("northern-prisma.combat.speed", speed);
      } catch {}
    },
    transact,
    startBattle:(id,difficultyId,superLevel,trial)=>startBattle(id,false,difficultyId,superLevel,undefined,trial),
    startDungeon,
    prepareDungeonPreview: (id, difficultyId, now = new Date()) =>
      scoutingCache().prepare(activeProfileId.current, id, difficultyId, now),
    runBattle,
    claimReward,
    notify,
    toggleAudio: () => music.current?.toggle(),
    setVolume: (value) => music.current?.setVolume(value),
    setAutoTactic: (value) => { autoTactic.current = value; },
    setAudioEnabled: (value) => music.current?.setEnabled(value),
  };
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
