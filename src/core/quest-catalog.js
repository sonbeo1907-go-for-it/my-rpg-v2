import {seaEncounter} from './bellhaven.js';
import {caseAvailable} from './blair-cases.js';
import {chronicleEncounterAllowed} from './chronicle-rules.js';
import {requiredEncounterPartyIds} from './party.js';
import { encounterTier, victoryCoinReward } from './economy.js';

export const BOUNTY_PREREQUISITES=['iris_story_revenge','takeshi_story_horizon','fiona_story_drei'];
export const bountyUnlocked=campaign=>BOUNTY_PREREQUISITES.every(id=>campaign.claimedFirstClearRewards?.includes(id));
export const EAST_SUPER_UNLOCK_FLAG='east_campaign_completed';
export const eastSuperUnlocked=campaign=>Boolean(campaign?.storyFlags?.includes(EAST_SUPER_UNLOCK_FLAG)||campaign?.claimedFirstClearRewards?.includes('east_ke_08'));
export const SINISTER_UNLOCK_FLAG = 'illusion.sinister_unlocked';
export function questUnlockFlag(encounter) {
  if(encounter?.trialId)return null;
  return encounter?.requires?.storyFlag ?? (encounterTier(encounter) === 'super' && encounter.category!=='chronicle'
        && encounter.category!=='academy_special' && encounter.category!=='north_super'
        && !encounter.travelerStory && encounter.category!=='chronicle' ? SINISTER_UNLOCK_FLAG : null);
}
export function isQuestUnlocked(encounter, campaign) {
  if (!encounter || encounter.category==='mirage') return false;
  if(encounter.category==='academy_special'){const r=campaign?.tournaments?.activeRun;return Boolean(r?.firstClearAtCreation&&!r.outcome&&['available','active'].includes(r.specialEncounter?.status)&&encounter.id==='academy_trial_'+r.specialEncounter.characterId);}
  if(encounter.category==='casebook')return caseAvailable(campaign,encounter.id);
  if(encounter.category==='east_super')return eastSuperUnlocked(campaign);
  if(encounter.category==='north_super'&&!encounter.requires?.firstClear)return false;
  if(encounter.id==='miraebolis_superboss'&&campaign?.chronicles?.books?.book2?.finaleCleared)return true;
  if(encounter.id==='alice_superboss')return campaign?.chronicles?.aliceFirstEncounterCleared===true;
  if(encounter.category==='chronicle')return chronicleEncounterAllowed(encounter,campaign);
  const flag = questUnlockFlag(encounter);
  return (!flag || Boolean(campaign?.storyFlags?.includes(flag)))
    && (!encounter.requires?.firstClear || Boolean(campaign?.claimedFirstClearRewards?.includes(encounter.requires.firstClear)))
    && (encounter.requires?.firstClears??[]).every(id=>campaign?.claimedFirstClearRewards?.includes(id));
}
export function assertQuestUnlocked(encounter, campaign) {
  if (!isQuestUnlocked(encounter, campaign))
    throw new Error(encounter?.id==='imprisoned_protomut'?'Hãy hoàn thành Đêm Không Yên Dưới Mái Trọ trước.':encounter?.category==='east_super' ? 'Đại Yêu Ma chưa mở khóa. Hãy đánh bại Yamata no Orochi.' : encounter?.travelerStory ? 'Hãy hoàn thành chương trước để mở khóa chương này.' : 'Nhiệm vụ chưa mở khóa. Điều kiện mở khóa sẽ được bổ sung sau.');
}
export function assertEncounterParty(encounter, campaign, content) {
  const required = requiredEncounterPartyIds(encounter, campaign);
  if (required.some(id => !campaign.party.includes(id)))
    throw new Error(`Trận này bắt buộc có ${required.map(id => content.characters[id].name).join(', ')} trong đội hình.`);
}
export function encounterReturnPath(content, id,difficultyId,enemyLevel,selection) {
  if(seaEncounter(id))return '/chronicles/blair?book=bellhaven';
  if(content.encounters[id]?.category==='casebook')return '/chronicles/blair?book=cinderella';
  if(content.encounters[id]?.category==='training')return '/chronicles/training';
  if(content.encounters[id]?.trialId){const query=new URLSearchParams();if(selection){query.set('level',String(selection.level));for(const[k,n]of Object.entries(selection.conditions))query.set(k,String(n));}return '/chronicles/'+(content.trials[content.encounters[id].trialId]?.family==='imprisoned_god'?'imprisoned':'unrecorded')+'/'+content.encounters[id].trialId+(query.size?'?'+query:'');}
  if(content.encounters[id]?.category==='chronicle'){const e=content.chronicleEvents[content.encounters[id].chronicleEventId];return e.bookId==='book2'?'/chronicles/book2':'/chronicles/book1?location='+e.locationId+'&scene=1';}
  if(content.encounters[id]?.superLevels)return '/quests?tab='+(content.encounters[id].category==='east_super'?'east':content.encounters[id].category==='north_super'?'north':'sinister')+'&selected='+id+'&superLevel='+(content.encounters[id].superLevels.includes(enemyLevel)?enemyLevel:60);
  if(content.encounters[id]?.category==='north_key')return '/quests?tab=north&selected='+id;
  const story = content.encounters[id]?.travelerStory;
  const east = ['east_key','east_hunt','east_super'].includes(content.encounters[id]?.category);
  return story ? `/stories/${story}?selected=${id}` : east?`/quests?tab=east&selected=${id}${difficultyId?"&difficulty="+encodeURIComponent(difficultyId):""}`:content.encounters[id]?.category==='bounty'?`/quests?tab=bounty&selected=${id}${difficultyId?"&difficulty="+encodeURIComponent(difficultyId):""}`:`/quests?selected=${id}${difficultyId?"&difficulty="+encodeURIComponent(difficultyId):""}`;
}
export function questCategory(filters = {}) {
  if(filters.tab==='north')return 'north';
  if(filters.tab==='east')return 'east';
  if(filters.tab==='bounty')return 'bounty';
  if (filters.tab === 'extermination') return 'extermination';
  return filters.tab === 'sinister' || filters.type === 'super' ? 'sinister' : 'extermination';
}
export function questCatalog(content, campaign, filters = {}) {
  const category = questCategory(filters);
  const query = (filters.q ?? '').trim().toLocaleLowerCase('vi');
  return Object.values(content.encounters)
    .filter(encounter => {
      const tier = encounterTier(encounter);
      const east = ['east_key','east_hunt','east_super'].includes(encounter.category);
      const north = ['north_key','north_super'].includes(encounter.category);
      return isQuestUnlocked(encounter, campaign)
        && encounter.category!=='academy_special' && encounter.category!=='casebook'
        && !encounter.travelerStory
        && (!encounter.trialId&&(category==='north'?north:!north&&(category==='east'?east:category === 'bounty' ? encounter.category==='bounty' : !east && encounter.category!=='bounty' && (category === 'sinister' ? tier === 'super' : tier !== 'super'))))
        && (!query || encounter.name.toLocaleLowerCase('vi').includes(query))
        && (category !== 'extermination' || !['normal', 'boss'].includes(filters.type) || tier === filters.type);
    })
    // East uses its unlock route as the default order; legacy tabs keep reward-group order.
    .sort((a, b) => category==='north'?(a.northOrder??999)-(b.northOrder??999):category === 'east'
      ? (a.eastOrder ?? 999) - (b.eastOrder ?? 999)
      : victoryCoinReward(content, a.id) - victoryCoinReward(content, b.id));
}
