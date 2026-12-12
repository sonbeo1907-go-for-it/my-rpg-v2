import {pullGacha} from '../src/core/economy.js';
import {rotationSchedule} from '../src/core/rate-up.js';

export const summonDate = new Date('2026-12-10T05:00:00Z');
export const characterBanner = content => rotationSchedule(content, summonDate).banners[0];

export function pullOfficial(campaign, content, characterId, count=1) {
  const banner = characterBanner(content);
  const featuredIndex = banner.featured.indexOf(characterId);
  const offRate = banner.characterPool.filter(id=>!banner.featured.includes(id));
  const targetIndex = offRate.indexOf(characterId);
  if (featuredIndex < 0 && targetIndex < 0) throw Error('Character is outside the banner');
  const draw = featuredIndex >= 0 ? [.1,.3,.4][featuredIndex] : .5+(targetIndex+.5)/(2*offRate.length);
  let cursor = 0;
  return pullGacha(campaign, content, banner.id, count, ()=>cursor++%2===0 ? 0 : draw, summonDate);
}
