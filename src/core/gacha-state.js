import {validateRateUpSnapshot,rateUpPeriod,mergeRateUpPity,CHARACTER_PITY_KEY} from './rate-up.js';
import { validateGear } from './economy.js';
// Character pity follows the profile. Presentation history never grants rewards again.
export function normalizeGachaState(input, campaign, content) {
  if (!input || !Number.isSafeInteger(input.totalPulls) || input.totalPulls < 0) throw new Error('Số lượt quay không hợp lệ.');
  const rateUpMileage=input.rateUpMileage??0;if(!Number.isSafeInteger(rateUpMileage)||rateUpMileage<0||rateUpMileage>input.totalPulls)throw Error('Tiến độ Vé Chiêu Mộ không hợp lệ.');
  const pity = input.pity ?? {};
  if (!pity || typeof pity !== 'object' || Array.isArray(pity)) throw new Error('Bộ đếm pity không hợp lệ.');
  for (const [id, count] of Object.entries(pity)) {
    const rateUp = rateUpPeriod(id);
    const legacy = id === 'rate_up';
    const threshold = legacy ? 50 : rateUp || id===CHARACTER_PITY_KEY ? content.banners.standard.characterBanner.pityAt : content.banners[id]?.pity?.characterAt;
    if (!threshold || !Number.isSafeInteger(count) || count < 0 || count >= threshold || count > input.totalPulls) throw new Error('Bộ đếm pity không hợp lệ.');
  }
  let lastSummon = null;
  if (input.lastSummon != null) {
    const batch = input.lastSummon; const banner = content.banners[batch.bannerId];
    if (!Object.hasOwn(content.banners, batch.bannerId) || batch.id !== `summon_${input.totalPulls}` || !Array.isArray(batch.results) || ![1, 10].includes(batch.results.length) || batch.results.length > input.totalPulls) throw new Error('Kết quả chiêu mộ không hợp lệ.');
    if(batch.rateUp!==undefined&&!validateRateUpSnapshot(batch.rateUp,banner))throw Error('Lịch sử đợt Chiêu Mộ không hợp lệ.');
    if(batch.ticketReward!==undefined&&(!batch.rateUp||!Number.isInteger(batch.ticketReward)||batch.ticketReward<0||batch.ticketReward>1||rateUpMileage<batch.results.length||batch.ticketReward!==Math.floor(rateUpMileage/300)-Math.floor((rateUpMileage-batch.results.length)/300)))throw Error('Kết quả nhận Vé Chiêu Mộ không hợp lệ.');
    const results = batch.results.map((result, index) => {
      if (result?.kind === 'gear') {
        const gear = campaign.gear.find(item => item.id === result.gear?.id);
        const historical = !gear && result.dismantled === true;
        const reforgedT4 = gear?.typeId === 't4_stats' && result.gear?.typeId === gear.typeId && result.gear.primaryStat === gear.primaryStat;
        const snapshot = historical || reforgedT4 ? result.gear : gear;
        if (!snapshot || !validateGear(snapshot, content) || (result.dismantled !== undefined && result.dismantled !== historical)
          || snapshot.id !== `gear_${input.totalPulls - batch.results.length + index + 1}` || snapshot.typeId !== result.gear.typeId || !result.gear.stats || Object.keys(snapshot.stats).length !== Object.keys(result.gear.stats).length || Object.entries(snapshot.stats).some(([key, value]) => result.gear.stats[key] !== value)) throw new Error('Gear trong kết quả chiêu mộ không hợp lệ.');
        return { kind: 'gear', gear: structuredClone(snapshot), ...(historical ? {dismantled:true} : {}) };
      }
      if (result?.kind === 'character') {
        const filler = content.characters[result.characterId]?.filler === true;
        const {duplicateShards,fillerDuplicateShards}=content.economy.default;
        // Receipts from the previous release may show the old amount for a filler.
        const validShards=result.duplicate ? result.shards===duplicateShards || filler && result.shards===fillerDuplicateShards : result.shards===0;
        // Honor receipts from before the Standard draw pool was narrowed.
        const inPool = banner.characterPool.includes(result.characterId) &&
          (!batch.rateUp || !content.economy.default.starterCharacters.includes(result.characterId));
        if (!(inPool || filler && banner.characterBanner && !result.guaranteed) || !campaign.unlockedCharacterIds.includes(result.characterId) || typeof result.duplicate !== 'boolean' || typeof result.slotUnlocked !== 'boolean' || typeof result.guaranteed !== 'boolean'
          || !validShards || !Number.isInteger(result.gearSlots) || result.gearSlots < content.economy.default.baseGearSlots || result.gearSlots > content.economy.default.maxGearSlots) throw new Error('Nhân vật trong kết quả chiêu mộ không hợp lệ.');
        return { kind: 'character', characterId: result.characterId, duplicate: result.duplicate, shards: result.shards, slotUnlocked: result.slotUnlocked, gearSlots: result.gearSlots, guaranteed: result.guaranteed, ...(filler ? {filler:true} : {}) };
      }
      throw new Error('Loại kết quả chiêu mộ không hợp lệ.');
    });
    lastSummon = { id: batch.id, bannerId: batch.bannerId, ...(batch.rateUp?{rateUp:structuredClone(batch.rateUp)}:{}),...(batch.ticketReward!==undefined?{ticketReward:batch.ticketReward}:{}), results };
  }
  return { totalPulls: input.totalPulls,rateUpMileage, pity: mergeRateUpPity(pity), lastSummon };
}
