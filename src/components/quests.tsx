"use client";
import {partyQuestExclusiveTemplates} from "../core/exclusive-rewards.js";
import {FarmLaunch} from './farm';
import {questDifficulty,questExperience} from "../core/quest-difficulty.js";
import {levelScaledEnemyStats} from "../core/enemy-scaling.js";
import Link from "next/link";
import {WideTabs} from "./wide-tabs";
import {XpCapWarning} from "./dungeon-rewards";
import {firstClearRewardLabel,summarizeGearRecipeRewards} from "../core/first-clear-labels.js";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useGame } from "../runtime/game-context";
import { ELEMENT_NAMES, DAMAGE_TYPE_NAMES } from "../core/content.js";
import { EmptyState, ElementBadge, Icon, PageHeader, Modal } from "./ui";
import { useSettings } from "../runtime/settings-context";
import { useRouteFilters } from "./characters";
import { STAT_LABELS } from "../core/catalog.js";
import {victoryRewardPreview} from '../core/quest-rewards.js';
import { encounterTier, victoryCoinReward } from "../core/economy.js";
import { QuestLayout, QuestIllustration } from "./quest-layout";
import { PartyLink } from "./party-link";
import { requiredEncounterPartyIds } from "../core/party.js";
import { questCatalog, questCategory, SINISTER_UNLOCK_FLAG, bountyUnlocked, eastSuperUnlocked } from "../core/quest-catalog.js";
export function rewardNames(content: any, encounter: any) {
  return summarizeGearRecipeRewards(encounter.firstClearRewards)
    .map((reward: any) =>
      ["currency","exclusive_recipe","gear_recipe_batch","gear_slot"].includes(reward.type)?firstClearRewardLabel(content,reward):reward.type === "gear_recipe" ? `Công thức ${content.gearEffects[reward.recipeId].name}` : reward.type === "upgrade"
        ? content.upgrades[reward.upgradeId].name
        : reward.type === "exclusive" ? `${content.exclusiveGear[reward.templateId].name} (${(STAT_LABELS as any)[content.exclusiveGear[reward.templateId].source.statKey]} +${content.exclusiveGear[reward.templateId].source.statValue})`
        : `${reward.type === "duplicate" ? "Bản trùng " : ""}${content.characters[reward.characterId].name}`,
    )
    .join(" · ");
}
export function QuestPage() {
  const { preferences } = useSettings();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const { content, campaign, battle, busy, startBattle } = useGame();
  const router = useRouter();
  const [filters, setFilters] = useRouteFilters();
  const tab = questCategory(filters);
  useEffect(()=>{if(filters.tab==='trial')router.replace('/chronicles/unrecorded/chimera');},[filters.tab,router]);
  const sinisterLocked = tab === "sinister" && !campaign.storyFlags.includes(SINISTER_UNLOCK_FLAG)&&!campaign.chronicles?.aliceFirstEncounterCleared&&!campaign.chronicles?.books?.book2?.finaleCleared;
  const northLocked=tab==='north'&&!campaign.claimedFirstClearRewards.includes('east_ke_08');
  const bountyLocked=tab==="bounty"&&!bountyUnlocked(campaign);
  const encounters: any[] = questCatalog(content, campaign, filters);
  const hasGreatYokai=tab==='east'&&eastSuperUnlocked(campaign);
  const selected =
    encounters.find((encounter) => encounter.id === filters.selected) ??
    encounters[0];
  const firstClearParty: string[] = selected?.requiredPartyFirstClearOnly ? requiredEncounterPartyIds(selected, campaign) : [];
  const missingFirstClearMember = firstClearParty.some(id => !campaign.party.includes(id));
  const deploymentDisabled = busy || missingFirstClearMember;
  const fixedDifficulty=Boolean(selected?.fixedEnemyLevel);
  const difficultyScope=fixedDifficulty?[selected.defaultDifficulty]:(selected?.allowedDifficulties??Object.keys(content.progressionRules.default.questDifficulties).filter((key)=>!/^(east|north)_/.test(key)));
  const difficultyId=Object.hasOwn(content.progressionRules.default.questDifficulties,filters.difficulty)&&difficultyScope.includes(filters.difficulty)?filters.difficulty:selected?.defaultDifficulty;
  let difficulty:any=null;
  if(selected){
    try{difficulty=questDifficulty(content,selected,difficultyId);}
    catch{difficulty=questDifficulty(content,selected,selected.defaultDifficulty);}
  }
  const selectedLevel=fixedDifficulty?selected.fixedEnemyLevel:selected?.superLevels?(selected.superLevels.includes(Number(filters.superLevel))?Number(filters.superLevel):selected.superLevels[0]):difficulty?.level??selected?.enemyLevel;
  const difficultyOptions=Object.entries(content.progressionRules.default.questDifficulties).filter(([key]:any)=>difficultyScope.includes(key));
  const list = useRef<HTMLDivElement>(null);
  const tabMemory = useRef<Record<string, Record<string, string>>>({});
  const scrollKey = `quest-list-scroll:${tab}`;
  function changeTab(next: string) {
    if (next === tab) return;
    tabMemory.current[tab] = { ...filters };
    setFilters({ ...(tabMemory.current[next] ?? {}), tab: next });
  }
  useEffect(() => setConfirmId(null), [tab, selected?.id]);
  useEffect(() => {
    try {
      if (list.current)
        list.current.scrollTop = Number(
          sessionStorage.getItem(scrollKey) ?? 0,
        );
    } catch {}
  }, [scrollKey]);
  return (
    <main className={`quest-page quest-categories quest-category-${tab}`} data-difficulty={difficulty?.id??"fixed"}>
      <PageHeader
        title="Bảng nhiệm vụ"
        subtitle="Chọn một lời thách thức, viết tiếp một trang hành trình"
      />
      {battle && (
        <Link href="/battle" className="resume-link">
          {battle.outcome
            ? "Xem kết quả trận gần nhất"
            : "Tiếp tục trận đang diễn ra"}{" "}
          →
        </Link>
      )}
      <WideTabs className="quest-category-tabs" label="Danh mục nhiệm vụ" active={tab} tabs={[{id:'extermination',label:'Thảo Phạt'},{id:'bounty',label:'Truy Nã'},{id:'east',label:'Thảo Phạt Phương Đông'},{id:'north',label:'Thảo Phạt Phương Bắc'},{id:'sinister',label:'Hiểm Ác'}]} onChange={changeTab}/>
      <QuestLayout>
        <QuestIllustration
          art={tab==='north'?(selected?.id==='north_ke_02'?'/art/home-snow-town.svg':'/art/quest-north.svg'):selected?.category==='east_super'?`/art/yokai-${content.enemies[selected.enemies[0]].bossArt==='thunder'?'twins':content.enemies[selected.enemies[0]].bossArt}.svg`:tab === "east" ? "/art/quest-east.svg" : tab === "bounty" ? "/art/quest-bounty.svg" : tab === "sinister" ? "/art/quest-sinister.svg" : "/art/quest-extermination.svg"}
          header={selected?.trialId?<span className="quest-fixed-difficulty">Biên Niên Ký · Ba siêu trùm · Điều kiện tùy chọn</span>:selected?.superLevels?<section className="quest-difficulty-selector" aria-label="Cấp thử thách"><strong>Cấp thử thách</strong><div className="quest-difficulty-buttons">{selected.superLevels.map((level:number)=><button key={level} aria-pressed={selectedLevel===level} className={selectedLevel===level?'active':''} onClick={()=>setFilters({...filters,superLevel:String(level)})}>Level {level}</button>)}</div><p>{selected.rewardPolicy==='none'?'Thử thách tùy chọn · Không cấp tiền tệ hoặc EXP.':'Các cấp thử thách dùng chung phần thưởng.'}</p></section>:fixedDifficulty?<section className="quest-difficulty-selector" aria-label="Cấp cố định"><strong>Cấp cố định · Level {selectedLevel}</strong><p>{selected?.northHunt?'Nhiệm vụ Phương Bắc dùng cấp cố định.':'Nhiệm vụ chính dùng cấp cố định.'}</p><XpCapWarning amount={questExperience(content,selected,difficulty?.id)}/></section>:difficulty?<section className="quest-difficulty-selector" aria-label="Độ khó nhiệm vụ"><div><strong>Độ khó · Level {difficulty.level}</strong><span>+{questExperience(content,selected,difficulty.id)} XP / người tham chiến</span></div><div className="quest-difficulty-buttons">{difficultyOptions.map(([key,d]:any)=><button key={key} aria-pressed={difficulty.id===key} className={difficulty.id===key?"active":""} onClick={()=>setFilters({...filters,difficulty:key})}>{d.name}<small>Level {d.level}</small></button>)}</div><p>Thưởng lần đầu dùng chung giữa mọi độ khó.</p><XpCapWarning amount={questExperience(content,selected,difficulty.id)}/></section>:<span className="quest-fixed-difficulty">Thử thách đặc biệt</span>}
        >
          <span className="eyebrow">{tab === "bounty" ? "NHỮNG KHẾ ƯỚC TRÊN BẢNG TRUY NÃ" : tab === "sinister" ? "SAU CÁNH CỬA KHÔNG ÁNH SÁNG" : tab === "east" ? "NHỮNG BẾN BỜ PHƯƠNG ĐÔNG" : "NHỮNG NẺO ĐƯỜNG PHƯƠNG BẮC"}</span>
          <h2>{selected?.name ?? (bountyLocked ? "Lời mời của Hội Thợ Săn" : sinisterLocked ? "Cánh cửa chưa thức giấc" : "Những miền đất chưa biết")}</h2>
          <p>{selected?.description ?? (bountyLocked ? "Khép lại ba câu chuyện lữ hành để nhận những khế ước mới." : sinisterLocked ? "Những hiểm họa đang chờ một lời thách thức." : "Chưa có lời thách thức phù hợp với tìm kiếm này.")}</p>
          {selected && <div className="quest-rewards">
            <Icon name="coin" />
            <span>
              {victoryRewardPreview(content, selected?.id,difficulty?.id,campaign)} khi chiến thắng
            </span>
          </div>}
          {selected?.firstClearRewards?.length > 0 && (
            <p className="first-clear">
              {campaign.claimedFirstClearRewards.includes(selected.id)
                ? "✓ Đã nhận thưởng lần đầu"
                : `Thưởng lần đầu: ${rewardNames(content, selected)}`}
            </p>
          )}
          {partyQuestExclusiveTemplates(content,selected?.id).map((template:any)=><p className="first-clear" key={template.id}>{campaign.exclusiveGear?.some((item:any)=>item.templateId===template.id)?'✓ Đã nhận '+template.name:'Chiến thắng cùng '+template.source.requiredPartyIds.map((id:string)=>content.characters[id].name).join(', ')+': '+template.name+' · ATK +'+template.source.statValue}</p>)}
        </QuestIllustration>
        <section className="quest-board">
          {sinisterLocked || bountyLocked || northLocked ? (
            <div className="quest-locked" role="status">
              <span className="quest-locked-seal"><Icon name="door" /></span>
              <span className="eyebrow">CHƯA KHAI MỞ</span>
              <h2>{northLocked?"Đường lên miền tuyết chưa mở":bountyLocked?"Chưa nhận khế ước truy nã":"Hiểm họa chưa khai mở"}</h2>
              {northLocked?<><p>Đánh bại Yamata no Orochi để mở hành trình đến Drageshelmfjall.</p><Link href="/quests?tab=east&selected=east_ke_08">Đến Thảo Phạt Phương Đông →</Link></>:bountyLocked?<><p>Hoàn thành toàn bộ câu chuyện lữ hành của Iris, Takeshi và Fiona để mở Truy Nã.</p><Link href="/stories">Đến Câu Chuyện Lữ Hành →</Link></>:<p>Điều kiện mở khóa sẽ được bổ sung trong bản cập nhật sau.</p>}
            </div>
          ) : <>

          <div className="filter-bar">
            <label>
              Tìm nhiệm vụ
              <input
                placeholder="Tên nhiệm vụ…"
                value={filters.q ?? ""}
                onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              />
            </label>
            {tab === "extermination" && <label>
              Loại nhiệm vụ
              <select
                aria-label="Loại nhiệm vụ"
                value={['normal', 'boss'].includes(filters.type) ? filters.type : ""}
                onChange={(e) =>
                  setFilters({ ...filters, type: e.target.value })
                }
              >
                <option value="">Tất cả</option>
                <option value="normal">Thường</option>
                <option value="boss">Thử thách</option>
              </select>
            </label>}
          </div>
          <div
            className="quest-list"
            ref={list}
            onScroll={() => {
              if (list.current)
                sessionStorage.setItem(
                  scrollKey,
                  String(list.current.scrollTop),
                );
            }}
          >
            {encounters.map((encounter,index) => {
              const cardDifficulty = encounter.allowedDifficulties &&
                !encounter.allowedDifficulties.includes(difficultyId)
                ? encounter.defaultDifficulty
                : difficultyId;
              return (
              <div key={encounter.id} className="quest-list-entry">
              {encounter.category==='east_super'&&encounters[index-1]?.category!=='east_super'&&<h3 className="east-super-heading"><Icon name="skull"/>Đại Yêu Ma<small>Hậu Bát Kỳ Xà · Lv60–90</small></h3>}
              {encounter.northHunt&&!encounters[index-1]?.northHunt&&<h3 className="east-super-heading"><Icon name="scroll"/>{encounter.hpScalingVersion===2?"Hợp Đồng Trại Viễn Chinh":"Hợp Đồng Hội Thợ Săn"}<small>Drageshelmfjall · Lv{encounter.fixedEnemyLevel}</small></h3>}
              <button
                className={`quest-card ${selected?.id === encounter.id ? "selected" : ""}`}
                data-encounter-id={encounter.id}
                data-coin-reward={victoryCoinReward(content, encounter.id)}
                key={encounter.id}
                onClick={() =>
                  setFilters({ ...filters, selected: encounter.id })
                }
              >
                <span className="quest-card-icon">
                  <Icon
                    name={
                      ["east_key","north_key"].includes(encounter.category)&&!encounter.northHunt
                        ? "key"
                        : encounterTier(encounter) === "super"
                          ? "skull"
                          : encounterTier(encounter) === "normal"
                            ? "scroll"
                            : "sword"
                    }
                  />
                </span>
                <span>
                  <strong>{encounter.name}</strong>
                  <small>
                    {encounter.enemies.length} đối thủ · {victoryRewardPreview(content, encounter.id, cardDifficulty, campaign)}
                    {campaign.claimedFirstClearRewards.includes(encounter.id)
                      ? " · Đã nhận thưởng lần đầu"
                      : encounter.firstClearRewards?.length
                        ? " · Có thưởng lần đầu"
                        : ""}
                  </small>
                </span>
                <span aria-hidden="true">›</span>
              </button>
              </div>
              );
            })}
            {tab==='east'&&!hasGreatYokai&&!filters.q&&<div className="east-super-lock"><Icon name="door"/><div><strong>Đại Yêu Ma chưa mở khóa</strong><p>Đánh bại Yamata no Orochi để mở ba thử thách Lv60/70/80/90.</p></div></div>}
            {!encounters.length && (
              <EmptyState>Không tìm thấy nhiệm vụ phù hợp.</EmptyState>
            )}
          </div>
          {selected && (
            <div className="quest-details">
              <h3>Đối thủ</h3>{selected.category==='north_key'&&selected.waves&&<p className="muted">{selected.waves.length} đợt · Giữ HP và MP giữa các đợt.{selected.id==='north_ke_02'&&' Thưởng lần đầu: thêm cảnh nền Thị Trấn Dưới Tuyết.'}</p>}
              <div className="quest-enemies">
                {selected.enemies.map((id: string, index: number) => {
                  const template=content.enemies[id],enemy={...template,stats:levelScaledEnemyStats(template,selectedLevel,content,1,selected)};
                  return (
                    <div key={`${id}-${index}`}>
                      <ElementBadge element={enemy.element} />
                      <strong>{enemy.name}</strong>{enemy.damageKindMultipliers&&<small>Nhận 70% sát thương thường · 110% sát thương hiệu ứng</small>}
                      <small>
                        Level {selectedLevel} · HP {enemy.stats.maxHp} · Yếu:{" "}
                        {[...(enemy.weaknesses??[]).map((element:string)=>(ELEMENT_NAMES as any)[element]),...(enemy.damageTypeWeaknesses??[]).map((type:string)=>(DAMAGE_TYPE_NAMES as any)[type])].join(", ") ||
                          "Không có"}
                      </small>
                    </div>
                  );
                })}
              </div>
              {firstClearParty.length > 0 && <p className={missingFirstClearMember ? "warning" : "first-clear"} role="status">
                Lần đầu cần {firstClearParty.map(id => content.characters[id].name).join(", ")} trong đội.
                {missingFirstClearMember && <> <PartyLink>Chỉnh đội hình →</PartyLink></>}
              </p>}
              <div className="deployment-actions"><button
                className="gold embark"
                disabled={deploymentDisabled}
                onClick={() => {
                  if (preferences.controlMode === "gamepad")
                    setConfirmId(selected.id);
                  else if (startBattle(selected.id,difficulty?.id,selected?.superLevels?selectedLevel:undefined)) router.push("/battle");
                }}
              >
                <Icon name="sword" />
                Xuất chiến<span>→</span>
              </button><FarmLaunch disabled={deploymentDisabled} target={{kind:'quest',id:selected.id,difficultyId:difficulty?.id,superLevel:selected?.superLevels?selectedLevel:undefined}} label={selected.name+' · '+(difficulty?.name??'Cấp cố định')+' · Level '+selectedLevel}/></div>
            </div>
          )}
          </>}
        </section>
      </QuestLayout>
      {confirmId && (
        <Modal
          title="Sẵn sàng xuất chiến?"
          onClose={() => setConfirmId(null)}
          footer={
            <>
              <button onClick={() => setConfirmId(null)}>Hủy</button>
              <button
                className="gold"
                disabled={deploymentDisabled}
                onClick={() => {
                  const id = confirmId;
                  setConfirmId(null);
                  if (startBattle(id,difficulty?.id,selected?.superLevels?selectedLevel:undefined)) router.push("/battle");
                }}
              >
                Xuất chiến
              </button>
            </>
          }
        >
          <p>{content.encounters[confirmId].name} · {difficulty?.name??"Cấp độ cố định"} · Level {selectedLevel}</p>
          <p>Đội hình hiện tại sẽ bắt đầu một trận mới.</p>
        </Modal>
      )}
    </main>
  );
}
